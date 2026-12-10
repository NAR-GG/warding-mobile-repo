import 'dart:async';

import 'package:flutter/material.dart';

import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/app/navigation/main_tab_shell.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';
import 'package:warding/core/util/tab_route.dart';

/// 하단 네비 탭 선택을 처리한다.
///
/// 화면마다 같은 분기를 복사해 두면 탭이 늘거나 이름이 바뀔 때 한 곳을
/// 빠뜨리기 쉬워서 하나로 모았다. `bottom_nav_tab_click` 계측도 여기서 한다.
///
/// [current] 는 지금 화면의 탭이다. 같은 탭을 다시 누르면 화면 전환은 하지
/// 않지만 **이벤트는 찍는다** — 아무 반응 없는 버튼을 반복해 누르는 것은
/// UX 신호라서, 재탭 여부는 `location_page == tab_name` 으로 판별한다.
void handleNavTabSelected(
  BuildContext context,
  AppNavTab current,
  AppNavTab tab,
) {
  Analytics.track(AnalyticsEvent.bottomNavTabClick, {
    AnalyticsProp.locationPage: current.analyticsValue,
    AnalyticsProp.locationSection: AnalyticsSection.navigationBottom,
    AnalyticsProp.tabName: tab.analyticsValue,
  });

  if (tab == current) {
    unawaited(WebViewWarmup.of(tab).scrollToTop());
    return;
  }
  showTab(Navigator.of(context), tab);
}

/// 탭 화면 밖(홈의 '커뮤니티 전체'·웹의 `tab-xxx` 등)에서 탭으로 건너갈 때 쓴다.
/// 하단 네비 클릭이 아니므로 `bottom_nav_tab_click` 은 찍지 않는다.
///
/// [query] 가 있으면 그 탭의 웹을 그 쿼리가 붙은 주소로 연다(`/my-player?id=7`) — "이 선수를 내 선수
/// 탭에서 보여 줘" 처럼 탭 안의 대상을 정해서 건너올 때 쓴다.
void replaceWithTabScreen(
  BuildContext context,
  AppNavTab tab, {
  Map<String, String>? query,
}) => showTab(Navigator.of(context), tab, query: query);

/// [tab] 을 보여 준다.
///
/// - 셸이 떠 있으면 스택을 셸까지 되돌리고(상세 등 위에 얹힌 화면을 닫는다) 셸에서 탭만 바꾼다 —
///   바가 그대로라 pill 이 이어서 움직인다. 되돌리는 중간 pop 은 `page_view` 를 내지 않고
///   (`runMuted`), 탭을 고르며 한 번만 찍는다(`prev_page` 는 떠나온 화면).
/// - 셸이 없으면(콜드 스타트 딥링크 등) 셸을 만들어 현재 화면을 교체한다.
///
/// [query] 가 있으면 대상 탭의 웹을 그 쿼리가 붙은 주소로 새로 연다. 웹뷰가 아직 없으면 쿼리를
/// 맡겨 두었다가 첫 로드가 쓴다(`WebViewWarmup.openWith`).
void showTab(NavigatorState nav, AppNavTab tab, {Map<String, String>? query}) {
  final target = normalizeTab(tab);
  final shell = TabShellController.instance;
  if (query != null && query.isNotEmpty) {
    unawaited(WebViewWarmup.of(target).openWith(query));
  }

  final shellRoute = shell.route;
  if (shell.isAttached && shellRoute != null) {
    AnalyticsRouteObserver.instance.runMuted(
      () => nav.popUntil((r) => r == shellRoute || r.isFirst),
    );
    shell.select(target, force: true, reenter: query == null || query.isEmpty);
    return;
  }

  nav.pushReplacement(
    tabRoute(
      MainTabShell(initialTab: target),
      name: analyticsPageOfTab(target),
    ),
  );
}

/// 푸시처럼 외부에서 들어와 **스택을 비우고** 탭을 열 때. 셸이 있으면 스택만 셸까지 되돌린다
/// (새 셸을 또 만들면 같은 탭 웹뷰를 두 화면이 쥐게 된다).
void showTabClearingStack(NavigatorState nav, AppNavTab tab) {
  final target = normalizeTab(tab);
  if (TabShellController.instance.isAttached) {
    showTab(nav, target);
    return;
  }
  nav.pushAndRemoveUntil(
    tabRoute(
      MainTabShell(initialTab: target),
      name: analyticsPageOfTab(target),
    ),
    (route) => false,
  );
}

/// 스택을 비우고 홈으로 가는 이동. 직전 화면이 사라지므로 `prev_page` 를 [prevPage] 로 맞춘다.
///
/// 셸이 이미 떠 있으면 **새로 만들지 않고** 스택만 셸까지 되돌려 재사용한다([showTabClearingStack]) —
/// 새 셸을 만들면 같은 탭 웹뷰 컨트롤러를 두 화면이 잠시 쥔다. 현재 호출처는 없다(로그인·온보딩은
/// 자기 라우트로 `buildHomeScreen()` 을 직접 연다).
void resetToHome(BuildContext context, {String? prevPage}) {
  AnalyticsRouteObserver.instance.overridePrevPage(prevPage);
  showTabClearingStack(Navigator.of(context), AppNavTab.home);
}
