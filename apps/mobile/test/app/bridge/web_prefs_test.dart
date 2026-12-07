import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/bridge/web_prefs.dart';

void main() {
  // 이 표가 웹에 열린 **전부**다. 같은 저장소에 JWT 가 있으므로, 키가
  // 늘어나는 변경은 이 테스트가 깨져서 눈에 띄어야 한다.
  test('허용 키는 일곱 개뿐이다', () {
    expect(kWebPrefs.keys.toSet(), {
      'calendarWeekStart',
      'spoilerPrevention',
      'appLanguage',
      'mypageTeamBannerTapped',
      'matchListFilter',
      'guidePopupSeen',
      'cheerAdPopupDismissedToday',
    });
  });

  test('토큰·인증 키는 열려 있지 않다', () {
    for (final k in ['warding_jwt', 'jwt', 'refreshToken', 'accessToken']) {
      expect(kWebPrefs.containsKey(k), isFalse);
    }
  });

  test('값 검증: 모르는 값은 던진다', () async {
    expect(
      () => kWebPrefs['calendarWeekStart']!.write('tuesday'),
      throwsArgumentError,
    );
    expect(
      () => kWebPrefs['spoilerPrevention']!.write('yes'),
      throwsArgumentError,
    );
    expect(() => kWebPrefs['appLanguage']!.write('ja'), throwsArgumentError);
    // 팝업 기록은 '봤다' 한 방향뿐이다 — 되돌리는 값은 받지 않는다.
    expect(
      () => kWebPrefs['guidePopupSeen']!.write('false'),
      throwsArgumentError,
    );
    expect(
      () => kWebPrefs['cheerAdPopupDismissedToday']!.write('false'),
      throwsArgumentError,
    );
  });

  test('일정 필터: 네이티브 저장 모양만 통과한다', () {
    final ok = parseMatchListFilter(
      '{"season":"2026","league":"전체","teams":[],"sortOrder":1,"x":1}',
    );
    expect(ok, {
      'season': '2026',
      'league': '전체',
      'teams': <String>[],
      'sortOrder': 1,
    });
    for (final bad in [
      'oops',
      '[]',
      '{"season":2026,"league":"LCK","teams":[],"sortOrder":1}',
      '{"season":"2026","league":"","teams":[],"sortOrder":1}',
      '{"season":"2026","league":"LCK","teams":[1],"sortOrder":1}',
      '{"season":"2026","league":"LCK","teams":[],"sortOrder":3}',
    ]) {
      expect(() => parseMatchListFilter(bad), throwsArgumentError, reason: bad);
    }
  });
}
