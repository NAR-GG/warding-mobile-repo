/// 웹 ↔ 네이티브 브리지 규약.
///
/// **웹 쪽 `apps/web/src/shared/bridge/protocol.ts` 와 짝을 이룬다.** 코드
/// 생성이 없으므로 둘이 어긋나면 런타임에야 드러난다 — 한쪽을 고치면 반드시
/// 다른 쪽도 본다.
///
/// | 단계 | 방향 | 용도 |
/// |---|---|---|
/// | A | 웹 → 네이티브 | 단방향 통지 (높이·준비완료·화면이동·뒤로가기·스크롤·네비 표시) |
/// | B | 네이티브 → 웹 | 브로드캐스트 (환경·미지원 알림) |
/// | C | 웹 ↔ 네이티브 | 요청·응답 (사진 뷰어·알림 권한) |
library;

import 'package:flutter/material.dart';

import 'package:warding/core/util/api_client.dart' as api show appVersion;

/// 웹뷰에 등록하는 JS 채널 이름.
const String kBridgeChannel = 'WardingBridge';

/// 네이티브가 웹에 토큰을 넘기는 쿠키 이름.
///
/// URL 쿼리로 넘기면 접근 로그·리퍼러에 남고, 로드 후 JS 로 주입하면 SSR
/// 시점에 토큰이 없어 로그인 상태가 한 박자 늦게 채워진다. 쿠키면 **첫
/// 요청부터 서버가 토큰을 들고** API 를 부를 수 있다.
const String kAuthCookieName = 'warding_jwt';

/// 네이티브가 웹에 앱 언어(`ko`|`en`)를 넘기는 쿠키 이름. 웹 `shared/i18n/locale.ts`
/// 의 `LANG_COOKIE` 와 짝이다(코드 생성이 없다). 원본은 `AppLanguage` 하나고,
/// 웹은 이 쿠키를 읽기만 한다.
const String kLangCookieName = 'warding_lang';

/// 네이티브가 웹에 기기 시간대의 UTC 오프셋(분, 예: KST `540`, 미국 서부 겨울 `-480`)을 넘기는
/// 쿠키 이름. 웹 `shared/lib/time/utcOffset.ts` 의 `UTC_OFFSET_COOKIE` 와 짝이다(코드 생성이 없다).
/// 웹은 이 값으로 날짜 표기·일정 API 의 `utcOffset`·"오늘" 판정을 한다. 없거나 범위 밖이면
/// 웹이 KST(540)로 본다. 오프셋 하나만 보내므로 서머타임 경계의 과거·미래 날짜는 1시간
/// 어긋날 수 있다(네이티브 일정 API 의 `utcOffset` 와 같은 한계).
const String kUtcOffsetCookieName = 'warding_utc_offset';

/// Stage A 메시지 종류. 웹이 보내는 쪽이다.
enum BridgeNotify {
  height,
  ready,
  navigate,
  back,

  /// 웹 본문의 세로 스크롤 위치(`y`, px). 네이티브가 하단 네비 축소·복귀를 정한다
  /// (`BottomNavShrinkController`). 탭 웹뷰에서만 의미가 있다 — 네비가 없는 화면은 무시한다.
  scroll,

  /// 네이티브 하단 네비를 숨기거나(`visible: false`) 되돌린다. 웹의 시트·다이얼로그가 열려 있는
  /// 동안 네비가 그 위에 뜨지 않게 한다(네이티브 모달은 네비 위를 덮는다). 네비가 없는 화면은 무시한다.
  navVisible,

  /// 웹이 네이티브 Analytics 로 넘기는 이벤트(`event`, `props`). 허용 목록 밖은 버린다(`web_track.dart`).
  track,

  /// 햅틱(`style`: `selection`·`light`·`medium`). 토글·당겨서 새로고침 발동처럼 손에 닿는 순간에 쓴다.
  /// 모르는 style 은 `selection` 으로 친다.
  haptic;

  static BridgeNotify? parse(String? raw) {
    for (final v in values) {
      if (v.name == raw) return v;
    }
    return null;
  }
}

/// Stage C 요청 종류. 웹이 결과를 기다린다.
enum BridgeCall {
  openPhotoViewer,
  signOut,
  withdraw,
  getPref,
  setPref,

  /// 알림 권한 상태. `'granted'` 또는 `'denied'`.
  getNotificationPermission,

  /// 알림 권한을 요청한다. 영구 거부면 앱 설정으로 보낸다. 결과 상태를 돌려준다.
  requestNotificationPermission,

  /// 인증 복구. 웹이 401(또는 쿠키 유실)을 만났을 때 부른다. 네이티브가 토큰을 갱신하고
  /// 쿠키를 다시 심은 뒤 `'ok'`(재시도하면 된다) 또는 `'signedOut'`(로그인이 필요하다)을 돌려준다.
  /// 요청 필드 `serverRejected`(bool)는 서버가 토큰을 거부했는지(true)·쿠키가 비어 왔는지(false).
  refreshAuth;

  static BridgeCall? parse(String? raw) {
    for (final v in values) {
      if (v.name == raw) return v;
    }
    return null;
  }
}

/// 이 앱이 처리할 수 있는 브리지 메시지 이름.
///
/// **웹은 배포 즉시 전원에게 가지만 앱은 스토어 심사와 사용자 업데이트를
/// 기다린다.** 웹이 새 메시지를 쓰기 시작하면 구버전 앱은 그걸 모르는데,
/// 지금까지는 Stage A 가 그걸 **조용히 삼켰다** — 버튼이 안 먹는데 아무
/// 단서가 없었다.
///
/// 그래서 **능력 목록을 네이티브가 선언하고 웹이 묻는다.** 조사한 네 사례
/// (Hotwire Native · 토스 · 당근 metabridge · Capacitor)가 모두 같은 모양이고,
/// **메서드명에 `v2` 를 붙이는 곳은 한 곳도 없었다.** 판정 단위는 메서드다.
///
/// **기본값은 웹 폴백이다**(Hotwire 의 핵심 규칙). 웹은 네이티브가 지원할
/// 때만 브리지를 쓰고, 아니면 자기 구현으로 그린다 — 그래야 구버전 앱이
/// 자동으로 안전하다.
///
/// **메시지를 추가하면 여기도 반드시 추가한다.** 안 하면 웹이 "미지원" 으로
/// 보고 폴백을 그린다 — 조용히 깨지는 것보다 낫지만 기능은 안 나간다.
const List<String> kBridgeCapabilities = [
  // Stage A
  'height',
  'ready',
  'navigate',
  'back',
  // 웹 스크롤 → 네이티브 하단 네비 축소·복귀, 웹 시트가 열린 동안 네비 숨김.
  // 탭 웹뷰에서만 동작하고 네비가 없는 화면은 조용히 무시한다.
  'scroll',
  'navVisible',
  // 웹 화면의 이벤트·page_view 를 네이티브 Analytics 로 넘긴다(식별·세션을 앱과 한 곳에 둔다).
  'track',
  // 토글·새로고침 발동 같은 순간의 햅틱. 구앱은 없어 웹이 조용히 건너뛴다.
  'haptic',
  // Stage C
  'openPhotoViewer',
  // 알림 권한 조회·요청(마이 구독 화면의 안내 배너).
  'getNotificationPermission',
  'requestNotificationPermission',
  // 웹이 인증 실패(만료 토큰 401·쿠키 유실)를 만났을 때 토큰 갱신 + 쿠키 재적용을 요청한다.
  // 구앱은 이 능력이 없어 웹이 기존 "로그인 필요" 안내로 떨어진다.
  'refreshAuth',
  // 계정 설정(웹)의 로그아웃·회원탈퇴. 토큰·소셜 SDK·분석 식별이 전부
  // 네이티브에 있어 웹이 직접 못 한다 — 끝나면 로그인 화면으로 간다.
  'signOut',
  'withdraw',
  // 기기 설정 읽기·쓰기. 허용 키는 `web_prefs.dart` 의 화이트리스트다.
  'getPref',
  'setPref',
];

/// 네이티브가 웹에 알려 주는 환경.
///
/// 토큰 자체는 쿠키로 가고 여기엔 담지 않는다 — JS 로 읽히는 자리에 토큰을
/// 두 벌 두지 않는다.
class BridgeEnv {
  const BridgeEnv({
    required this.signedIn,
    required this.reduceMotion,
    required this.safeAreaTop,
    required this.safeAreaBottom,
    this.hasBottomNav = false,
    this.appVersion,
    this.supports = kBridgeCapabilities,
  });

  final bool signedIn;
  final bool reduceMotion;
  final double safeAreaTop;
  final double safeAreaBottom;

  /// 이 웹뷰 위에 네이티브 하단 네비가 떠 있는가(탭 웹뷰 true, push 한 단독 화면 false).
  /// 웹이 바닥 고정 UI 여백을 정확히 정한다 — 구버전 앱은 이 필드가 없어 웹이 추정으로 떨어진다.
  final bool hasBottomNav;

  /// 앱 버전(`1.0.42+92`). 웹이 분기에 쓰기보다 **로그·문의 대응**에 쓴다 —
  /// 기능 판정은 [supports] 로 한다(버전 비교는 `1.0.9` vs `1.1.0` 처럼
  /// 자릿수를 독립 비교하다 틀리는 사고가 흔하다).
  final String? appVersion;

  /// 이 앱이 처리할 수 있는 메시지 이름.
  final List<String> supports;

  Map<String, Object?> toJson() => {
    'signedIn': signedIn,
    'reduceMotion': reduceMotion,
    'safeAreaTop': safeAreaTop,
    'safeAreaBottom': safeAreaBottom,
    'hasBottomNav': hasBottomNav,
    'supports': supports,
    if (appVersion != null) 'appVersion': appVersion,
  };

  /// 지금 환경을 모은다.
  ///
  /// **조립을 한 곳에 둔다** — 웹뷰 화면이 둘(push 용 `WebViewScreen`,
  /// 탭용 워밍업)이라 각자 만들면 한쪽만 필드를 빠뜨린다. 실제로 능력
  /// 목록을 넣을 때 탭 경로가 빠져 있었다.
  ///
  /// [context] 가 없으면 세이프 에어리어를 0 으로 둔다 — 워밍업처럼 화면에
  /// 붙기 전에 부르는 경로가 있다.
  static BridgeEnv current({
    required bool signedIn,
    BuildContext? context,
    bool hasBottomNav = false,
  }) {
    final media = context == null ? null : MediaQuery.maybeOf(context);
    return BridgeEnv(
      signedIn: signedIn,
      reduceMotion: media?.disableAnimations ?? false,
      safeAreaTop: media?.padding.top ?? 0,
      safeAreaBottom: media?.padding.bottom ?? 0,
      hasBottomNav: hasBottomNav,
      appVersion: api.appVersion,
    );
  }
}
