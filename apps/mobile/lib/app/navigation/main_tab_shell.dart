import 'dart:async';

import 'package:flutter/material.dart';

import 'package:warding/app/bridge/webview_tab_screen.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/app/navigation/tab_reload_policy.dart';
import 'package:warding/app/navigation/tab_navigation.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding_tokens/app_dimens.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/ui/app_bottom_nav_dock.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';

/// 탭 → `page_view` 의 `location_page` 값. 일정·경기리스트는 같은 화면이다.
String analyticsPageOfTab(AppNavTab tab) => switch (tab) {
  AppNavTab.home => AnalyticsPage.home,
  AppNavTab.schedule || AppNavTab.matchList => AnalyticsPage.schedule,
  AppNavTab.myPlayer => AnalyticsPage.myPlayer,
  AppNavTab.community => AnalyticsPage.community,
  AppNavTab.subscription => AnalyticsPage.subscription,
  AppNavTab.mypage => AnalyticsPage.mypage,
};

const List<AppNavTab> _kTabOrder = [
  AppNavTab.home,
  AppNavTab.schedule,
  AppNavTab.myPlayer,
  AppNavTab.community,
  AppNavTab.subscription,
  AppNavTab.mypage,
];

/// 일정·경기리스트는 한 화면(일정)이다.
AppNavTab normalizeTab(AppNavTab tab) =>
    tab == AppNavTab.matchList ? AppNavTab.schedule : tab;

/// 지금 떠 있는 [MainTabShell] 에 접근하는 창구. 앱에 셸은 하나뿐이다.
///
/// 탭 밖 화면(상세 등)이나 푸시·위젯 진입이 "탭을 바꿔 달라" 고 요청할 때, 스택을 셸까지
/// 되돌리고(`popUntil`) 이 컨트롤러로 탭을 고른다. 셸이 없으면(콜드 스타트 딥링크 등)
/// 호출부가 셸을 만든다([showTab]).
class TabShellController {
  TabShellController._();

  static final TabShellController instance = TabShellController._();

  _MainTabShellState? _state;

  bool get isAttached => _state != null;

  /// 지금 보이는 탭. 셸이 없으면 null.
  AppNavTab? get currentTab => _state?._tab;

  /// 셸이 올라 있는 라우트. `popUntil` 의 목표다.
  Route<dynamic>? get route => _state?._route;

  /// [tab] 을 고른다. [force] 면 이미 그 탭이어도 `page_view` 를 찍고 탭 화면을 새로 연다
  /// (탭 밖 화면에서 같은 탭으로 건너올 때 — 예전의 `pushReplacement` 와 같다).
  ///
  /// [reenter] 가 false 면 재진입 갱신(`WebViewWarmup.enter`)을 건너뛴다 — 호출부가 그 탭을 특정
  /// 주소로 새로 열었을 때(`WebViewWarmup.openWith`) 같은 문서를 또 받지 않게 한다.
  void select(AppNavTab tab, {bool force = false, bool reenter = true}) =>
      _state?._select(tab, force: force, reenter: reenter);
}

/// 하단 네비를 **탭 화면 밖의 공통 셸로** 올린 화면.
///
/// 예전에는 탭마다 화면이 통째로 교체되고 각자 자기 바를 그려서 바가 매번 새로 만들어졌다 —
/// 활성 pill 이 이전 위치에서 이어 움직일 방법이 없었다. 이제 바는 이 셸에 **하나만** 있고,
/// 본문만 현재 탭의 웹뷰 탭 본문으로 갈아 끼운다.
///
/// - 방문한 탭만 `Offstage` 로 살려 두고 다시 마운트하지 않는다(`IndexedStack` 으로 다섯 개를 동시에 두지 않는다 —
///   플랫폼뷰 메모리·브리지 중복 위험). 웹뷰는 탭마다 `WebViewWarmup` 이 들고 있어 갈아 끼움이 즉시다.
/// - 네비 축소·웹 시트 열림 시 숨김은 셸이 소유한다. 본문은 [TabShellHooks] 로 알리기만 한다.
/// - 다시 받는 탭은 `tab_reload_policy.dart` 가 정한다(일정·경기·마이구독). 재진입은 `WebViewWarmup.enter` 가 맡는다.
class MainTabShell extends StatefulWidget {
  const MainTabShell({super.key, this.initialTab = AppNavTab.home});

  final AppNavTab initialTab;

  /// 테스트에서 웹뷰(플랫폼뷰) 대신 가짜 본문을 끼운다. 운영 코드는 건드리지 않는다.
  @visibleForTesting
  static Widget Function(AppNavTab tab, TabShellHooks hooks)? debugBodyBuilder;

  @override
  State<MainTabShell> createState() => _MainTabShellState();
}

class _MainTabShellState extends State<MainTabShell> {
  late AppNavTab _tab = normalizeTab(widget.initialTab);

  late final Set<AppNavTab> _mounted = {_tab};

  final Map<AppNavTab, int> _generations = {};

  final Map<AppNavTab, TabShellHooks> _hooksByTab = {};

  final BottomNavShrinkController _navShrink = BottomNavShrinkController();
  final ValueNotifier<bool> _navVisible = ValueNotifier<bool>(true);

  Route<dynamic>? _route;
  Animation<double>? _coverAnimation;
  bool _covered = false;

  @override
  void initState() {
    super.initState();
    for (final tab in _kTabOrder) {
      unawaited(WebViewWarmup.of(tab).setActive(tab == _tab));
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final route = ModalRoute.of(context);
    if (route != null && route != _route) {
      if (_route != null) {
        AnalyticsRouteObserver.instance.unbindTabShell(_route!);
      }
      _route = route;
      _coverAnimation?.removeStatusListener(_onCoverStatus);
      _coverAnimation = route.secondaryAnimation
        ?..addStatusListener(_onCoverStatus);
      AnalyticsRouteObserver.instance.bindTabShell(
        route,
        () => analyticsPageOfTab(_tab),
      );
    }
    TabShellController.instance._state = this;
  }

  void _onCoverStatus(AnimationStatus status) {
    final covered = status != AnimationStatus.dismissed;
    if (covered == _covered) return;
    _covered = covered;
    unawaited(WebViewWarmup.of(_tab).setActive(!covered));
  }

  @override
  void dispose() {
    _coverAnimation?.removeStatusListener(_onCoverStatus);
    final route = _route;
    if (route != null) AnalyticsRouteObserver.instance.unbindTabShell(route);
    if (TabShellController.instance._state == this) {
      TabShellController.instance._state = null;
    }
    _navShrink.dispose();
    _navVisible.dispose();
    super.dispose();
  }

  void _select(AppNavTab tab, {bool force = false, bool reenter = true}) {
    if (!mounted) return;
    final next = normalizeTab(tab);
    if (next == _tab && !force) return;
    final returning = next != _tab && _mounted.contains(next);
    final previous = _tab;
    setState(() {
      if (next == _tab) _generations[next] = (_generations[next] ?? 0) + 1;
      _tab = next;
      _mounted.add(next);
    });
    // 이전 탭의 네비 상태(축소·시트로 숨김)를 끌고 가지 않는다.
    _navShrink.reset();
    _navVisible.value = true;
    // 라우트가 바뀌지 않으니 `AnalyticsRouteObserver` 가 못 잡는다 — 같은 값으로 직접 찍는다.
    AnalyticsRouteObserver.instance.trackPage(analyticsPageOfTab(next));
    if (next != previous) {
      unawaited(WebViewWarmup.of(previous).setActive(false));
      unawaited(WebViewWarmup.of(next).setActive(!_covered));
    }
    if (returning && reenter) {
      unawaited(
        WebViewWarmup.of(next).enter(
          reload: reloadOnEnter(next),
          staleAfter: reloadStaleAfter(next),
        ),
      );
    }
  }

  TabShellHooks _hooksFor(AppNavTab tab) => _hooksByTab.putIfAbsent(
    tab,
    () => TabShellHooks(
      onScrollY: (y) {
        if (_tab == tab) _navShrink.handleScrollY(y);
      },
      onNavVisible: (visible) {
        if (_tab == tab) _navVisible.value = visible;
      },
    ),
  );

  Widget _body(AppNavTab tab) =>
      MainTabShell.debugBodyBuilder?.call(tab, _hooksFor(tab)) ?? _webBody(tab);

  Widget _webBody(AppNavTab tab) => switch (tab) {
    AppNavTab.home => WebViewTabScreen(
      route: homeRoute,
      tab: AppNavTab.home,
      reloadOnEnter: reloadOnEnter(tab),
      reloadStaleAfter: reloadStaleAfter(tab),
      shell: _hooksFor(tab),
    ),
    // 라이브 점수가 바뀌는 화면이라 들어올 때마다 다시 받는다.
    AppNavTab.schedule || AppNavTab.matchList => WebViewTabScreen(
      route: scheduleRoute,
      tab: AppNavTab.schedule,
      reloadOnEnter: reloadOnEnter(tab),
      reloadStaleAfter: reloadStaleAfter(tab),
      shell: _hooksFor(tab),
    ),
    // 구독한 선수의 선수 페이지(실시간 응원·솔랭 상태)라 들어올 때마다 다시 받는다.
    AppNavTab.myPlayer => WebViewTabScreen(
      route: myPlayerRoute,
      tab: AppNavTab.myPlayer,
      reloadOnEnter: reloadOnEnter(tab),
      reloadStaleAfter: reloadStaleAfter(tab),
      shell: _hooksFor(tab),
    ),
    AppNavTab.community => WebViewTabScreen(
      route: communityListRoute,
      tab: AppNavTab.community,
      shell: _hooksFor(tab),
    ),
    AppNavTab.subscription => WebViewTabScreen(
      route: subscriptionFeedRoute,
      tab: AppNavTab.subscription,
      reloadOnEnter: reloadOnEnter(tab),
      reloadStaleAfter: reloadStaleAfter(tab),
      shell: _hooksFor(tab),
    ),
    AppNavTab.mypage => WebViewTabScreen(
      route: mypageRoute,
      tab: AppNavTab.mypage,
      shell: _hooksFor(tab),
    ),
  };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.narDark800,
      body: Stack(
        children: [
          for (final tab in _kTabOrder)
            if (_mounted.contains(tab))
              Offstage(
                key: ValueKey(tab),
                offstage: tab != _tab,
                child: TickerMode(
                  enabled: tab == _tab,
                  child: KeyedSubtree(
                    key: ValueKey((tab, _generations[tab] ?? 0)),
                    child: _body(tab),
                  ),
                ),
              ),
          // 네이티브 커뮤니티 화면과 같은 위치(`community_screen.dart`).
          Positioned(
            left: 0,
            right: 0,
            bottom: AppDimens.componentBottomNavBottomGap,
            child: AppBottomNavDock(
              currentTab: _tab,
              shrink: _navShrink,
              visible: _navVisible,
              onTabSelected: (next) =>
                  handleNavTabSelected(context, _tab, next),
            ),
          ),
        ],
      ),
    );
  }
}
