import 'package:flutter/material.dart';

import 'package:warding/core/config/app_globals.dart';
import 'package:warding/app/bridge/webview_screen.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/features/schedule/domain/schedule_match.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';

/// 경기 상세로 들어가는 유일한 창구.
///
/// 상세로 향하는 길이 여럿이다 — 경기 목록·경기 일정·마이구독 알림에서 카드를
/// 누르는 길, 그리고 Live Activity 카드·다이나믹 아일랜드·FCM 푸시 같은 딥링크.
/// 이 길들이 각자 `Navigator.push` 를 하면 같은 경기 상세가 겹겹이 쌓인다.
///
/// **스택 상태를 기준으로 판단한다.** 이미 웹 상세가 떠 있으면 그 위의 화면까지
/// 걷어내고 새로 연다 — 상세 위에 상세가 겹치지 않는다.
class MatchDetailRouter {
  MatchDetailRouter._();

  /// 열려 있는 웹 상세 라우트. 같은 경기든 다른 경기든 하나만 둔다.
  static final Set<Route<dynamic>> _openWeb = {};

  /// 경기 상세를 연다. 이미 웹 상세가 떠 있으면 걷어내고 새로 연다.
  ///
  /// [tabIndex] 0: 챔피언 픽, 1: 라이브 이벤트, 2: 선수 평점.
  /// [setNumber] 가 있으면 해당 세트를 선택한 상태로 연다.
  /// [match] 는 헤더(스코어·팀명)를 첫 프레임부터 그리기 위한 것으로, 목록에서
  /// 이미 들고 있는 경우에만 넘긴다. 없으면 상세가 matchId 로 직접 받아온다.
  ///
  /// [context] 를 주면 그 Navigator 를, 없으면 전역 [navigatorKey] 를 쓴다.
  /// 딥링크는 화면 밖에서 오므로 context 가 없다.
  ///
  /// 반환 Future 는 상세가 닫힐 때 완료된다 — 목록 화면이 복귀 시점을 알 수
  /// 있도록.
  /// [entryPoint] 는 `page_view(match_detail)` 에 실린다. 푸시·위젯처럼 앱
  /// 외부에서 들어온 진입은 `prev_page` 만으로 알 수 없어서(앱이 떠 있는
  /// 상태로 푸시를 누르면 prev_page 가 직전 화면이 된다) 따로 받는다.
  ///
  /// [fromPage] 가 있으면 `match_card_click` 을 함께 찍는다 — 목록에서 카드를
  /// 눌러 들어온 경우다. 딥링크·푸시는 카드 클릭이 아니므로 비워 둔다.
  static Future<void> open({
    required String matchId,
    int tabIndex = 0,
    int? setNumber,
    ScheduleMatch? match,
    BuildContext? context,
    String entryPoint = AnalyticsEntryPoint.inApp,
    String? fromPage,
    int? cardPosition,
  }) {
    if (matchId.isEmpty) return Future<void>.value();

    final nav = context != null
        ? Navigator.maybeOf(context)
        : navigatorKey.currentState;
    if (nav == null) return Future<void>.value();

    // Navigator 를 찾은 뒤에 찍는다 — 못 찾으면 상세가 열리지 않으므로,
    // 그때까지 포함하면 열리지도 않은 클릭이 집계된다.
    if (fromPage != null) {
      Analytics.track(AnalyticsEvent.matchCardClick, {
        AnalyticsProp.locationPage: fromPage,
        AnalyticsProp.matchId: matchId,
        if (cardPosition case final int p) AnalyticsProp.position: p,
      });
    }

    return _openWebDetail(nav, matchId, tabIndex, setNumber, entryPoint);
  }

  /// 웹 상세를 연다. 이미 웹 상세가 떠 있으면 그 위의 화면까지 걷어내고 걷어낸 뒤
  /// 새로 연다 — 푸시·위젯으로 연달아 들어와도 상세가 겹겹이 쌓이지 않는다.
  /// (웹은 State 를 들고 있지 않아 네이티브처럼 탭·세트만 갈아끼우지 못하고 다시 로드한다.)
  static Future<void> _openWebDetail(
    NavigatorState nav,
    String matchId,
    int tabIndex,
    int? setNumber,
    String entryPoint,
  ) {
    final live = <Route<dynamic>>[];
    nav.popUntil((route) {
      if (_openWeb.contains(route)) live.add(route);
      return true;
    });
    if (live.isNotEmpty) {
      nav.popUntil((route) => route == live.first);
      nav.pop();
    }
    _attachPageViewProps(matchId, tabIndex, entryPoint);
    final route = MaterialPageRoute<void>(
      settings: const RouteSettings(name: AnalyticsPage.matchDetail),
      builder: (_) => WebViewScreen(
        route: matchDetailRoute,
        params: {
          'id': matchId,
          'tab': '${tabIndex.clamp(0, 2)}',
          'set': setNumber == null ? 'auto' : '$setNumber',
        },
      ),
    );
    _openWeb.add(route);
    route.completed.whenComplete(() => _openWeb.remove(route));
    return nav.push(route);
  }

  /// observer 가 쏠 `page_view(match_detail)` 에 이 화면만 아는 맥락을 붙인다.
  static void _attachPageViewProps(
    String matchId,
    int tabIndex,
    String entryPoint,
  ) {
    AnalyticsRouteObserver.instance.attachNext({
      AnalyticsProp.matchId: matchId,
      AnalyticsProp.entryPoint: entryPoint,
      AnalyticsProp.locationSection: _sectionOfTab(tabIndex),
    });
  }

  /// 진입 탭 → `location_section`. 카드 클릭은 0(경기 데이터), 푸시는
  /// 1(라이브 이벤트), 홈 위젯은 `?tab` 에 따라 1 또는 2 로 들어온다.
  static String _sectionOfTab(int tabIndex) => switch (tabIndex) {
    1 => AnalyticsSection.liveEvent,
    2 => AnalyticsSection.playerRating,
    _ => AnalyticsSection.matchData,
  };
}
