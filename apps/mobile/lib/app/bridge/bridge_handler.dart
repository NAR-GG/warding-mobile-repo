import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_protocol.dart';

/// 웹에서 온 메시지를 해석해 네이티브 동작으로 잇는다.
///
/// **화면을 띄우고 여러 기능의 구현을 알아야 하므로 `app/` 에 둔다** —
/// `app/` 의 판별 기준("기능 2개 이상의 화면이나 구현을 알아야 하나")에 맞는다.
///
/// 데이터 요청은 받지 않는다. 웹이 API 를 직접 부른다(→ spec "데이터는 웹이
/// 직접 받는다"). 브리지는 **네이티브만 할 수 있는 일**만 맡는다.
class BridgeHandler {
  BridgeHandler({
    required this.controller,
    required this.onHeight,
    required this.onReady,
    required this.onBack,
    required this.onNavigate,
    required this.openPhotoViewer,
    required this.share,
    this.signOut,
    this.withdraw,
    this.getPref,
    this.setPref,
    this.onScroll,
    this.onNavVisible,
    this.getNotificationPermission,
    this.requestNotificationPermission,
    this.refreshAuth,
  });

  final WebViewController controller;

  /// 본문 높이 통지. 웹뷰를 네이티브 스크롤에 끼울 때 쓴다.
  final void Function(double height) onHeight;

  /// 첫 페인트 완료. 로딩 가림막을 걷는다.
  final void Function(DateTime at) onReady;

  /// 뒤로가기. 웹 히스토리가 아니라 네이티브 스택을 되돌린다.
  final VoidCallback onBack;

  /// 네이티브 화면 이동 요청.
  final void Function(String route) onNavigate;

  /// 사진 전체화면 뷰어 (Stage C).
  final Future<void> Function(List<String> urls, int index) openPhotoViewer;

  /// 시스템 공유 시트 (Stage C).
  final Future<void> Function(String url, String? title) share;

  /// 로그아웃 (Stage C). **없으면 이 화면은 처리할 수 없다** — 탭 화면은
  /// 계정 설정을 열지 않으므로 넘기지 않는다.
  final Future<void> Function()? signOut;

  /// 회원탈퇴 (Stage C). 실패하면 던진다 — 웹이 안내를 띄운다.
  final Future<void> Function()? withdraw;

  /// 기기 설정 읽기 (Stage C). 모르는 키면 던진다.
  final Future<String> Function(String key)? getPref;

  /// 웹 스크롤 위치 통지(Stage A, `y` px). 하단 네비가 있는 탭 화면만 넘긴다 — 없으면 무시한다
  /// (네비 없는 화면에서 오는 것은 오류가 아니다).
  final void Function(double y)? onScroll;

  /// 하단 네비 표시 여부 통지(Stage A). 네비가 있는 탭 화면만 넘긴다 — 없으면 무시한다.
  final void Function(bool visible)? onNavVisible;

  /// 알림 권한이 허용돼 있는가 (Stage C).
  final Future<bool> Function()? getNotificationPermission;

  /// 알림 권한을 요청한다 (Stage C). 허용되면 true.
  final Future<bool> Function()? requestNotificationPermission;

  /// 인증 복구 (Stage C). 토큰을 갱신하고 쿠키를 다시 심은 뒤 `'ok'` 또는 `'signedOut'` 을
  /// 돌려준다. 인자는 서버가 토큰을 거부했는지(true)·쿠키가 비어 왔는지(false).
  final Future<String> Function(bool serverRejected)? refreshAuth;

  /// 기기 설정 쓰기 (Stage C). 모르는 키·값이면 던진다.
  final Future<void> Function(String key, String value)? setPref;

  /// 같은 컨트롤러에 대한 등록을 줄 세운다. `removeJavaScriptChannel` 이 비동기라, 기본
  /// 핸들러와 화면 핸들러가 겹쳐 부르면 뗌이 끝나기 전에 다시 붙여 `already exists` 로 던진다.
  static final Expando<Future<void>> _attachChain = Expando<Future<void>>();

  /// 컨트롤러별로 지금 메시지를 받을 핸들러.
  static final Expando<BridgeHandler> _active = Expando<BridgeHandler>();

  /// 채널을 이미 등록한 컨트롤러.
  static final Expando<bool> _channelInstalled = Expando<bool>();

  /// 이 핸들러를 컨트롤러의 활성 핸들러로 만든다.
  ///
  /// **채널은 컨트롤러당 한 번만 등록하고 떼지 않는다.** 이미 로드된 페이지는 로드 때의
  /// 채널 객체를 쥐고 있어서, 채널을 떼고 다시 붙이면(예전 방식) 미리 데워 둔 탭의 웹이
  /// 이후 보내는 메시지가 전부 사라졌다(실기기 e2e 로 확인 — 탭 전환 뒤 `navigate`·
  /// `signOut`·권한 조회가 응답 없음). 바뀌는 것은 메시지를 받을 핸들러뿐이다.
  void attach() {
    final c = controller;
    _active[c] = this;
    if (_channelInstalled[c] == true) return;
    _channelInstalled[c] = true;
    final prev = _attachChain[c] ?? Future<void>.value();
    _attachChain[c] = prev.then((_) async {
      try {
        await c.addJavaScriptChannel(
          kBridgeChannel,
          onMessageReceived: (message) => _active[c]?._handle(message.message),
        );
      } catch (_) {
        _channelInstalled[c] = false;
      }
    });
  }

  /// 이 컨트롤러에 활성 핸들러가 있는가. 기본 핸들러를 되살릴지 정할 때 쓴다 — 이미 다른
  /// 화면이 이어받았다면 덮어쓰지 않는다.
  static bool hasActive(WebViewController controller) =>
      _active[controller] != null;

  /// 테스트가 지금 활성인 핸들러를 확인하는 통로.
  @visibleForTesting
  static BridgeHandler? activeFor(WebViewController controller) =>
      _active[controller];

  /// 이 핸들러가 활성이면 내려놓는다. 다음 화면(또는 기본 핸들러)이 `attach` 로 이어받는다.
  ///
  /// 새 화면이 먼저 `attach` 한 뒤 옛 화면이 `detach` 해도 새 핸들러를 건드리지 않는다.
  void detach() {
    final c = controller;
    if (_active[c] == this) _active[c] = null;
  }

  /// 테스트에서 채널을 거치지 않고 직접 넣는 통로.
  ///
  /// `attach()` 는 플랫폼 채널이라 단위 테스트에서 쓸 수 없다. 메시지 해석
  /// 로직만 떼어 검증하려면 이 입구가 필요하다.
  @visibleForTesting
  Future<void> handleForTest(String raw) => _handle(raw);

  Future<void> _handle(String raw) async {
    final Object? decoded;
    try {
      decoded = jsonDecode(raw);
    } on FormatException catch (e) {
      // 웹이 깨진 문자열을 보내도 앱을 죽이지 않는다.
      debugPrint('[Bridge] 파싱 실패: $e');
      return;
    }
    if (decoded is! Map<String, dynamic>) return;

    switch (decoded['stage']) {
      case 'a':
        await _handleNotify(decoded);
      case 'c':
        await _handleCall(decoded);
      default:
        debugPrint('[Bridge] 모르는 stage: ${decoded['stage']}');
    }
  }

  Future<void> _handleNotify(Map<String, dynamic> json) async {
    switch (BridgeNotify.parse(json['type'] as String?)) {
      case BridgeNotify.height:
        final h = (json['height'] as num?)?.toDouble();
        if (h != null && h > 0) onHeight(h);
      case BridgeNotify.ready:
        final at = (json['at'] as num?)?.toInt();
        onReady(
          at == null ? DateTime.now() : DateTime.fromMillisecondsSinceEpoch(at),
        );
      case BridgeNotify.back:
        onBack();
      case BridgeNotify.navigate:
        final route = json['route'] as String?;
        if (route != null && route.isNotEmpty) onNavigate(route);
      case BridgeNotify.scroll:
        final rawY = json['y'];
        final y = rawY is num ? rawY.toDouble() : null;
        if (y != null && y.isFinite) onScroll?.call(y < 0 ? 0 : y);
      case BridgeNotify.navVisible:
        final visible = json['visible'];
        if (visible is bool) onNavVisible?.call(visible);
      case null:
        // **조용히 삼키지 않는다.** 웹은 배포 즉시 전원에게 가지만 앱은
        // 업데이트를 기다리므로, 새 메시지를 모르는 구버전이 반드시 생긴다.
        // 여기서 로그만 찍고 끝내면 웹은 "보냈으니 됐다" 고 믿고 사용자는
        // 버튼이 안 먹는 이유를 모른다 — 웹에 되돌려 폴백을 고르게 한다.
        final type = json['type'] as String?;
        debugPrint('[Bridge] 모르는 notify: $type');
        await _push({'type': 'unsupported', 'name': type});
    }
  }

  Future<void> _handleCall(Map<String, dynamic> json) async {
    final id = json['id'] as String?;
    if (id == null) return;

    try {
      switch (BridgeCall.parse(json['method'] as String?)) {
        case BridgeCall.openPhotoViewer:
          final urls = (json['urls'] as List<dynamic>? ?? const [])
              .whereType<String>()
              .toList();
          if (urls.isEmpty) throw ArgumentError('urls 가 비었다');
          await openPhotoViewer(urls, (json['index'] as num?)?.toInt() ?? 0);
          await _respond(id, ok: true);
        case BridgeCall.share:
          final url = json['url'] as String?;
          if (url == null || url.isEmpty) throw ArgumentError('url 이 없다');
          await share(url, json['title'] as String?);
          await _respond(id, ok: true);
        case BridgeCall.signOut:
          final fn = signOut;
          if (fn == null) throw UnsupportedError('이 화면은 signOut 을 처리하지 않는다');
          await fn();
          await _respond(id, ok: true);
        case BridgeCall.withdraw:
          final fn = withdraw;
          if (fn == null) throw UnsupportedError('이 화면은 withdraw 를 처리하지 않는다');
          await fn();
          await _respond(id, ok: true);
        case BridgeCall.getPref:
          final fn = getPref;
          final key = json['key'] as String?;
          if (fn == null) throw UnsupportedError('이 화면은 getPref 를 처리하지 않는다');
          if (key == null || key.isEmpty) throw ArgumentError('key 가 없다');
          await _respond(id, ok: true, value: await fn(key));
        case BridgeCall.setPref:
          final fn = setPref;
          final key = json['key'] as String?;
          final value = json['value'];
          if (fn == null) throw UnsupportedError('이 화면은 setPref 를 처리하지 않는다');
          if (key == null || key.isEmpty) throw ArgumentError('key 가 없다');
          if (value is! String) throw ArgumentError('value 가 문자열이 아니다');
          await fn(key, value);
          await _respond(id, ok: true);
        case BridgeCall.getNotificationPermission:
          final fn = getNotificationPermission;
          if (fn == null) {
            throw UnsupportedError(
              '이 화면은 getNotificationPermission 을 처리하지 않는다',
            );
          }
          await _respond(
            id,
            ok: true,
            value: await fn() ? 'granted' : 'denied',
          );
        case BridgeCall.requestNotificationPermission:
          final fn = requestNotificationPermission;
          if (fn == null) {
            throw UnsupportedError(
              '이 화면은 requestNotificationPermission 을 처리하지 않는다',
            );
          }
          await _respond(
            id,
            ok: true,
            value: await fn() ? 'granted' : 'denied',
          );
        case BridgeCall.refreshAuth:
          final fn = refreshAuth;
          if (fn == null) {
            throw UnsupportedError('이 화면은 refreshAuth 를 처리하지 않는다');
          }
          await _respond(
            id,
            ok: true,
            value: await fn(json['serverRejected'] == true),
          );
        case null:
          throw ArgumentError('모르는 method: ${json['method']}');
      }
    } catch (e) {
      await _respond(id, ok: false, error: '$e');
    }
  }

  /// Stage C 응답. 웹의 `__wardingReceive` 로 되돌린다.
  Future<void> _respond(
    String id, {
    required bool ok,
    Object? value,
    String? error,
  }) => _push({
    'id': id,
    'ok': ok,
    if (ok) 'value': value else 'error': error ?? '알 수 없는 오류',
  });

  /// Stage B 브로드캐스트 — 환경 변경.
  Future<void> broadcastEnv(BridgeEnv env) =>
      _push({'type': 'env', 'env': env.toJson()});

  /// Stage B 브로드캐스트 — 토큰이 갱신됐다.
  ///
  /// 쿠키는 이 호출 **전에** 다시 심어야 한다. 웹은 이 신호를 받고 서버
  /// 데이터를 다시 받기만 한다.
  Future<void> broadcastAuthChanged() => _push({'type': 'auth-changed'});

  Future<void> _push(Map<String, Object?> payload) async {
    // 웹 쪽 수신 함수가 아직 설치되지 않았을 수 있다(로드 중). 그때는
    // 조용히 넘어간다 — 던지면 호출부마다 try 를 달아야 한다.
    final json = jsonEncode(jsonEncode(payload));
    try {
      await controller.runJavaScript(
        'window.__wardingReceive && window.__wardingReceive($json)',
      );
    } catch (e) {
      debugPrint('[Bridge] push 실패: $e');
    }
  }
}
