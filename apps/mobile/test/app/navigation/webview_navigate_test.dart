import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/navigation/webview_navigate.dart';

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
}
