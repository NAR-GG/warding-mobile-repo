import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:warding_tokens/app_dimens.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_account.dart';
import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/web_permissions.dart' as permissions;
import 'package:warding/app/bridge/web_prefs.dart';
import 'package:warding/app/bridge/web_edge_swipe_back.dart';
import 'package:warding/app/bridge/webview_auth.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/app/navigation/tab_navigation.dart';
import 'package:warding/app/navigation/webview_navigate.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/api_config.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/ui/app_bottom_nav_dock.dart';
import 'package:warding/core/ui/load_error.dart';
import 'package:warding_i18n/app_localizations.dart';
import 'package:warding/core/ui/community_photo_viewer.dart';
import 'package:warding/app/bridge/post_list_item_skeleton.dart';
import 'package:warding/app/bridge/web_insets.dart';

/// 하단 탭이 붙은 웹뷰 화면.
///
/// **탭마다 자기 웹뷰를 갖는다**(→ [WebViewWarmup.of]). 홈 탭은 홈, 일정 탭은 일정,
/// 커뮤니티 탭은 커뮤니티 웹 화면만 본다 — 웹뷰를 탭끼리 돌려쓰지 않는다. 한 번 만든
/// 웹뷰는 그 탭이 계속 쓰므로 다시 들어올 때 1.5초 로드를 또 치르지 않는다.
///
/// [shell] 을 주면 **셸 안의 본문**으로 쓴다 — 하단 네비는 셸이 하나만 그리므로 이 화면은 바를 그리지
/// 않고, 스크롤·네비 숨김 신호만 셸에 넘긴다(→ `MainTabShell`).
///
/// 웹은 **본문만** 그리고 탭은 네이티브가 그린다. 웹뷰가 탭까지 그리면
/// 네이티브 탭과 두 겹이 되고, 탭 전환이 웹 라우팅이 되어 다른 탭(홈·일정)
/// 으로 갈 수 없다.
/// 셸 안의 탭 본문이 셸에 알리는 통로.
class TabShellHooks {
  const TabShellHooks({required this.onScrollY, required this.onNavVisible});

  /// 웹 본문의 스크롤 위치(px) — 셸이 네비 축소 여부를 정한다.
  final ValueChanged<double> onScrollY;

  /// 웹 시트·다이얼로그가 열려 있는 동안 false.
  final ValueChanged<bool> onNavVisible;
}

class WebViewTabScreen extends StatefulWidget {
  const WebViewTabScreen({
    super.key,
    required this.route,
    required this.tab,
    this.params = const {},
    this.reloadOnEnter = false,
    this.reloadStaleAfter,
    this.shell,
  });

  /// 테스트가 플랫폼뷰 대신 가짜 위젯을 끼우는 통로. 운영 코드는 건드리지 않는다.
  @visibleForTesting
  static Widget Function(WebViewController controller)? debugWebViewBuilder;

  /// 셸 안에서 쓸 때의 연결. null 이면 예전처럼 화면이 자기 하단 네비를 그린다
  /// (네이티브 폴백 화면이 직접 여는 경우).
  final TabShellHooks? shell;

  final WebRoute route;

  /// 이 화면이 속한 탭. 하단 네비의 활성 표시에 쓴다.
  final AppNavTab tab;

  final Map<String, String> params;

  /// 같은 주소가 이미 떠 있어도 들어올 때 다시 받는다. 문서가 살아 있어 웹이
  /// 재진입을 알 수 없는 화면(마이구독 피드 — 읽음 처리·새 알림)만 켠다.
  final bool reloadOnEnter;

  final Duration? reloadStaleAfter;

  @override
  State<WebViewTabScreen> createState() => _WebViewTabScreenState();
}

class _WebViewTabScreenState extends State<WebViewTabScreen> {
  /// 이 탭의 웹뷰. 탭에 고정이라 다른 탭과 섞이지 않는다.
  late final WebViewWarmup _warmup = WebViewWarmup.of(widget.tab);
  BridgeHandler? _bridge;

  /// 웹 스크롤에 맞춰 하단 네비를 줄이고 되돌린다(네이티브 탭 화면의 `BottomNavShrinkController` 와 같다).
  final BottomNavShrinkController _navShrink = BottomNavShrinkController();

  /// 웹의 시트·다이얼로그가 열려 있는 동안 false — 네이티브 모달은 네비 위를 덮는다.
  final ValueNotifier<bool> _navVisible = ValueNotifier<bool>(true);

  /// 웹이 하이드레이션을 마치고 `ready` 를 보냈는가. 가림막은 `onPageFinished` 만 기다리지
  /// 않고 이것으로도 걷는다 — 페이지 로드는 이미지까지 기다려서, 웹이 이미 그려 놓은
  /// 화면(웹 스켈레톤 포함)을 네이티브 가림막이 오래 가린다.
  bool _webReady = false;

  bool _systemBackPending = false;

  void _leaveTab() {
    if (!mounted) return;
    if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      SystemNavigator.pop();
    }
  }

  Future<void> _handleSystemBack() async {
    if (!_warmup.active) return;
    _systemBackPending = true;
    Timer(const Duration(milliseconds: 500), () => _systemBackPending = false);
    try {
      final handled = await _warmup.controller!.runJavaScriptReturningResult(
        kSystemBackScript,
      );
      if ('$handled' == 'true') return;
    } on Object {
      debugPrint('[Bridge] 시스템 뒤로가기 스크립트 실패');
    }
    _systemBackPending = false;
    _leaveTab();
  }

  void _rebuildSafely() {
    // 빌드 중에 불려도 안전하게 — 다음 프레임에 갱신한다.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void initState() {
    super.initState();

    // 웹뷰가 없으면 만든다(첫 방문). 컨트롤러는 즉시 생기고 로드는 뒤에서 진행된다.
    unawaited(_warmup.warm());
    final controller = _warmup.controller!;

    _attachBridge(controller);
    _warmup.addLoadListener(_rebuildSafely);

    // 이미 떠 있던 웹뷰에 다시 들어왔을 때만 의미가 있다(첫 방문은 이미 로드 중이다).
    unawaited(
      _warmup.enter(
        reload: widget.reloadOnEnter,
        staleAfter: widget.reloadStaleAfter,
      ),
    );
  }

  @override
  void dispose() {
    // 컨트롤러는 워밍업이 들고 있으므로 버리지 않는다. 브리지만 뗀다 —
    // 다음 진입에서 새 화면이 다시 붙인다.
    _bridge?.detach();
    _bridge = null;
    // 웹뷰는 계속 살아 있으니 기기 설정에 답하는 기본 핸들러를 되살린다.
    _warmup.restoreDefaultBridge();
    _warmup.removeLoadListener(_rebuildSafely);
    _navShrink.dispose();
    _navVisible.dispose();
    super.dispose();
  }

  void _attachBridge(WebViewController controller) {
    _bridge = BridgeHandler(
      controller: controller,
      onHeight: (_) {},
      onReady: (_) {
        // 웹 수신기가 설치된 뒤에 오는 신호 — 로드 직후 보낸 env 를 놓쳤을 수 있어 다시 보낸다.
        unawaited(_warmup.broadcastEnv());
        if (!mounted) return;
        setState(() => _webReady = true);
      },
      // 탭 화면은 되돌아갈 네이티브 화면이 없다 — 웹이 자체 히스토리를
      // 먼저 쓰므로 여기 오는 것은 "웹에서도 되돌릴 곳이 없다" 는 뜻이다.
      onBack: () {
        if (!_systemBackPending) return;
        _systemBackPending = false;
        _leaveTab();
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
        // 로그인에서 돌아오면 쿠키를 다시 심고 이 탭의 웹을 새로 받는다 — 안 하면 토큰이
        // 생겼는데도 화면은 비로그인 상태로 남는다(`WebViewScreen` 과 같다).
        if (route == 'login' && mounted) {
          await WebViewAuth().applyFresh(
            webHost: ApiConfig.webViewHost,
            forceCookie: true,
          );
          await _warmup.controller?.reload();
        }
      },
      refreshAuth: (serverRejected) async {
        final ok = await WebViewAuth().recover(
          webHost: ApiConfig.webViewHost,
          serverRejected: serverRejected,
        );
        return ok ? 'ok' : 'signedOut';
      },
      // 기기 설정(Stage C) — 마이페이지 안내 배너·언어, 홈 팝업, 일정 필터가 읽고 쓴다.
      // 이게 없으면 탭 화면의 설정 읽기가 전부 실패한다.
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
      openPhotoViewer: (urls, index) async {
        if (!mounted) return;
        CommunityPhotoViewer.open(context, urls: urls, initialIndex: index);
      },
      signOut: () => bridgeSignOut(context),
      withdraw: () => bridgeWithdraw(context),
      // 웹 스크롤 → 하단 네비 축소·복귀, 웹 시트가 열린 동안 네비 숨김.
      onScroll: widget.shell?.onScrollY ?? _navShrink.handleScrollY,
      onNavVisible:
          widget.shell?.onNavVisible ??
          (visible) => _navVisible.value = visible,
      getNotificationPermission: permissions.isNotificationPermissionGranted,
      requestNotificationPermission: permissions.requestNotificationPermission,
    )..attach();
  }

  static Widget _realWebView(WebViewController c) =>
      WebViewWidget(controller: c);

  /// 웹이 뜨기 전 가림막. **커뮤니티만 목록 스켈레톤**을 쓴다 — 다른 탭에 커뮤니티 모양이
  /// 보이면 엉뚱한 화면이 뜬 것처럼 보인다. 나머지는 무늬 없는 배경이다.
  Widget _placeholder(BuildContext context) {
    if (widget.route.path.startsWith('/community')) return _skeleton(context);
    // 스피너를 그리지 않는다 — 서버가 첫 화면을 스트리밍하면(웹 스켈레톤) 가림막이 곧바로
    // 걷히므로, 그 전 짧은 구간은 같은 색의 빈 배경이 이어지는 편이 스피너 → 스켈레톤 전환보다 덜 튄다.
    return const ColoredBox(
      color: AppColors.narDark800,
      child: SizedBox.expand(),
    );
  }

  /// 웹이 뜨기 전 자리를 메우는 목록 스켈레톤.
  ///
  /// 네이티브 커뮤니티 화면이 쓰던 위젯을 그대로 쓴다 — 전환 중에도 같은
  /// 모양이 보여야 "다른 화면" 처럼 느껴지지 않는다.
  Widget _skeleton(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    final scale =
        width.clamp(AppDimens.scaleMin, AppDimens.scaleMax) /
        AppDimens.scaleBase;

    return ColoredBox(
      color: AppColors.narDark800,
      child: ListView.builder(
        // 아직 받을 데이터가 없다 — 스크롤을 막아 빈 공간이 튀지 않게 한다.
        physics: const NeverScrollableScrollPhysics(),
        itemCount: 6,
        itemBuilder: (_, _) => PostListItemSkeleton(scale: scale),
      ),
    );
  }

  /// 로드 실패 안내.
  ///
  /// **이게 없으면 스켈레톤이 영원히 떠 있는다** — 네트워크가 끊기면
  /// `onPageFinished` 가 오지 않아 "곧 뜨겠지" 상태로 멈춘다.
  Widget _loadError(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return ColoredBox(
      color: AppColors.narDark800,
      child: LoadError(
        message: l.communityLoadFailed,
        onRetry: () async {
          await _warmup.retry();
          if (mounted) setState(() {});
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = _warmup.controller!;

    final web = SafeArea(
      top: !webDrawsUnderStatusBar,
      bottom: false,
      child: Stack(
        children: [
          WebEdgeSwipeBack(
            canSwipeBack: () => webCanSwipeBack(controller),
            onSwipeBack: () => controller.runJavaScript(kSwipeBackScript),
            coverColor: AppColors.narDark800,
            child: (WebViewTabScreen.debugWebViewBuilder ?? _realWebView)(
              controller,
            ),
          ),
          // 웹이 아직 안 떴으면 **네이티브 스켈레톤**을 덮는다.
          //
          // 전에는 불투명 검정이었는데, 워밍업이 끝나기 전에 탭을
          // 누르면 빈 화면이 그대로 보였다. 웹 스켈레톤은 웹뷰가
          // 로드돼야 그려지므로 이 구간을 덮을 수 없다 — 네이티브가
          // 그려야 한다.
          //
          // 모양이 웹 스켈레톤과 두 벌이 되는 것은 감수한다. 둘 다
          // `PostCard`·`PostListItem` 의 수치를 따르므로 어긋나면
          // 눈에 띈다.
          if (_warmup.failed)
            _loadError(context)
          else if (!_warmup.loaded && !_warmup.painted && !_webReady)
            _placeholder(context),
        ],
      ),
    );

    // 셸 안에서는 바를 그리지 않는다 — 바는 셸이 하나만 들고 있다.
    final Widget body = widget.shell != null
        ? ColoredBox(color: AppColors.narDark800, child: web)
        : _scaffold(web);

    return PopScope(
      canPop: !systemBackIntercepted,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) unawaited(_handleSystemBack());
      },
      child: body,
    );
  }

  Widget _scaffold(Widget web) {
    return Scaffold(
      backgroundColor: AppColors.narDark800,
      body: Stack(
        children: [
          web,
          // 네이티브 커뮤니티 화면과 같은 위치(`community_screen.dart`).
          Positioned(
            left: 0,
            right: 0,
            bottom: AppDimens.componentBottomNavBottomGap,
            child: AppBottomNavDock(
              currentTab: widget.tab,
              shrink: _navShrink,
              visible: _navVisible,
              onTabSelected: (next) =>
                  handleNavTabSelected(context, widget.tab, next),
            ),
          ),
        ],
      ),
    );
  }
}
