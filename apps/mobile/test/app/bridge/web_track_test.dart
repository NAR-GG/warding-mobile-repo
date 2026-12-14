import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/bridge_protocol.dart';
import 'package:warding/app/bridge/web_track.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';

class _FakeController implements WebViewController {
  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

void main() {
  late List<(String, Map<String, dynamic>?)> sent;
  late BridgeHandler bridge;

  setUp(() {
    sent = [];
    Analytics.debugSink = (event, props) => sent.add((event, props));
    AnalyticsRouteObserver.instance.overridePrevPage(null);
    bridge = BridgeHandler(
      controller: _FakeController(),
      onHeight: (_) {},
      onReady: (_) {},
      onBack: () {},
      onNavigate: (_) {},
      openPhotoViewer: (_, _) async {},
    );
  });

  tearDown(() {
    Analytics.debugSink = null;
    AnalyticsRouteObserver.instance.overridePrevPage(null);
  });

  Future<void> send(Map<String, Object?> json) async {
    // ignore: invalid_use_of_visible_for_testing_member
    await bridge.handleForTest(jsonEncode({'stage': 'a', 'type': 'track', ...json}));
  }

  test('track 은 능력으로 선언돼 있다', () {
    expect(kBridgeCapabilities, contains('track'));
  });

  test('허용된 클릭 이벤트는 그대로 Analytics 로 간다', () async {
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'post_id': 12, 'position': 3},
    });
    expect(sent, hasLength(1));
    expect(sent.single.$1, 'post_card_click');
    expect(sent.single.$2, {'location_page': 'community', 'post_id': 12, 'position': 3});
  });

  test('구독·평점 이벤트의 불리언·숫자·문자열 값을 통과시킨다', () async {
    await send({
      'event': 'subscribe_button_click',
      'props': {
        'location_page': 'player_detail',
        'target_type': 'player',
        'player_id': 7,
        'is_on': true,
        'alarm_start': true,
        'alarm_end': false,
      },
    });
    await send({
      'event': 'review_submit_button_click',
      'props': {'location_page': 'player_rating', 'player_id': 7, 'rating_score': 4.5, 'set_no': 2},
    });
    expect(sent.map((e) => e.$1), ['subscribe_button_click', 'review_submit_button_click']);
    expect(sent[0].$2!['is_on'], isTrue);
    expect(sent[1].$2!['rating_score'], 4.5);
  });

  test('match_id 는 웹이 보낸 문자열 그대로 통과한다', () async {
    await send({
      'event': 'subscribe_button_click',
      'props': {'location_page': 'subscription_settings', 'match_id': '113990000000000001'},
    });
    expect(sent.single.$2!['match_id'], '113990000000000001');
  });

  test('앱이 모르는 새 이벤트·프로퍼티도 형식이 맞으면 통과한다(앱 출시 없이 웹이 추가)', () async {
    await send({
      'event': 'cheer_comment_submit',
      'props': {'location_page': 'player_cheer_tab', 'player_id': 7, 'new_prop': 'ok'},
    });
    expect(sent.single.$1, 'cheer_comment_submit');
    expect(sent.single.$2, {'location_page': 'player_cheer_tab', 'player_id': 7, 'new_prop': 'ok'});
  });

  test('이벤트 이름이 snake_case 가 아니면 버린다', () async {
    for (final name in ['PostClick', 'post-click', '1click', '', 'mp_reserved', 'a' * 51, r'$open']) {
      await send({'event': name});
    }
    await send({'event': 12});
    await send({'props': {}});
    expect(sent, isEmpty);
  });

  test('프로퍼티 이름 형식이 틀리면 이벤트 전체를 버린다', () async {
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'Email': 'x'},
    });
    expect(sent, isEmpty);
  });

  test('긴 문자열(사용자 글일 수 있다)은 버린다', () async {
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'title': 'x' * (kWebTrackMaxString + 1)},
    });
    expect(sent, isEmpty);
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'title': 'x' * kWebTrackMaxString},
    });
    expect(sent, hasLength(1));
  });

  test('프로퍼티가 너무 많으면 버린다', () async {
    await send({
      'event': 'post_card_click',
      'props': {for (var i = 0; i <= kWebTrackMaxProps; i++) 'p$i': i},
    });
    expect(sent, isEmpty);
  });

  test('스칼라가 아닌 값은 버린다', () async {
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'post_id': [1]},
    });
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'post_id': {'a': 1}},
    });
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'community', 'post_id': null},
    });
    expect(sent, isEmpty);
  });

  test('props 가 객체가 아니면 버린다', () async {
    await send({'event': 'post_card_click', 'props': 'x'});
    expect(sent, isEmpty);
  });

  test('화면 이름도 형식만 본다', () async {
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'Admin Panel'},
    });
    expect(sent, isEmpty);
    await send({
      'event': 'post_card_click',
      'props': {'location_page': 'brand_new_page'},
    });
    expect(sent, hasLength(1));
  });

  test('props 가 없는 허용 이벤트는 빈 값으로 간다', () async {
    await send({'event': 'post_card_click'});
    expect(sent.single.$2, isEmpty);
  });

  group('page_view', () {
    test('지금 화면과 다르면 page_view 를 쏘고 prev_page 를 채운다', () async {
      AnalyticsRouteObserver.instance.overridePrevPage('mypage');
      await send({
        'event': 'page_view',
        'props': {'location_page': 'account_setting'},
      });
      expect(sent, hasLength(1));
      expect(sent.single.$1, 'page_view');
      expect(sent.single.$2, {'location_page': 'account_setting', 'prev_page': 'mypage'});
      expect(AnalyticsRouteObserver.instance.currentPage, 'account_setting');
    });

    test('지금 화면과 같으면 무시한다(네이티브가 이미 쐈다)', () async {
      AnalyticsRouteObserver.instance.overridePrevPage('community');
      await send({
        'event': 'page_view',
        'props': {'location_page': 'community'},
      });
      expect(sent, isEmpty);
    });

    test('같은 화면을 연달아 보내도 한 번만 쏜다', () async {
      AnalyticsRouteObserver.instance.overridePrevPage('mypage');
      for (var i = 0; i < 2; i++) {
        await send({
          'event': 'page_view',
          'props': {'location_page': 'my_review'},
        });
      }
      expect(sent, hasLength(1));
    });

    test('location_page 가 없거나 형식이 틀리면 버린다', () async {
      await send({'event': 'page_view', 'props': {}});
      await send({'event': 'page_view'});
      await send({
        'event': 'page_view',
        'props': {'location_page': 3},
      });
      await send({
        'event': 'page_view',
        'props': {'location_page': 'My Page'},
      });
      expect(sent, isEmpty);
    });

    test('웹이 보낸 prev_page 는 무시하고 네이티브 값을 쓴다', () async {
      AnalyticsRouteObserver.instance.overridePrevPage('home');
      await send({
        'event': 'page_view',
        'props': {'location_page': 'my_review', 'prev_page': 'zzz'},
      });
      expect(sent.single.$2!['prev_page'], 'home');
    });

    test('추가 프로퍼티는 그 page_view 에 한 번만 실린다', () async {
      AnalyticsRouteObserver.instance.overridePrevPage('home');
      await send({
        'event': 'page_view',
        'props': {'location_page': 'match_detail', 'match_id': '1'},
      });
      await send({
        'event': 'page_view',
        'props': {'location_page': 'home'},
      });
      expect(sent[0].$2!['match_id'], '1');
      expect(sent[1].$2!.containsKey('match_id'), isFalse);
    });
  });

  test('네이티브 상수 이름은 모두 형식 규칙을 통과한다(웹이 같은 이름을 보내도 안 막힌다)', () {
    for (final name in [AnalyticsEvent.pageView, AnalyticsProp.commentLength, AnalyticsPage.playerRating]) {
      expect(kWebTrackName.hasMatch(name), isTrue, reason: name);
    }
  });
}
