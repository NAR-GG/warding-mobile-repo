import 'dart:async';

import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_account.dart';
import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/bridge_protocol.dart';
import 'package:warding/app/bridge/web_permissions.dart' as permissions;
import 'package:warding/app/bridge/web_edge_swipe_back.dart';
import 'package:warding/app/bridge/web_prefs.dart';
import 'package:warding/app/bridge/webview_auth.dart';
import 'package:warding/app/navigation/webview_navigate.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/api_config.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding/app/bridge/web_insets.dart';
import 'package:warding/core/ui/load_error.dart';
import 'package:warding/core/ui/webview/warding_webview.dart';
import 'package:warding_i18n/app_localizations.dart';
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/core/ui/community_photo_viewer.dart';

/// 이 진행률(%)을 넘으면 첫 화면이 그려졌다고 보고 가림막을 걷는다.
const int _kRevealProgress = 30;

/// 웹으로 간 화면을 띄우는 네이티브 껍데기.
///
/// **이 화면 하나가 모든 웹뷰 화면을 맡는다.** 어느 URL 을 열지는
/// `app/navigation/webview_routes.dart` 가 정한다.
///
/// `app/` 에 있는 이유: 인증(`features/auth`)·사진 뷰어(`features/community`)·
/// 네비게이션을 전부 알아야 조립된다 — 기능 2개 이상의 구현을 아는 코드다.
class WebViewScreen extends StatefulWidget {
  const WebViewScreen({
    super.key,
    required this.route,
    this.params = const {},
    this.title,
  });

  final WebRoute route;
  final Map<String, String> params;

  /// 네이티브 앱바 제목. null 이면 앱바를 그리지 않는다(웹이 헤더를 그린다).
  final String? title;

  @override
  State<WebViewScreen> createState() => _WebViewScreenState();
}

class _WebViewScreenState extends State<WebViewScreen> {
  final _auth = WebViewAuth();
  BridgeHandler? _bridge;

  /// 로그인에서 돌아왔을 때 다시 로드하려고 들고 있는다.
  WebViewController? _controller;

  /// 첫 페인트 전까지 덮어 두는 가림막. 흰 플래시와 깜빡임을 막는다.
  bool _ready = false;

  /// 쿠키를 심기 전에는 로드를 시작하지 않는다 — 토큰 없이 로드되면 SSR 이
  /// 비로그인 화면을 그려 버리고, 그게 전환의 이점을 지운다.
  bool _authApplied = false;

  bool _loadFailed = false;

  @override
  void initState() {
    super.initState();
    _applyAuth();
  }

  Future<void> _applyAuth() async {
    // 만료 토큰을 심으면 서버가 401 을 받아 "로그인 필요" 가 뜬다 — 갱신해서 심는다.
    await _auth.applyFresh(webHost: ApiConfig.webViewHost);
    if (mounted) setState(() => _authApplied = true);
  }

  /// 쿠키를 다시 심고 웹을 새로 받는다.
  ///
  /// **쿠키만 갱신하면 화면은 그대로다** — 이미 그려진 HTML 은 비로그인
  /// 상태로 SSR 된 것이라, 다시 로드해야 로그인 상태가 반영된다.
  Future<void> _reloadWithAuth() async {
    await _auth.applyFresh(webHost: ApiConfig.webViewHost, forceCookie: true);
    if (!mounted) return;
    await _controller?.reload();
  }

  void _onLoadError() {
    if (mounted && !_loadFailed) setState(() => _loadFailed = true);
  }

  Future<void> _retryLoad() async {
    await _auth.applyFresh(webHost: ApiConfig.webViewHost);
    if (!mounted) return;
    setState(() => _loadFailed = false);
    await _controller?.loadRequest(
      Uri.parse(widget.route.url(params: widget.params)),
    );
  }

  void _onControllerCreated(WebViewController controller) {
    _controller = controller;
    final bridge = BridgeHandler(
      controller: controller,
      onHeight: (h) {
        // 지금은 웹뷰가 화면을 꽉 채운다. 네이티브 스크롤 안에 끼울 때 쓴다.
        debugPrint('[Bridge] height=$h');
      },
      onReady: (at) {
        debugPrint('[Bridge] ready at $at');
        if (mounted) setState(() => _ready = true);
        // 페이지 로드가 끝난 시점에는 웹이 아직 하이드레이션 전이라 `env` 를 못 받았을 수 있다
        // (수신 함수가 없으면 `_push` 가 넘어간다). `ready` 는 수신기가 설치된 뒤에 오므로 다시 보낸다.
        unawaited(_pushEnv());
      },
      onBack: () {
        debugPrint('[Bridge] back');
        if (mounted) Navigator.of(context).maybePop();
      },
      onNavigate: (route) async {
        if (!mounted) return;
        final opened = await openNativeRoute(context, route);
        // 모르는 이름이면 로그를 남긴다 — 웹이 새 화면을 추가했는데
        // `kNativeRoutes` 에 안 넣은 경우다.
        if (!opened) {
          debugPrint('[Bridge] 모르는 navigate 대상: $route');
          return;
        }
        // **로그인에서 돌아오면 쿠키를 다시 심고 웹을 새로 받는다.**
        // 안 하면 토큰이 생겼는데도 화면은 비로그인 상태로 남아, 사용자가
        // 로그인하고 돌아왔는데 버튼이 또 로그인으로 보낸다.
        if (route == 'login' && mounted) await _reloadWithAuth();
      },
      openPhotoViewer: (urls, index) async {
        if (!mounted) return;
        CommunityPhotoViewer.open(context, urls: urls, initialIndex: index);
      },
      signOut: () => bridgeSignOut(context),
      withdraw: () => bridgeWithdraw(context),
      getPref: (key) async {
        final pref = kWebPrefs[key];
        if (pref == null) throw ArgumentError('허용되지 않은 설정 키: $key');
        return pref.read();
      },
      setPref: (key, value) async {
        final pref = kWebPrefs[key];
        if (pref == null) throw ArgumentError('허용되지 않은 설정 키: $key');
        await pref.write(value);
      },
      refreshAuth: (serverRejected) async {
        final ok = await _auth.recover(
          webHost: ApiConfig.webViewHost,
          serverRejected: serverRejected,
        );
        return ok ? 'ok' : 'signedOut';
      },
      getNotificationPermission: permissions.isNotificationPermissionGranted,
      requestNotificationPermission: permissions.requestNotificationPermission,
    )..attach();
    _bridge = bridge;
  }

  Future<void> _onPageFinished() async {
    // **가림막을 여기서 걷는다.** 브리지 `ready` 를 기다리면 안 된다 — 그건
    // JS 가 전부 로드되고 하이드레이션이 끝나야 오는 신호라, 서버가 보낸
    // HTML 이 이미 그려졌는데도 화면을 덮고 있게 된다. SSR 로 얻은 이득을
    // 통째로 버리는 셈이다(실측으로 겪었다 — "화면이 엄청 느리다").
    if (mounted && !_ready) setState(() => _ready = true);

    // 웹이 `ready` 를 보내기 전에도 환경은 미리 넣어 둔다. 수신 함수가 아직
    // 없으면 `_push` 가 조용히 넘어간다.
    //
    // **토큰을 먼저 읽고 그다음에 context 를 쓴다.** 순서를 바꾸면 await
    // 뒤에 사라진 위젯의 context 를 건드리게 된다.
    await _pushEnv();
  }

  Future<void> _pushEnv() async {
    final signedIn = await AuthService.instance.jwt != null;
    if (!mounted) return;

    await _bridge?.broadcastEnv(
      BridgeEnv.current(signedIn: signedIn, context: context),
    );
  }

  @override
  void dispose() {
    _bridge?.detach();
    _bridge = null;
    _controller?.loadRequest(Uri.parse('about:blank'));
    _controller = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !edgeSwipeBackSupported,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.of(context).pop();
      },
      child: Scaffold(
        backgroundColor: AppColors.narDark800,
        appBar: widget.title == null
            ? null
            : AppBar(
                backgroundColor: AppColors.narDark800,
                title: Text(widget.title!),
              ),
        body: !_authApplied
            // 쿠키를 심기 전에는 로드하지 않는다.
            ? const SizedBox.shrink()
            : SafeArea(
                // 웹이 자기 헤더를 그리므로 네이티브 앱바가 없다. 그대로 두면
                // 제목이 상태바에 가린다 — 상단만 띄운다.
                top: !webDrawsUnderStatusBar,
                bottom: false,
                child: Stack(
                  children: [
                    WebEdgeSwipeBack(
                      canSwipeBack: () async {
                        final c = _controller;
                        return c != null && await webCanSwipeBack(c);
                      },
                      onSwipeBack: () async =>
                          _controller?.runJavaScript(kSwipeBackScript),
                      coverColor: AppColors.narDark800,
                      child: WardingWebView(
                        initialUrl: widget.route.url(params: widget.params),
                        webHost: ApiConfig.webViewHost,
                        onControllerCreated: _onControllerCreated,
                        onPageFinished: _onPageFinished,
                        onLoadError: _onLoadError,
                        // 서버가 스트리밍한 첫 화면(웹 스켈레톤)이 그려지면 곧바로 가림막을 걷는다.
                        // `onPageFinished` 는 데이터까지 다 받아야 와서, 웹이 스켈레톤을 그려 놓고도
                        // 가림막이 그 위를 덮는다.
                        onProgress: (p) {
                          if (p >= _kRevealProgress && mounted && !_ready) {
                            setState(() => _ready = true);
                          }
                        },
                      ),
                    ),
                    // 가림막은 **첫 HTML 이 그려지기 전**에만 덮는다
                    // (`onPageFinished` 에서 걷는다). 웹뷰 배경색이 이미
                    // 같은 토큰이라 흰 플래시는 그것만으로 막히지만, 직전
                    // 화면이 잠깐 비치는 것을 막으려고 남겨 둔다.
                    if (!_ready)
                      const ColoredBox(
                        color: AppColors.narDark800,
                        child: SizedBox.expand(),
                      ),
                    if (_loadFailed)
                      ColoredBox(
                        color: AppColors.narDark800,
                        child: SizedBox.expand(
                          child: LoadError(
                            message: AppLocalizations.of(
                              context,
                            )!.webviewLoadFailed,
                            onRetry: () => unawaited(_retryLoad()),
                            closeLabel: AppLocalizations.of(
                              context,
                            )!.webviewLoadGoBack,
                            onClose: () => Navigator.of(context).maybePop(),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
      ),
    );
  }
}
