import 'package:flutter/material.dart';

import 'package:warding/app/bridge/webview_tab_screen.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/features/home/presentation/screens/home_screen.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';
import 'package:warding/core/util/tab_route.dart';

/// 하단 네비 탭 선택을 처리한다. 6개 탭 화면이 공통으로 쓴다.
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

  if (tab == current) return;

  final (Widget screen, String page) = switch (tab) {
    AppNavTab.home => (const HomeScreen(), AnalyticsPage.home),
    // 일정(경기리스트 포함)도 웹뷰다. 네이티브 `ScheduleScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 이 두 줄만 되돌린다. 위젯 딥링크(`home_widget_service.dart`)는
    // 위젯과 달을 맞추는 네이티브 코드라 계속 `ScheduleScreen` 을 연다.
    // 라이브 점수가 바뀌는 화면이라 들어올 때마다 다시 받는다(`reloadOnEnter`).
    AppNavTab.schedule => (
      const WebViewTabScreen(
        route: scheduleRoute,
        tab: AppNavTab.schedule,
        reloadOnEnter: true,
      ),
      AnalyticsPage.schedule,
    ),
    AppNavTab.matchList => (
      const WebViewTabScreen(
        route: scheduleRoute,
        tab: AppNavTab.schedule,
        reloadOnEnter: true,
      ),
      AnalyticsPage.schedule,
    ),
    // 커뮤니티는 웹뷰다. 네이티브 화면(`community_screen.dart`)은 되돌릴
    // 길을 남겨 두려고 지우지 않았다 — 웹 배포가 막히면 여기만 되돌린다.
    AppNavTab.community => (
      const WebViewTabScreen(
        route: communityListRoute,
        tab: AppNavTab.community,
      ),
      AnalyticsPage.community,
    ),
    // 마이구독도 웹뷰다. 네이티브 `SubscriptionScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 여기만 되돌린다. 알림 권한 안내 배너는 웹에 없다.
    AppNavTab.subscription => (
      const WebViewTabScreen(
        route: subscriptionFeedRoute,
        tab: AppNavTab.subscription,
        reloadOnEnter: true,
      ),
      AnalyticsPage.subscription,
    ),
    // 마이페이지도 웹뷰다. 네이티브 `MypageScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 여기만 되돌린다. 언어는 웹이 `appLanguage` 로 바꾸고,
    // `AppLanguage` 가 하단 네비·네이티브 화면 로케일을 같이 바꾼다.
    AppNavTab.mypage => (
      const WebViewTabScreen(route: mypageRoute, tab: AppNavTab.mypage),
      AnalyticsPage.mypage,
    ),
  };

  Navigator.of(context).pushReplacement(tabRoute(screen, name: page));
}

/// 탭 화면 밖(홈의 '커뮤니티 전체' 등)에서 탭 화면으로 건너갈 때 쓴다.
/// 하단 네비 클릭이 아니므로 `bottom_nav_tab_click` 은 찍지 않는다.
void replaceWithTabScreen(BuildContext context, AppNavTab tab) {
  final (Widget screen, String page) = switch (tab) {
    AppNavTab.home => (const HomeScreen(), AnalyticsPage.home),
    // 일정(경기리스트 포함)도 웹뷰다. 네이티브 `ScheduleScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 이 두 줄만 되돌린다. 위젯 딥링크(`home_widget_service.dart`)는
    // 위젯과 달을 맞추는 네이티브 코드라 계속 `ScheduleScreen` 을 연다.
    AppNavTab.schedule => (
      const WebViewTabScreen(
        route: scheduleRoute,
        tab: AppNavTab.schedule,
        reloadOnEnter: true,
      ),
      AnalyticsPage.schedule,
    ),
    AppNavTab.matchList => (
      const WebViewTabScreen(
        route: scheduleRoute,
        tab: AppNavTab.schedule,
        reloadOnEnter: true,
      ),
      AnalyticsPage.schedule,
    ),
    // 커뮤니티는 웹뷰다. 네이티브 화면(`community_screen.dart`)은 되돌릴
    // 길을 남겨 두려고 지우지 않았다 — 웹 배포가 막히면 여기만 되돌린다.
    AppNavTab.community => (
      const WebViewTabScreen(
        route: communityListRoute,
        tab: AppNavTab.community,
      ),
      AnalyticsPage.community,
    ),
    // 마이구독도 웹뷰다. 네이티브 `SubscriptionScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 여기만 되돌린다. 알림 권한 안내 배너는 웹에 없다.
    AppNavTab.subscription => (
      const WebViewTabScreen(
        route: subscriptionFeedRoute,
        tab: AppNavTab.subscription,
        reloadOnEnter: true,
      ),
      AnalyticsPage.subscription,
    ),
    // 마이페이지도 웹뷰다. 네이티브 `MypageScreen` 은 되돌릴 길로 남겨 둔다 —
    // 웹 배포가 막히면 여기만 되돌린다. 언어는 웹이 `appLanguage` 로 바꾸고,
    // `AppLanguage` 가 하단 네비·네이티브 화면 로케일을 같이 바꾼다.
    AppNavTab.mypage => (
      const WebViewTabScreen(route: mypageRoute, tab: AppNavTab.mypage),
      AnalyticsPage.mypage,
    ),
  };
  Navigator.of(context).pushReplacement(tabRoute(screen, name: page));
}

/// 로그인·온보딩을 거쳐 홈으로 들어갈 때처럼 스택을 비우는 이동.
/// 직전 화면이 사라지므로 `prev_page` 를 [prevPage] 로 맞춘다.
void resetToHome(BuildContext context, {String? prevPage}) {
  AnalyticsRouteObserver.instance.overridePrevPage(prevPage);
  Navigator.of(context).pushAndRemoveUntil(
    tabRoute(const HomeScreen(), name: AnalyticsPage.home),
    (route) => false,
  );
}
