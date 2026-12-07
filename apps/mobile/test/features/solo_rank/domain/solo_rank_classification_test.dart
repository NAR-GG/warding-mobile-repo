import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/solo_rank/domain/solo_rank_models.dart';
import 'package:warding/features/solo_rank/domain/solo_rank_rules.dart';
import 'package:warding/features/solo_rank/domain/solo_rank_snapshot.dart';

LiveSoloPlayer _live(String name, int sec) =>
    LiveSoloPlayer(name: name, teamCode: 'T1', champion: '아리', elapsedSeconds: sec);

FinishedSoloPlayer _done(String name, int minutesAgo) => FinishedSoloPlayer(
      name: name,
      teamCode: 'T1',
      won: true,
      minutesAgo: minutesAgo,
    );

void main() {
  test('스냅샷이 null 이면 둘 다 비어 있다', () {
    final c = SoloRankClassification.of(null);
    expect(c.liveByName, isEmpty);
    expect(c.finishedByName, isEmpty);
  });

  test('진행 중인 선수는 끝난 경기에서 뺀다', () {
    final c = SoloRankClassification.of(
      SoloRankSnapshot(live: [_live('Faker', 100)], finished: [_done('Faker', 5), _done('Oner', 7)]),
    );
    expect(c.liveByName.keys, ['Faker']);
    expect(c.finishedByName.keys, ['Oner']);
  });

  test('끝난 경기는 선수당 가장 최근(minutesAgo 최소) 1건만 남긴다', () {
    final c = SoloRankClassification.of(
      SoloRankSnapshot(live: const [], finished: [_done('Faker', 30), _done('Faker', 5), _done('Faker', 12)]),
    );
    expect(c.finishedByName['Faker']!.minutesAgo, 5);
  });

  test('minutesAgo 가 같으면 먼저 온 것을 지킨다', () {
    final first = _done('Faker', 5);
    final second = FinishedSoloPlayer(name: 'Faker', teamCode: 'GEN', won: false, minutesAgo: 5);
    final c = SoloRankClassification.of(SoloRankSnapshot(live: const [], finished: [first, second]));
    expect(c.finishedByName['Faker'], same(first));
  });

  test('구독 이름 집합이 있으면 그 선수만 남긴다', () {
    final c = SoloRankClassification.of(
      SoloRankSnapshot(
        live: [_live('Faker', 1), _live('Oner', 2)],
        finished: [_done('Keria', 3), _done('Gumayusi', 4)],
      ),
      subscribed: {'Faker', 'Keria'},
    );
    expect(c.liveByName.keys, ['Faker']);
    expect(c.finishedByName.keys, ['Keria']);
  });

  test('구독 집합이 비어 있으면(null 이 아니면) 아무도 남지 않는다', () {
    final c = SoloRankClassification.of(
      SoloRankSnapshot(live: [_live('Faker', 1)], finished: [_done('Oner', 3)]),
      subscribed: <String>{},
    );
    expect(c.liveByName, isEmpty);
    expect(c.finishedByName, isEmpty);
  });

  test('정렬: 진행 중은 경과가 짧은 순, 끝난 경기는 최근 순', () {
    expect(SoloRankClassification.compareLive(_live('a', 10), _live('b', 20)), isNegative);
    expect(SoloRankClassification.compareLive(_live('a', 20), _live('b', 10)), isPositive);
    expect(SoloRankClassification.compareLive(_live('a', 10), _live('b', 10)), 0);
    expect(SoloRankClassification.compareFinished(_done('a', 1), _done('b', 2)), isNegative);
    expect(SoloRankClassification.compareFinished(_done('a', 2), _done('b', 1)), isPositive);
  });

  test('overseasRegion: KR·미지정은 null, 해외는 숫자를 뗀 대문자', () {
    LiveSoloPlayer p(String? platform) => LiveSoloPlayer(
          name: 'x',
          teamCode: 't',
          champion: 'c',
          elapsedSeconds: 0,
          platform: platform,
        );
    expect(p(null).overseasRegion, isNull);
    expect(p('').overseasRegion, isNull);
    expect(p('KR').overseasRegion, isNull);
    expect(p('kr').overseasRegion, isNull);
    expect(p('NA1').overseasRegion, 'NA');
    expect(p('euw1').overseasRegion, 'EUW');
    expect(p('NA').overseasRegion, 'NA');
  });

  test('응원 수 기본값은 0 이다', () {
    final live = _live('Faker', 10);
    final done = _done('Oner', 5);

    expect(live.cheerTotal, 0);
    expect(live.cheerMine, 0);
    expect(done.cheerTotal, 0);
  });
}
