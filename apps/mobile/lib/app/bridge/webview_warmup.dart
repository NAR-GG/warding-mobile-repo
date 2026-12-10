import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/bridge_protocol.dart';
import 'package:warding/app/bridge/web_permissions.dart' as permissions;
import 'package:warding/app/bridge/web_prefs.dart';
import 'package:warding/app/bridge/webview_auth.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/config/app_language.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/ui/webview/external_link.dart';
import 'package:warding/features/auth/data/auth_service.dart';

/// 탭마다 웹뷰를 **하나씩 만들어 두고 그 탭이 계속 쓴다.**
///
/// 왜 필요한가 — 탭을 누를 때마다 웹뷰를 새로 만들면 1.5초가 걸린다
/// (실측 2026-11-20, iOS 시뮬레이터): 쿠키 330ms + WKWebView 생성 ~400ms +
/// JS 하이드레이션 ~800ms, 서버 HTML 은 13ms 다. 그래서 탭의 웹뷰를 만들어 두고
/// 다시 들어오면 그대로 보여 준다.
///
/// **웹뷰 하나를 여러 탭이 돌려쓰지 않는다.** 한때 컨트롤러 하나의 주소를 탭마다
/// 갈아 끼웠는데, 탭 전환 중에는 이전·새 화면이 겹쳐 살아 있어서 같은 컨트롤러를 두
/// `WebViewWidget` 이 동시에 그리게 되고(`recreating_view`), 브리지 채널이 두 번
/// 등록되며(`WardingBridge already exists`), 홈 탭에 커뮤니티가 뜨는 일이 생겼다.
/// 탭마다 컨트롤러가 따로면 이 문제가 구조적으로 없다 — **각 탭은 자기 주소 하나만
/// 본다.** 일정·경기리스트 탭은 같은 웹 화면이라 한 웹뷰를 쓴다.
///
/// 앱이 뜰 때 홈 탭을 먼저 데우고, 홈이 뜬 뒤 나머지 탭을 하나씩 데운다([warmAll]).
///
/// **한계를 적어 둔다.**
/// - 방문한 탭만큼 웹뷰가 메모리에 상주한다(최대 6개 — 마이구독 포함).
/// - 상세·검색·글쓰기처럼 push 로 열리는 화면은 여전히 새로 만든다.
/// - 데이터가 낡을 수 있다 — `reloadOnEnter` 인 탭은 들어올 때 다시 받는다.
class WebViewWarmup {
  WebViewWarmup._(this.tab, this.route);

  /// 탭별 인스턴스. 일정·경기리스트는 같은 웹 화면이라 한 인스턴스다.
  static final Map<AppNavTab, WebViewWarmup> _byTab = {};

  static WebViewWarmup of(AppNavTab tab) {
    final key = tab == AppNavTab.matchList ? AppNavTab.schedule : tab;
    return _byTab.putIfAbsent(key, () => WebViewWarmup._(key, _routeFor(key)));
  }

  static WebRoute _routeFor(AppNavTab tab) => switch (tab) {
    AppNavTab.home => homeRoute,
    AppNavTab.schedule || AppNavTab.matchList => scheduleRoute,
    AppNavTab.myPlayer => myPlayerRoute,
    AppNavTab.community => communityListRoute,
    AppNavTab.subscription => subscriptionFeedRoute,
    AppNavTab.mypage => mypageRoute,
  };

  /// 앱이 뜬 뒤 호출한다. 홈 탭을 먼저 데우고, **홈이 다 뜬 뒤** 나머지 탭을 하나씩 데운다
  /// (동시에 만들면 첫 화면이 느려진다). 처음 들어올 때 1.5초를 치르지 않게 하는 용도다.
  static Future<void> warmAll() async {
    final home = of(AppNavTab.home);
    final done = Completer<void>();
    void onHome() {
      if (home.loaded || home.failed) {
        home.removeLoadListener(onHome);
        if (!done.isCompleted) done.complete();
      }
    }

    home.addLoadListener(onHome);
    unawaited(home.warm());
    // 홈이 끝내 안 떠도 무한히 기다리지 않는다.
    await done.future.timeout(const Duration(seconds: 15), onTimeout: () {});
    home.removeLoadListener(onHome);

    for (final tab in [
      AppNavTab.subscription,
      AppNavTab.schedule,
      AppNavTab.myPlayer,
      AppNavTab.community,
      AppNavTab.mypage,
    ]) {
      await Future<void>.delayed(const Duration(milliseconds: 800));
      await of(tab).warm();
    }
  }

  final AppNavTab tab;

  /// 이 탭이 보여 주는 웹 경로(탭에 고정).
  final WebRoute route;

  /// 웹뷰를 아직 만들지 않았을 때 [openWith] 가 맡겨 둔 쿼리. 첫 로드가 한 번 쓰고 비운다.
  Map<String, String>? _pendingQuery;

  /// 이 탭의 주소 + [query]. 쿼리는 값을 URL 인코딩해 붙인다.
  String _urlWith(Map<String, String>? query) {
    final base = route.url();
    if (query == null || query.isEmpty) return base;
    return '$base?${query.entries.map((e) => '${Uri.encodeQueryComponent(e.key)}=${Uri.encodeQueryComponent(e.value)}').join('&')}';
  }

  WebViewController? _controller;

  /// 첫 로드가 끝났는가. 가림막을 걷는 기준이다.
  bool _loaded = false;
  bool get loaded => _loaded;

  DateTime? _loadedAt;

  /// 로드가 실패했는가. **이걸 안 보면 스켈레톤이 영원히 떠 있는다.**
  bool _failed = false;
  bool get failed => _failed;

  /// 서버가 보낸 첫 화면(웹 스켈레톤 포함)이 그려졌는가. [loaded] 는 데이터까지 기다려서, 웹이
  /// 스켈레톤을 그려 놓고도 네이티브 가림막이 덮는다 — 이것으로 일찍 걷는다.
  bool _painted = false;
  bool get painted => _painted;

  /// 준비된 컨트롤러. 아직 데우지 않았으면 null.
  WebViewController? get controller => _controller;

  /// 로드 상태(로드 완료·실패·재요청)가 바뀔 때 부르는 구독자들.
  final List<VoidCallback> _loadListeners = [];
  void addLoadListener(VoidCallback l) => _loadListeners.add(l);
  void removeLoadListener(VoidCallback l) => _loadListeners.remove(l);
  void _notify() {
    for (final l in List<VoidCallback>.of(_loadListeners)) {
      l();
    }
  }

  /// 웹뷰를 만들고 이 탭의 주소를 로드한다. 두 번째부터는 아무 일도 하지 않는다.
  ///
  /// **컨트롤러는 첫 `await` 전에 만들어진다** — 호출 직후 [controller] 를 바로 쓸 수
  /// 있다(탭 화면이 `initState` 에서 부르고 곧바로 그린다).
  Future<void> warm() async {
    if (_controller != null) return;

    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(AppColors.narDark800);
    _controller = controller;
    _attachDefaultBridge(controller);

    controller.setNavigationDelegate(
      NavigationDelegate(
        // 외부 링크는 바깥 브라우저로 보낸다. `WardingWebView` 와 같은 규칙이다.
        onNavigationRequest: (request) async {
          if (shouldOpenInWebView(
            request.url,
            webHost: ApiConfig.webViewHost,
          )) {
            return NavigationDecision.navigate;
          }
          try {
            await launchUrl(
              Uri.parse(request.url),
              mode: LaunchMode.externalApplication,
            );
          } catch (e) {
            debugPrint('[Warmup] 외부 링크를 열지 못했다: ${request.url} ($e)');
          }
          return NavigationDecision.prevent;
        },
        onProgress: (p) {
          if (p >= 30 && !_painted) {
            _painted = true;
            _notify();
          }
        },
        onPageFinished: (_) {
          _loaded = true;
          _loadedAt = DateTime.now();
          _painted = true;
          _failed = false;
          _notify();
          if (!_active) unawaited(_pushActive());
          // 능력 목록을 알린다 — 이게 없으면 웹이 `isSupported()` 에서 전부 false 를 받는다.
          unawaited(broadcastEnv());
        },
        onWebResourceError: (error) {
          // 메인 문서가 실패했을 때만 막는다(이미지 하나가 404 라고 화면을 덮지 않는다).
          if (error.isForMainFrame != true) return;

          // -999(NSURLErrorCancelled)는 실패가 아니다 — 새 요청이 진행 중인 로드를
          // 대체했거나 `onNavigationRequest` 가 이동을 막았을 때 나온다.
          if (error.errorCode == -999) {
            debugPrint('[Warmup:${tab.name}] 로드가 대체되었다(취소)');
            return;
          }

          debugPrint(
            '[Warmup:${tab.name}] 로드 실패: ${error.errorCode} ${error.description}',
          );
          _failed = true;
          _notify();
        },
      ),
    );

    // 쿠키를 먼저 심는다 — 토큰 없이 로드되면 SSR 이 비로그인 화면을 그린다.
    // 만료(임박) 토큰은 갱신해서 심는다 — 그대로 심으면 서버가 401 을 받아 "로그인 필요" 가 뜬다.
    // 키는 갱신 **뒤에** 잡는다(갱신하면 저장 토큰이 바뀐다).
    await _loadWithAuth(controller);
  }

  Future<void> _loadWithAuth(
    WebViewController controller, {
    Map<String, String>? query,
  }) async {
    // 웹뷰를 만들기 전에 맡겨 둔 쿼리는 첫 로드가 한 번만 쓴다.
    final effective = query ?? _pendingQuery;
    _pendingQuery = null;
    try {
      await WebViewAuth().applyFresh(webHost: ApiConfig.webViewHost);
      _loadedKey = await _authKey();
      await controller.loadRequest(Uri.parse(_urlWith(effective)));
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] 쿠키·로드 시작 실패: $e');
      _loadedKey = null;
      _failed = true;
      _notify();
    }
  }

  /// 이 탭을 [query] 가 붙은 주소로 연다(`/my-player?id=7`). 다른 화면에서 "이 선수를 내 선수 탭으로
  /// 보여 줘" 처럼 **탭 안의 대상**을 정해 건너올 때 쓴다.
  ///
  /// 웹뷰가 아직 없으면(워밍업 전·콜드 스타트) 쿼리만 맡겨 두고, 첫 로드가 그 주소로 연다.
  /// 이미 떠 있으면 쿠키를 다시 확인한 뒤 그 주소를 새로 받는다 — 문서가 살아 있어 웹이 이 요청을
  /// 알 방법이 없으므로 다시 받는 것이 가장 단순하고 확실하다.
  Future<void> openWith(Map<String, String> query) async {
    final override = debugOpenWithOverride;
    if (override != null) return override(this, query);
    final c = _controller;
    if (c == null) {
      _pendingQuery = Map.of(query);
      return;
    }
    _loaded = false;
    _painted = false;
    _failed = false;
    _notify();
    await _loadWithAuth(c, query: query);
  }

  static const String _scrollToTopScript =
      '(function(){window.scrollTo({top:0,behavior:"smooth"});'
      'document.querySelectorAll("*").forEach(function(e){'
      'if(e.scrollTop>0)e.scrollTo({top:0,behavior:"smooth"})})})()';

  Future<void> scrollToTop() async {
    final c = _controller;
    if (c == null) return;
    try {
      await c.runJavaScript(_scrollToTopScript);
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] 맨 위로 스크롤 실패: $e');
    }
  }

  /// 탭에 (다시) 들어왔다. [reload] 면 이미 떠 있는 문서를 다시 받는다 — 문서가 살아
  /// 있어 웹이 재진입을 알 수 없는 화면(마이구독 피드·일정의 라이브 점수)만 켠다.
  Future<void> enter({bool reload = false, Duration? staleAfter}) async {
    final override = debugEnterOverride;
    if (override != null) return override(this, reload: reload);
    final c = _controller;
    if (c == null) return;

    // 로그인·로그아웃·계정 전환·언어 변경 뒤에 이 웹뷰가 **낡은 쿠키로 만들어진 문서**를 들고
    // 있을 수 있다(워밍업은 로그인 전에 끝났을 수 있고, 다른 탭에서 바꾼 언어는 이 문서에
    // 닿지 않는다). 인증·언어 키가 로드 때와 다르면 쿠키를 다시 심고 처음부터 받는다.
    //
    // **저장 토큰이 만료(임박)면 먼저 갱신한다.** 갱신하면 저장 토큰이 바뀌어 아래 키 비교가
    // 다르게 나오고, 낡은 토큰이 박힌 문서를 새 쿠키로 다시 받는다. 갱신하지 않으면 키가 같아
    // 만료 토큰으로 그려진 문서가 그대로 남는다.
    try {
      await AuthService.instance.freshJwt();
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] 토큰 갱신 확인 실패: $e');
    }
    final key = await _authKey();
    if (_loadedKey != null && key != _loadedKey) {
      final previousKey = _loadedKey;
      _loaded = false;
      _painted = false;
      _failed = false;
      _notify();
      try {
        await WebViewAuth().applyFresh(
          webHost: ApiConfig.webViewHost,
          forceCookie: true,
        );
        await c.loadRequest(Uri.parse(route.url()));
        _loadedKey = key;
      } catch (e) {
        debugPrint('[Warmup:${tab.name}] 재로드 시작 실패: $e');
        _loadedKey = previousKey;
        _failed = true;
        _notify();
      }
      return;
    }

    await _refreshLoaded(c, reload: reload, staleAfter: staleAfter);
  }

  Future<void> _refreshLoaded(
    WebViewController c, {
    required bool reload,
    Duration? staleAfter,
  }) async {
    if (!reload || !_loaded) return;
    final at = _loadedAt;
    if (staleAfter != null &&
        at != null &&
        DateTime.now().difference(at) < staleAfter) {
      return;
    }
    if (await _softRefresh(c)) {
      _loadedAt = DateTime.now();
      return;
    }
    _loaded = false;
    await c.reload();
  }

  @visibleForTesting
  Future<void> refreshLoadedForTest({
    required bool reload,
    Duration? staleAfter,
  }) => _refreshLoaded(_controller!, reload: reload, staleAfter: staleAfter);

  @visibleForTesting
  void debugMarkLoaded(DateTime at) {
    _loaded = true;
    _loadedAt = at;
  }

  @visibleForTesting
  bool get debugLoaded => _loaded;

  @visibleForTesting
  DateTime? get debugLoadedAt => _loadedAt;

  Future<bool> _softRefresh(WebViewController c) async {
    try {
      final result = await c.runJavaScriptReturningResult(
        'typeof window.__wardingRefresh==="function"&&(window.__wardingRefresh(),true)',
      );
      return result == true || result.toString() == 'true';
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] 소프트 새로고침 실패: $e');
      return false;
    }
  }

  /// 화면이 붙기 전에도 기기 설정(Stage C `getPref`·`setPref`)에 답하는 기본 핸들러.
  ///
  /// **미리 데워 둔 탭은 화면이 붙기 전에 이미 로드된다.** 웹은 하이드레이션 때 곧바로
  /// `getPref` 를 부르는데(스포방지 토글·마이페이지 안내 배너 등), 받아 줄 채널이 없으면 요청이
  /// 사라져 기본값으로 남는다. 화면 전용 동작(이동·사진 뷰어)은 화면이 붙을 때 이 핸들러를
  /// 대체한다.
  BridgeHandler? _defaultBridge;

  void _attachDefaultBridge(WebViewController controller) {
    _defaultBridge?.detach();
    _defaultBridge = BridgeHandler(
      controller: controller,
      onHeight: (_) {},
      // `ready` 는 웹 수신기가 설치된 뒤에 온다 — 페이지 로드 직후 보낸 env 를 놓쳤을 수 있어 다시 보낸다.
      onReady: (_) => unawaited(broadcastEnv()),
      onBack: () {},
      onNavigate: (route) async {
        debugPrint('[Warmup:${tab.name}] 화면이 없는 탭 문서의 navigate 무시: $route');
      },
      openPhotoViewer: (_, _) async {},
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
      // 웹이 인증 실패를 만나면 부른다 — 화면이 붙기 전에 이미 로드된 탭도 복구돼야 한다.
      refreshAuth: (serverRejected) async {
        final ok = await WebViewAuth().recover(
          webHost: ApiConfig.webViewHost,
          serverRejected: serverRejected,
        );
        return ok ? 'ok' : 'signedOut';
      },
      // 알림 권한 안내 배너(마이 구독)는 하이드레이션 때 곧바로 묻는다.
      getNotificationPermission: permissions.isNotificationPermissionGranted,
      requestNotificationPermission: permissions.requestNotificationPermission,
    )..attach();
  }

  /// 화면이 채널을 떼고 나간 뒤 기본 핸들러를 되살린다(웹이 계속 살아 있다).
  ///
  /// **활성 핸들러가 비어 있을 때만 되살린다.** 같은 탭에 다시 들어오면(탭 셸이 본문을 새로
  /// 마운트) 새 화면이 먼저 `attach` 하고 옛 화면이 나중에 `dispose` 된다 — 무조건 붙이면 옛 화면의
  /// 정리가 새 화면의 핸들러(이동·사진 뷰어)를 기본 핸들러로 덮는다. 옛 화면은 이 호출 전에
  /// 자기 핸들러를 `detach` 하므로, 그때 비어 있다는 것은 이어받은 화면이 없다는 뜻이다.
  void restoreDefaultBridge() {
    final c = _controller;
    if (c == null || BridgeHandler.hasActive(c)) return;
    _attachDefaultBridge(c);
  }

  /// 테스트에서 웹뷰(플랫폼뷰) 없이 가짜 컨트롤러를 끼운다.
  @visibleForTesting
  void debugSetController(WebViewController controller) {
    _controller = controller;
    _attachDefaultBridge(controller);
  }

  /// 테스트가 [enter] 호출(탭·reload 값)을 관찰·대체하는 통로. 실제 [enter] 는 인증 저장소·웹뷰를
  /// 건드려 단위 테스트에서 못 돈다.
  @visibleForTesting
  static Future<void> Function(WebViewWarmup warmup, {required bool reload})?
  debugEnterOverride;

  /// 테스트가 [openWith] 호출(쿼리)을 관찰·대체하는 통로. 실제 [openWith] 는 인증 저장소·웹뷰를
  /// 건드려 단위 테스트에서 못 돈다.
  @visibleForTesting
  static Future<void> Function(WebViewWarmup warmup, Map<String, String> query)?
  debugOpenWithOverride;

  /// 테스트가 [_urlWith] 가 만드는 주소를 확인하는 통로.
  @visibleForTesting
  String debugUrlWith(Map<String, String>? query) => _urlWith(query);

  /// 테스트 사이에 탭별 인스턴스를 비운다.
  @visibleForTesting
  static void debugReset() {
    _byTab.clear();
    debugEnterOverride = null;
    debugOpenWithOverride = null;
  }

  /// 로드 시점의 인증·언어. [enter] 가 이것과 지금 값을 비교한다.
  String? _loadedKey;

  Future<String> _authKey() async =>
      '${await AuthService.instance.jwt ?? ''}|${AppLanguage.instance.current.name}|${WebViewAuth.currentUtcOffsetMinutes}';

  bool _active = true;

  bool get active => _active;

  Future<void> setActive(bool active) {
    _active = active;
    return _pushActive();
  }

  Future<void> _pushActive() async {
    final c = _controller;
    if (c == null) return;
    try {
      await c.runJavaScript(
        'window.__wardingTabActive=$_active;'
        'window.__wardingSetTabActive&&window.__wardingSetTabActive($_active)',
      );
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] 활성 상태 전달 실패: $e');
    }
  }

  /// 환경(능력 목록·로그인 여부)을 웹에 알린다.
  ///
  /// **컨트롤러로 직접 보낸다.** 로드가 끝나는 시점에 탭 화면이 아직 안 붙어 있을 수
  /// 있어서(워밍업은 백그라운드다) 브리지 핸들러를 기다리면 능력 목록을 못 받는다.
  Future<void> broadcastEnv() async {
    final c = _controller;
    if (c == null) return;

    final env = BridgeEnv.current(
      signedIn: await AuthService.instance.jwt != null,
      // 탭 웹뷰는 하단 네비가 항상 위에 떠 있다 — 웹이 바닥 고정 UI 여백을 정확히 정한다.
      hasBottomNav: true,
    );
    final payload = jsonEncode(
      jsonEncode({'type': 'env', 'env': env.toJson()}),
    );
    try {
      await c.runJavaScript(
        'window.__wardingReceive && window.__wardingReceive($payload)',
      );
    } catch (e) {
      debugPrint('[Warmup:${tab.name}] env 전달 실패: $e');
    }
  }

  /// 실패한 로드를 다시 시도한다("다시 시도" 버튼).
  Future<void> retry() async {
    final c = _controller;
    if (c == null) return;

    _failed = false;
    _painted = false;
    _notify();
    if (_loadedKey == null) {
      await _loadWithAuth(c);
      return;
    }
    await c.loadRequest(Uri.parse(route.url()));
  }
}
