import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/my_review/data/mappers/my_rating_mapper.dart';
import 'package:warding/features/my_review/data/models/my_rating_dto.dart';

MyRatingItemDto _item({int id = 1, MatchInfoDto? match}) => MyRatingItemDto(
  ratingId: id,
  gameId: 'g$id',
  participantId: 10 + id,
  playerId: 20 + id,
  playerName: 'name$id',
  playerImageUrl: 'pimg$id',
  teamSide: 'BLUE',
  role: 'MID',
  championName: 'Ahri',
  rating: 9,
  comment: 'c$id',
  createdAt: DateTime.utc(2026, 1, 1),
  updatedAt: DateTime.utc(2026, 1, 2),
  profileImageUrl: 'prof',
  teamImageUrl: 'team',
  match: match,
);

void main() {
  group('MyRatingMapper.toDomain', () {
    test('페이지 메타를 옮기고 size 는 도메인에 싣지 않는다', () {
      final page = MyRatingMapper.toDomain(
        const MyRatingListDto(
          ratings: [],
          page: 2,
          size: 20,
          totalElements: 55,
          totalPages: 3,
        ),
      );

      expect(page.ratings, isEmpty);
      expect(page.page, 2);
      expect(page.totalElements, 55);
      expect(page.totalPages, 3);
      expect(page.hasMore, isFalse);
    });

    test('항목의 모든 필드를 옮기고 순서를 지킨다', () {
      final page = MyRatingMapper.toDomain(
        MyRatingListDto(
          ratings: [_item(id: 2), _item(id: 1)],
          page: 0,
          size: 2,
          totalElements: 2,
          totalPages: 1,
        ),
      );

      expect(page.ratings.map((r) => r.ratingId), [2, 1]);
      final r = page.ratings.first;
      expect(r.gameId, 'g2');
      expect(r.participantId, 12);
      expect(r.playerId, 22);
      expect(r.playerName, 'name2');
      expect(r.playerImageUrl, 'pimg2');
      expect(r.teamSide, 'BLUE');
      expect(r.role, 'MID');
      expect(r.championName, 'Ahri');
      expect(r.rating, 9);
      expect(r.comment, 'c2');
      expect(r.createdAt, DateTime.utc(2026, 1, 1));
      expect(r.updatedAt, DateTime.utc(2026, 1, 2));
      expect(r.profileImageUrl, 'prof');
      expect(r.teamImageUrl, 'team');
    });

    test('match 가 없으면 null, 있으면 필드를 옮긴다', () {
      final page = MyRatingMapper.toDomain(
        MyRatingListDto(
          ratings: [
            _item(id: 1),
            _item(
              id: 2,
              match: MatchInfoDto(
                matchId: 'm1',
                gameOrder: 3,
                leagueName: 'LCK',
                matchTitle: 'T1 vs GEN',
                blueTeamCode: 'T1',
                redTeamCode: 'GEN',
                matchDate: DateTime.utc(2026, 3, 4),
              ),
            ),
          ],
          page: 0,
          size: 2,
          totalElements: 2,
          totalPages: 1,
        ),
      );

      expect(page.ratings[0].match, isNull);
      final m = page.ratings[1].match!;
      expect(m.matchId, 'm1');
      expect(m.gameOrder, 3);
      expect(m.leagueName, 'LCK');
      expect(m.matchTitle, 'T1 vs GEN');
      expect(m.blueTeamCode, 'T1');
      expect(m.redTeamCode, 'GEN');
      expect(m.matchDate, DateTime.utc(2026, 3, 4));
    });

    test('hasMore 는 다음 페이지가 남았을 때 true 다', () {
      final page = MyRatingMapper.toDomain(
        const MyRatingListDto(
          ratings: [],
          page: 0,
          size: 1,
          totalElements: 5,
          totalPages: 5,
        ),
      );

      expect(page.hasMore, isTrue);
    });
  });
}
