import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/shorts/data/mappers/shorts_mapper.dart';
import 'package:warding/features/shorts/data/models/story_video_dto.dart';

StoryVideoDto _dto(int id, {DateTime? publishedAt}) => StoryVideoDto(
  videoId: id,
  youtubeVideoId: 'yt$id',
  title: 'title$id',
  videoUrl: 'https://youtu.be/yt$id',
  thumbnailUrl: 'https://img/$id.jpg',
  channelName: 'ch$id',
  viewCount: id * 100,
  teamCode: 'T1',
  channelProfileUrl: 'https://img/p$id.jpg',
  publishedAt: publishedAt,
);

void main() {
  group('ShortsMapper.toDomain', () {
    test('DTO 의 모든 필드를 엔티티로 옮긴다', () {
      final at = DateTime.utc(2026, 1, 2, 3);

      final video = ShortsMapper.toDomain(_dto(3, publishedAt: at));

      expect(video.videoId, 3);
      expect(video.youtubeVideoId, 'yt3');
      expect(video.title, 'title3');
      expect(video.videoUrl, 'https://youtu.be/yt3');
      expect(video.thumbnailUrl, 'https://img/3.jpg');
      expect(video.channelName, 'ch3');
      expect(video.viewCount, 300);
      expect(video.teamCode, 'T1');
      expect(video.channelProfileUrl, 'https://img/p3.jpg');
      expect(video.publishedAt, at);
    });

    test('publishedAt 이 없으면 null 로 둔다', () {
      expect(ShortsMapper.toDomain(_dto(1)).publishedAt, isNull);
    });
  });

  group('ShortsMapper.pageToDomain', () {
    test('순서를 지키고 isLast 를 그대로 전달한다', () {
      final page = ShortsMapper.pageToDomain([_dto(2), _dto(1)], isLast: true);

      expect(page.items.map((v) => v.videoId), [2, 1]);
      expect(page.isLast, isTrue);
    });

    test('빈 목록과 isLast false 도 그대로 반영한다', () {
      final page = ShortsMapper.pageToDomain(const [], isLast: false);

      expect(page.items, isEmpty);
      expect(page.isLast, isFalse);
    });
  });
}
