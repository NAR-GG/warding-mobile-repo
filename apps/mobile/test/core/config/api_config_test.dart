import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/config/api_config.dart';

void main() {
  // 서버 목록은 static 상태라 테스트 사이에 넘어간다 — 매번 되돌린다.
  tearDown(ApiConfig.resetLeagueCodes);

  group('league=ALL 치환 목록은 서버를 따라간다', () {
    test('서버 목록을 받으면 그걸로 펼친다 — 앱에 없던 새 리그도 포함된다', () {
      ApiConfig.updateLeagueCodes(const ['LCK', 'LPL', 'NEW_LEAGUE_2027']);

      final url = ApiConfig.mobileSchedulesUrl(
        date: '2026-07-27',
        leagues: const ['ALL'],
      );

      // 앱 폴백 목록에 없는 리그도 서버가 주면 그대로 나간다 — 이게 핵심이다.
      expect(url, contains('league=NEW_LEAGUE_2027'));
      expect(url, contains('league=LCK'));
      // 서버가 안 준 리그는 빠진다(폴백과 섞이지 않는다).
      expect(url, isNot(contains('league=CBLOL')));
    });

    test("'ALL' 과 빈 값은 치환 목록에서 걸러낸다", () {
      ApiConfig.updateLeagueCodes(const ['ALL', '', 'LCK']);

      expect(ApiConfig.allRealLeagueCodes, const ['LCK']);
    });

    test('빈 목록은 무시하고 폴백을 유지한다 — 조회 실패로 목록이 비는 걸 막는다', () {
      ApiConfig.updateLeagueCodes(const []);

      expect(ApiConfig.allRealLeagueCodes, ApiConfig.fallbackLeagueCodes);
    });

    test('아직 못 받았으면 폴백을 쓴다', () {
      expect(ApiConfig.allRealLeagueCodes, ApiConfig.fallbackLeagueCodes);
    });
  });

  group('mobileSchedulesUrl', () {
    test('league가 ALL 하나뿐이면 실제 리그 코드 전체를 나열한다', () {
      final url = ApiConfig.mobileSchedulesUrl(
        date: '2026-07-27',
        leagues: const ['ALL'],
      );

      expect(url, isNot(contains('league=ALL')));
      for (final code in [
        'LCK', 'LPL', 'LEC', 'LCS', 'MSI', 'WORLDS',
        'EWC', 'FIRST_STAND', 'KESPA', 'CBLOL', 'LCP', 'ASIAN_GAMES',
        'DEMACIA_CUP',
      ]) {
        expect(url, contains('league=$code'));
      }
    });

    test('실제 리그를 여러 개 골랐으면 그대로 반복 파라미터로 보낸다', () {
      final url = ApiConfig.mobileSchedulesUrl(
        date: '2026-07-27',
        leagues: const ['LCK', 'LPL'],
      );

      expect(url, contains('league=LCK'));
      expect(url, contains('league=LPL'));
      expect(url, isNot(contains('league=ALL')));
    });

    test('리그 하나만 골랐으면 그 리그만 보낸다', () {
      final url = ApiConfig.mobileSchedulesUrl(
        date: '2026-07-27',
        leagues: const ['LCK'],
      );

      expect(url, contains('league=LCK'));
      expect(url, isNot(contains('league=LPL')));
    });
  });

  test('일정 API 3종은 기기 시간대 UTC 오프셋(분)을 보낸다', () {
    final offset = 'utcOffset=${DateTime.now().timeZoneOffset.inMinutes}';
    expect(ApiConfig.mobileSchedulesUrl(date: '2026-10-25'), contains(offset));
    expect(
      ApiConfig.mobileScheduleCalendarUrl(month: '2026-10'),
      contains(offset),
    );
    expect(ApiConfig.matchesUrl(league: 'LCK'), contains(offset));
  });

  group('noticeViewUrl', () {
    test('공지 id 로 조회수 증가 경로를 만든다', () {
      expect(ApiConfig.noticeViewUrl(7), endsWith('/notices/7/view'));
    });
  });

  group('matchesUrl 쿼리 인코딩', () {
    test('평범한 값은 그대로 나간다', () {
      final url = ApiConfig.matchesUrl(league: 'LCK', split: 'Spring', size: 5);
      expect(url, contains('league=LCK&size=5'));
      expect(url, contains('&split=Spring'));
    });

    test('공백·예약 문자가 든 split 은 쿼리를 깨지 않게 인코딩한다', () {
      final url = ApiConfig.matchesUrl(league: 'LCK', split: 'Road to MSI&x=1');
      expect(url, contains('&split=Road+to+MSI%26x%3D1'));
      expect(url, isNot(contains('&x=1')));
    });

    test('league 도 인코딩한다', () {
      expect(
        ApiConfig.matchesUrl(league: 'A&B'),
        contains('league=A%26B&size=20'),
      );
    });
  });

  group('notificationsReadAllUrl', () {
    test('group 이 없으면 쿼리가 없다', () {
      expect(
        ApiConfig.notificationsReadAllUrl(),
        endsWith('/mobile/me/notifications/read'),
      );
    });

    test('코드 값은 그대로 싣는다', () {
      expect(
        ApiConfig.notificationsReadAllUrl(group: 'COMMUNITY'),
        endsWith('/mobile/me/notifications/read?group=COMMUNITY'),
      );
    });

    test('예약 문자가 든 group 은 쿼리를 깨지 않게 인코딩한다', () {
      final url = ApiConfig.notificationsReadAllUrl(group: 'A&b=1 c');

      expect(url, endsWith('?group=A%26b%3D1+c'));
      expect(Uri.parse(url).queryParameters, {'group': 'A&b=1 c'});
    });
  });

  group('일정 달력 URL 의 teamId', () {
    test('팀이 있으면 teamId 를 반복해 싣는다', () {
      final url = ApiConfig.mobileScheduleCalendarUrl(
        month: '2026-10',
        teamIds: [3, 5],
      );

      expect(url, contains('teamId=3'));
      expect(url, contains('teamId=5'));
    });

    test('팀이 없거나 빈 목록이면 teamId 를 싣지 않는다', () {
      expect(
        ApiConfig.mobileScheduleCalendarUrl(month: '2026-10'),
        isNot(contains('teamId')),
      );
      expect(
        ApiConfig.mobileScheduleCalendarUrl(month: '2026-10', teamIds: []),
        isNot(contains('teamId')),
      );
    });
  });

  test('서버 리그 목록은 밖에서 고칠 수 없는 목록으로 돌려준다', () {
    ApiConfig.updateLeagueCodes(const ['LCK', 'LPL']);

    expect(() => ApiConfig.allRealLeagueCodes.add('X'), throwsUnsupportedError);
  });
}
