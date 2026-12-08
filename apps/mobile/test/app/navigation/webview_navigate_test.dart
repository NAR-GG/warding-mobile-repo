import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/navigation/webview_navigate.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';

void main() {
  test('웹이 열 수 있는 네이티브 화면: 로그인·알림함·가이드·쇼츠', () {
    expect(kNativeRoutes.keys.toSet(), {
      'notification',
      'login',
      'guide',
      'shorts',
    });
  });

  group('parseShortsData', () {
    test('웹이 실어 보낸 목록을 StoryVideo 로 옮긴다', () {
      final v = parseShortsData(
        '[{"id":7,"yt":"abc","title":"t","url":"u","thumb":"th",'
        '"channel":"NS","views":12,"team":"NS","profile":"p"}]',
      );
      expect(v, hasLength(1));
      expect(v.first.videoId, 7);
      expect(v.first.youtubeVideoId, 'abc');
      expect(v.first.channelName, 'NS');
      expect(v.first.viewCount, 12);
    });

    test('모양이 틀린 항목은 건너뛰고, 깨진 JSON 은 빈 목록이다', () {
      expect(parseShortsData('[{"id":"x"},{"id":1,"yt":"a"}]'), hasLength(1));
      expect(parseShortsData('{'), isEmpty);
      expect(parseShortsData('{"a":1}'), isEmpty);
      expect(parseShortsData(null), isEmpty);
      expect(parseShortsData(''), isEmpty);
    });
  });

  group('tabEntryQuery — tab-<탭>?... 중 탭이 받는 값만', () {
    test('내 선수 탭은 양의 정수 id 만 받는다', () {
      expect(tabEntryQuery(AppNavTab.myPlayer, {'id': '7'}), {'id': '7'});
      expect(tabEntryQuery(AppNavTab.myPlayer, {'id': '123456789'}), {
        'id': '123456789',
      });
    });

    test('id 가 없거나 숫자가 아니거나 0·음수·앞자리 0·너무 길면 버린다', () {
      for (final bad in [
        '',
        '0',
        '-1',
        '07',
        '1.5',
        'abc',
        '1e3',
        ' 7',
        '7 ',
        '1234567890',
        '7&x=1',
        '../a',
      ]) {
        expect(
          tabEntryQuery(AppNavTab.myPlayer, {'id': bad}),
          isNull,
          reason: bad,
        );
      }
      expect(tabEntryQuery(AppNavTab.myPlayer, const {}), isNull);
    });

    test('다른 키는 실어 보내지 않는다', () {
      expect(
        tabEntryQuery(AppNavTab.myPlayer, {'id': '7', 'tab': 'wiki', 'x': 'y'}),
        {'id': '7'},
      );
    });

    test('다른 탭은 쿼리를 받지 않는다', () {
      for (final t in AppNavTab.values.where((t) => t != AppNavTab.myPlayer)) {
        expect(tabEntryQuery(t, {'id': '7'}), isNull, reason: t.name);
      }
    });
  });
}
