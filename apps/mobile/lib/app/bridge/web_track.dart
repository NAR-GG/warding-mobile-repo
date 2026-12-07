import 'package:flutter/foundation.dart';

import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';

const Set<String> kWebTrackEvents = {
  AnalyticsEvent.pageView,
  AnalyticsEvent.postCardClick,
  AnalyticsEvent.subscribeButtonClick,
  AnalyticsEvent.reviewSubmitButtonClick,
};

const Set<String> kWebTrackProps = {
  AnalyticsProp.locationPage,
  AnalyticsProp.locationSection,
  AnalyticsProp.appVersion,
  AnalyticsProp.prevPage,
  AnalyticsProp.matchId,
  AnalyticsProp.postId,
  AnalyticsProp.playerId,
  AnalyticsProp.teamId,
  AnalyticsProp.league,
  AnalyticsProp.tabName,
  AnalyticsProp.position,
  AnalyticsProp.month,
  AnalyticsProp.sortOrder,
  AnalyticsProp.spoilerPrevention,
  AnalyticsProp.entryPoint,
  AnalyticsProp.matchState,
  AnalyticsProp.loginStatus,
  AnalyticsProp.loginMethod,
  AnalyticsProp.step,
  AnalyticsProp.selectedCount,
  AnalyticsProp.permissionResult,
  AnalyticsProp.isOn,
  AnalyticsProp.targetType,
  AnalyticsProp.alarmStart,
  AnalyticsProp.alarmEnd,
  AnalyticsProp.ratingScore,
  AnalyticsProp.commentLength,
  AnalyticsProp.setNo,
};

const Set<String> kWebTrackPages = {
  AnalyticsPage.splash,
  AnalyticsPage.login,
  AnalyticsPage.onboarding,
  AnalyticsPage.home,
  AnalyticsPage.schedule,
  AnalyticsPage.matchDay,
  AnalyticsPage.matchList,
  AnalyticsPage.matchDetail,
  AnalyticsPage.community,
  AnalyticsPage.postDetail,
  AnalyticsPage.postWrite,
  AnalyticsPage.communitySearch,
  AnalyticsPage.notification,
  AnalyticsPage.mypage,
  AnalyticsPage.myPlayers,
  AnalyticsPage.myPlayer,
  AnalyticsPage.playerDetail,
  AnalyticsPage.notice,
  AnalyticsPage.noticeDetail,
  AnalyticsPage.playerRating,
  AnalyticsPage.subscription,
  AnalyticsPage.subscriptionSettings,
  AnalyticsPage.withdraw,
  AnalyticsPage.accountSetting,
  AnalyticsPage.profileEdit,
  AnalyticsPage.myReview,
  AnalyticsPage.myCommunityActivity,
  AnalyticsPage.mySubscriptionSetting,
  AnalyticsPage.matchListSetting,
  AnalyticsPage.calendarSetting,
  AnalyticsPage.guide,
  AnalyticsPage.shorts,
  AnalyticsPage.cheerAd,
  AnalyticsPage.adGuide,
};

void handleWebTrack(Object? rawEvent, Object? rawProps) {
  final props = _validate(rawEvent, rawProps);
  if (props == null) return;
  final event = rawEvent! as String;

  if (event == AnalyticsEvent.pageView) {
    final page = props.remove(AnalyticsProp.locationPage)! as String;
    props.remove(AnalyticsProp.prevPage);
    AnalyticsRouteObserver.instance.reportWebPage(page, props: props);
    return;
  }
  Analytics.track(event, props);
}

Map<String, dynamic>? _validate(Object? event, Object? props) {
  if (event is! String || !kWebTrackEvents.contains(event)) {
    debugPrint('[Track] 허용되지 않은 이벤트: $event');
    return null;
  }
  if (props != null && props is! Map) {
    debugPrint('[Track] props 가 객체가 아니다: $event');
    return null;
  }
  final out = <String, dynamic>{};
  for (final entry in ((props as Map?) ?? const {}).entries) {
    final key = entry.key;
    final value = entry.value;
    if (key is! String || !kWebTrackProps.contains(key)) {
      debugPrint('[Track] 허용되지 않은 프로퍼티: $key ($event)');
      return null;
    }
    final scalar =
        value is String || value is bool || (value is num && value.isFinite);
    if (!scalar) {
      debugPrint('[Track] 스칼라가 아닌 값: $key ($event)');
      return null;
    }
    out[key] = value;
  }
  final page = out[AnalyticsProp.locationPage];
  if (event == AnalyticsEvent.pageView && page is! String) {
    debugPrint('[Track] page_view 에 location_page 가 없다');
    return null;
  }
  if (page != null && (page is! String || !kWebTrackPages.contains(page))) {
    debugPrint('[Track] 허용되지 않은 화면: $page');
    return null;
  }
  return out;
}
