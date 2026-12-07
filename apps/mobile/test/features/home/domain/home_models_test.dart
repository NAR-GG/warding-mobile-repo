import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/home/domain/home_models.dart';

void main() {
  group('HomeShortsVideo', () {
    test('선택 필드의 기본값은 빈 문자열이다', () {
      const video = HomeShortsVideo(title: 't', teamCode: 'T1', views: 10);

      expect(video.url, '');
      expect(video.thumbnailUrl, '');
      expect(video.youtubeVideoId, '');
    });

    test('영상 ID 가 없으면 세로 썸네일은 null 이다', () {
      const video = HomeShortsVideo(title: 't', teamCode: 'T1', views: 1);

      expect(video.verticalThumbnailUrl, isNull);
    });

    test('영상 ID 가 있으면 oardefault 세로 썸네일 주소를 만든다', () {
      const video = HomeShortsVideo(
        title: 't',
        teamCode: 'T1',
        views: 1,
        youtubeVideoId: 'abc123',
      );

      expect(
        video.verticalThumbnailUrl,
        'https://i.ytimg.com/vi/abc123/oardefault.jpg',
      );
    });
  });
}
