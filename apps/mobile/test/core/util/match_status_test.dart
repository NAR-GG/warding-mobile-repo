import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/util/match_status.dart';

void main() {
  group('isLiveMatchStatus', () {
    test('라이브를 뜻하는 표기를 모두 잡는다', () {
      for (final s in [
        'live',
        'LIVE',
        'Live',
        'inProgress',
        'INPROGRESS',
        'in_progress',
        'IN_PROGRESS',
        'ongoing',
        'ONGOING',
        '진행 중',
        '진행중',
      ]) {
        expect(isLiveMatchStatus(s), isTrue, reason: s);
      }
    });

    test('끝났거나 예정인 상태는 라이브가 아니다', () {
      for (final s in ['finished', 'completed', 'scheduled', 'upcoming', '종료', '예정', '', 'in progress']) {
        expect(isLiveMatchStatus(s), isFalse, reason: s);
      }
    });
  });

  group('liveSetNumber', () {
    test('끝난 세트 수 다음 번호다', () {
      expect(liveSetNumber(homeScore: 0, awayScore: 0), 1);
      expect(liveSetNumber(homeScore: 1, awayScore: 0), 2);
      expect(liveSetNumber(homeScore: 1, awayScore: 1), 3);
      expect(liveSetNumber(homeScore: 2, awayScore: 1), 4);
    });

    test('VOD 세트 수가 승수 합보다 크면 큰 쪽을 쓴다', () {
      expect(liveSetNumber(homeScore: 0, awayScore: 0, setsPlayed: 2), 3);
      expect(liveSetNumber(homeScore: 1, awayScore: 0, setsPlayed: 3), 4);
    });

    test('VOD 세트 수가 승수 합보다 작으면 승수 합을 쓴다', () {
      expect(liveSetNumber(homeScore: 2, awayScore: 1, setsPlayed: 1), 4);
    });

    test('같으면 그 값 다음 번호다(경계)', () {
      expect(liveSetNumber(homeScore: 1, awayScore: 1, setsPlayed: 2), 3);
    });

    test('1~99 로 제한한다', () {
      expect(liveSetNumber(homeScore: -5, awayScore: 0), 1);
      expect(liveSetNumber(homeScore: 60, awayScore: 60), 99);
      expect(liveSetNumber(homeScore: 98, awayScore: 0), 99);
    });
  });


  test('liveSetNumber 하한 1: 음수 입력이 와도 1 미만이 나오지 않는다', () {
    expect(liveSetNumber(homeScore: -5, awayScore: 0, setsPlayed: -3), 1);
    expect(liveSetNumber(homeScore: -1, awayScore: 0, setsPlayed: -1), 1);
  });
}
