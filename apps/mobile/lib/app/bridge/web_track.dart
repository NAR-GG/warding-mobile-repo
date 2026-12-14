import 'package:flutter/foundation.dart';

import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';

/// 웹 `track` 은 **이름 목록이 아니라 형식 규칙**으로 거른다(2026-12-13).
///
/// 예전에는 이벤트·프로퍼티·화면 이름을 여기 상수로 나열해 대조했다. 화면 대부분이 웹으로 가면서
/// 웹에 이벤트 하나를 더할 때마다 앱 출시가 필요해졌고, 그래서 **어떤 이벤트가 있는지는 웹
/// (`shared/bridge/analyticsNames.ts`)이 정하고** 앱은 형식만 본다 — 이 규칙은 이벤트가 늘어도 바뀌지 않는다.
///
/// - 이름(이벤트·프로퍼티 키·`location_page` 값): 소문자로 시작하는 `snake_case`, 50자 이하,
///   Mixpanel 예약 접두사(`mp_`) 금지.
/// - 값: 불리언·유한한 숫자·[kWebTrackMaxString] 자 이하 문자열. 긴 글은 사용자가 쓴 내용(개인정보)일 수 있어 버린다.
/// - 프로퍼티는 [kWebTrackMaxProps] 개까지. 하나라도 어긋나면 이벤트 전체를 버린다(`unsupported` 로 되돌리지 않는다).
// ponytail: 네이티브 전용 이벤트(app_open 등)를 웹이 흉내 내는 것은 막지 않는다 — 웹도 우리 코드라 위험은
// 데이터 오염뿐이다. 문제가 되면 네이티브 전용 이름 집합을 여기 두고 거른다.
final RegExp kWebTrackName = RegExp(r'^[a-z][a-z0-9_]{0,49}$');
const int kWebTrackMaxString = 100;
const int kWebTrackMaxProps = 20;

bool _isName(Object? v) => v is String && kWebTrackName.hasMatch(v) && !v.startsWith('mp_');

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
  if (!_isName(event)) {
    debugPrint('[Track] 이벤트 이름 형식이 아니다: $event');
    return null;
  }
  if (props != null && props is! Map) {
    debugPrint('[Track] props 가 객체가 아니다: $event');
    return null;
  }
  final entries = ((props as Map?) ?? const {}).entries;
  if (entries.length > kWebTrackMaxProps) {
    debugPrint('[Track] 프로퍼티가 너무 많다: $event');
    return null;
  }
  final out = <String, dynamic>{};
  for (final entry in entries) {
    final key = entry.key;
    final value = entry.value;
    if (!_isName(key)) {
      debugPrint('[Track] 프로퍼티 이름 형식이 아니다: $key ($event)');
      return null;
    }
    final ok = value is bool ||
        (value is num && value.isFinite) ||
        (value is String && value.length <= kWebTrackMaxString);
    if (!ok) {
      debugPrint('[Track] 허용하지 않는 값: $key ($event)');
      return null;
    }
    out[key] = value;
  }
  final page = out[AnalyticsProp.locationPage];
  if (event == AnalyticsEvent.pageView && page == null) {
    debugPrint('[Track] page_view 에 location_page 가 없다');
    return null;
  }
  if (page != null && !_isName(page)) {
    debugPrint('[Track] 화면 이름 형식이 아니다: $page');
    return null;
  }
  return out;
}
