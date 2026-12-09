import 'package:flutter/foundation.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_protocol.dart';
import 'package:warding/core/config/app_language.dart';
import 'package:warding/features/auth/data/auth_service.dart';

/// 웹뷰에 인증 토큰을 쿠키로 심는다.
///
/// **URL 쿼리나 JS 주입 대신 쿠키를 쓰는 이유:**
/// - URL 쿼리는 접근 로그·리퍼러에 토큰이 남는다.
/// - 로드 후 JS 주입은 SSR 시점에 토큰이 없어, 좋아요·스크랩 상태가 한 박자
///   늦게 채워지며 깜빡인다.
///
/// 쿠키면 **첫 요청부터 Next 서버가 토큰을 들고** API 를 부를 수 있어 로그인
/// 상태까지 SSR 로 그려진다.
///
/// **한계를 적어 둔다.** `webview_flutter` 의 쿠키 API 에는 `httpOnly` 플래그가
/// 없어 JS 로 읽힌다. 웹뷰가 우리 페이지만 띄우므로 외부 스크립트가 끼어들
/// 자리는 없지만, **서드파티 스크립트를 넣게 되면 이 전제가 깨진다.**
class WebViewAuth {
  WebViewAuth({WebViewCookieManager? cookies})
    : _cookies = cookies ?? WebViewCookieManager();

  final WebViewCookieManager _cookies;

  /// 마지막으로 심은 값. 같은 값이면 다시 심지 않는다.
  ///
  /// **`setCookie` 가 생각보다 비싸다 — 실측 314ms**(플랫폼 채널 왕복,
  /// 2026-11-20 iOS 시뮬레이터). 화면을 열 때마다 심으면 그 시간이 매번
  /// 로드를 막는다. 쿠키는 도메인 단위라 한 번 심으면 모든 웹뷰 화면에
  /// 걸리므로, 값이 그대로면 건너뛴다.
  ///
  /// `static` 인 이유: 화면마다 `WebViewAuth` 인스턴스가 새로 생기는데,
  /// 쿠키 저장소는 앱 전체에 하나뿐이다.
  ///
  /// **키에 토큰 값이 들어 있어** 로그인·로그아웃·재발급으로 값이 바뀌면
  /// 저절로 다시 심는다 — 따로 무효화를 부를 필요가 없다.
  static String? _lastApplied;

  /// 마지막으로 심은 언어 쿠키 키(`host|lang`). [_lastApplied] 와 같은 이유로 둔다.
  static String? _lastLang;

  /// 마지막으로 심은 UTC 오프셋 쿠키 키(`host|분`). [_lastLang] 과 같은 이유로 둔다.
  static String? _lastOffset;

  /// 기기 시간대의 UTC 오프셋(분). 테스트가 시간대를 바꿔 끼운다.
  @visibleForTesting
  static int Function() deviceOffsetMinutes = _deviceOffset;
  static int _deviceOffset() => DateTime.now().timeZoneOffset.inMinutes;

  /// 지금 쿠키에 담길 오프셋(분). 로드 때 값과 비교해 시간대가 바뀌었는지 보는 데 쓴다.
  static int get currentUtcOffsetMinutes => deviceOffsetMinutes();

  /// 토큰을 심는다. `token` 이 null 이면 비로그인 상태로 둔다.
  ///
  /// [webHost] 는 웹이 떠 있는 오리진(`https://warding.kr` 등)이고, 쿠키 도메인은
  /// 거기서 뽑는다 — API 서버가 아니라 **웹 서버**에 가야 Next 가 읽는다.
  ///
  /// [force] 가 true 면 캐시(`_lastApplied`)를 무시하고 다시 심는다 — 쿠키가 외부에서
  /// 사라졌는데 캐시가 "이미 심었다" 로 건너뛰는 경우를 복구할 때 쓴다.
  Future<void> apply({
    required String webHost,
    required String? token,
    bool force = false,
  }) async {
    final host = Uri.tryParse(webHost)?.host;
    if (host == null || host.isEmpty) {
      debugPrint('[WebViewAuth] webHost 를 해석하지 못했다: $webHost');
      return;
    }

    // 비로그인이면 빈 값을 심어 이전 토큰을 덮는다. 쿠키 삭제 API 가 전체
    // 삭제(clearCookies)뿐이라, 다른 쿠키까지 날리지 않으려면 이 편이 낫다.
    final value = token ?? '';

    // 언어 쿠키도 같이 심는다 — 첫 요청부터 서버가 앱 언어로 그리게 한다.
    await applyLanguage(webHost: webHost);
    await applyUtcOffset(webHost: webHost);

    // 같은 값이면 건너뛴다 — 심는 데 314ms 가 든다(위 주석).
    final key = '$host|$value';
    if (!force && _lastApplied == key) return;

    await _cookies.setCookie(
      WebViewCookie(name: kAuthCookieName, value: value, domain: host),
    );
    _lastApplied = key;
  }

  /// 만료를 확인해 갱신한 토큰을 심고 그 토큰을 돌려준다(없으면 null).
  ///
  /// **쿠키를 심는 곳은 전부 이걸 쓴다.** 저장된 토큰을 그대로 심으면 만료 토큰이 쿠키로
  /// 가서 Next 서버가 401 을 받고, 로그인돼 있는데 "로그인이 필요해요" 가 뜬다.
  ///
  /// [forceRefresh] 는 `exp` 와 무관하게 재발급하고, [forceCookie] 는 캐시를 무시하고 심는다.
  Future<String?> applyFresh({
    required String webHost,
    bool forceRefresh = false,
    bool forceCookie = false,
  }) async {
    final token = await AuthService.instance.freshJwt(force: forceRefresh);
    await apply(webHost: webHost, token: token, force: forceCookie);
    return token;
  }

  /// 웹이 인증 실패를 만나 복구를 요청했을 때(`refreshAuth`).
  ///
  /// [serverRejected] 는 서버가 토큰을 거부한 경우(401)라 `exp` 와 무관하게 재발급하고,
  /// false 는 쿠키가 비어 온 경우라 쿠키만 다시 심는다(불필요한 토큰 회전을 피한다).
  /// 항상 캐시를 무시하고 심는다. 로그인 상태면 true, 로그아웃 상태(재발급 영구 실패
  /// 포함)면 false 다 — 영구 실패는 [AuthService] 가 이미 로그인 화면으로 보냈다.
  Future<bool> recover({
    required String webHost,
    required bool serverRejected,
  }) async {
    final token = await applyFresh(
      webHost: webHost,
      forceRefresh: serverRejected,
      forceCookie: true,
    );
    return token != null && token.isNotEmpty;
  }

  /// 앱 언어를 쿠키로 심는다. 같은 값이면 건너뛴다.
  ///
  /// 웹이 `setPref('appLanguage')` 로 언어를 바꾸면 저장 직후 이걸 불러, 응답이
  /// 웹에 돌아가기 **전에** 쿠키가 바뀌어 있게 한다(웹이 곧바로 서버 렌더를 다시 받는다).
  Future<void> applyLanguage({required String webHost}) async {
    final host = Uri.tryParse(webHost)?.host;
    if (host == null || host.isEmpty) return;

    final lang = AppLanguage.instance.current.name;
    final key = '$host|$lang';
    if (_lastLang == key) return;

    await _cookies.setCookie(
      WebViewCookie(name: kLangCookieName, value: lang, domain: host),
    );
    _lastLang = key;
  }

  /// 기기 시간대의 UTC 오프셋(분)을 쿠키로 심는다. 같은 값이면 건너뛴다.
  ///
  /// 웹은 SSR 이라 브라우저 시간대를 모른다(서버는 UTC). 쿠키면 **첫 요청부터** 서버가 기기
  /// 시간대로 날짜·일정을 그린다. 시간대가 바뀌거나 서머타임이 넘어가면 다음 [apply] 때 값이
  /// 달라져 다시 심긴다.
  Future<void> applyUtcOffset({required String webHost}) async {
    final host = Uri.tryParse(webHost)?.host;
    if (host == null || host.isEmpty) return;

    final minutes = deviceOffsetMinutes();
    final key = '$host|$minutes';
    if (_lastOffset == key) return;

    await _cookies.setCookie(
      WebViewCookie(
        name: kUtcOffsetCookieName,
        value: '$minutes',
        domain: host,
      ),
    );
    _lastOffset = key;
  }

  /// 로그아웃 등으로 모든 쿠키를 지운다.
  Future<void> clear() async {
    // 캐시를 먼저 비운다 — 안 그러면 다음 `apply` 가 "이미 심었다" 로 보고
    // 건너뛰어, 지워진 쿠키가 되살아나지 않는다.
    _lastApplied = null;
    _lastLang = null;
    _lastOffset = null;
    await _cookies.clearCookies();
  }
}
