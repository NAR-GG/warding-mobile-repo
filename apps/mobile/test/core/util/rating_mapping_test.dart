import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/ui/nar_badge.dart';
import 'package:warding/core/util/rating_mapping.dart';

import '../../support/l10n_test_setup.dart';

void main() {
  group('sideFromTeamSide', () {
    test('BLUE → blue, RED → red, 그 외 → blue', () {
      expect(sideFromTeamSide('BLUE'), BadgeSide.blue);
      expect(sideFromTeamSide('RED'), BadgeSide.red);
      expect(sideFromTeamSide('unknown'), BadgeSide.blue);
    });
  });

  group('positionFromRole', () {
    // 라벨을 appStrings 로 읽으므로 로케일 호스트가 떠 있어야 한글이 나온다.
    testWidgets('역할 코드를 한글 포지션으로 변환', (WidgetTester tester) async {
      await pumpAppStringsHost(tester);

      expect(positionFromRole('TOP'), '탑');
      expect(positionFromRole('JUNGLE'), '정글');
      expect(positionFromRole('MID'), '미드');
      expect(positionFromRole('BOTTOM'), '원딜');
      expect(positionFromRole('SUPPORT'), '서폿');
    });

    test('알 수 없는 역할은 원본을 반환', () {
      // 원본을 그대로 돌려주는 경로라 로케일과 무관하다.
      expect(positionFromRole('FLEX'), 'FLEX');
    });
  });

  group('resolvePosition', () {
    testWidgets('호출부가 비워 보내면 상세 role 로 채운다 (홈 평점 최신순 진입)', (
      WidgetTester tester,
    ) async {
      await pumpAppStringsHost(tester);

      expect(resolvePosition(fromCaller: '', detailRole: 'MID'), '미드');
      expect(resolvePosition(fromCaller: '   ', detailRole: 'SUPPORT'), '서폿');
    });

    testWidgets('호출부 값이 있으면 그대로 쓴다 (경기 상세 진입)', (WidgetTester tester) async {
      await pumpAppStringsHost(tester);

      expect(resolvePosition(fromCaller: '탑', detailRole: 'MID'), '탑');
    });

    test('둘 다 없으면 빈 문자열 — 라인 아이콘은 placeholder 로 남는다', () {
      expect(resolvePosition(fromCaller: '', detailRole: ''), '');
      expect(resolvePosition(fromCaller: '  ', detailRole: '  '), '');
    });
  });

  group('ratingTimeAgo', () {
    testWidgets('1분 미만은 방금 전', (WidgetTester tester) async {
      await pumpAppStringsHost(tester);

      final now = DateTime(2026, 6, 16, 12, 0, 0);
      expect(ratingTimeAgo(DateTime(2026, 6, 16, 11, 59, 30), now: now), '방금 전');
    });

    testWidgets('분/시간/일 단위', (WidgetTester tester) async {
      await pumpAppStringsHost(tester);

      final now = DateTime(2026, 6, 16, 12, 0, 0);
      expect(ratingTimeAgo(DateTime(2026, 6, 16, 11, 58), now: now), '2분 전');
      expect(ratingTimeAgo(DateTime(2026, 6, 16, 9, 0), now: now), '3시간 전');
      expect(ratingTimeAgo(DateTime(2026, 6, 14, 12, 0), now: now), '2일 전');
    });

    test('7일 이상은 YYYY.MM.DD', () {
      // 날짜 포맷은 문구를 거치지 않아 로케일 준비가 필요 없다.
      final now = DateTime(2026, 6, 16, 12, 0, 0);
      expect(ratingTimeAgo(DateTime(2026, 6, 1, 9, 5), now: now), '2026.06.01');
    });

    test('null 이면 빈 문자열', () {
      expect(ratingTimeAgo(null), '');
    });
  });


  group('ratingTimeAgo 경계', () {
    final now = DateTime(2026, 6, 16, 12, 0, 0);

    testWidgets('정확히 60분은 시간 단위, 59분은 분 단위', (tester) async {
      await pumpAppStringsHost(tester);
      expect(ratingTimeAgo(DateTime(2026, 6, 16, 11, 1), now: now), '59분 전');
      expect(ratingTimeAgo(DateTime(2026, 6, 16, 11, 0), now: now), '1시간 전');
    });

    testWidgets('정확히 24시간은 일 단위, 23시간은 시간 단위', (tester) async {
      await pumpAppStringsHost(tester);
      expect(ratingTimeAgo(DateTime(2026, 6, 15, 13, 0), now: now), '23시간 전');
      expect(ratingTimeAgo(DateTime(2026, 6, 15, 12, 0), now: now), '1일 전');
    });

    testWidgets('6일은 일 단위', (tester) async {
      await pumpAppStringsHost(tester);
      expect(ratingTimeAgo(DateTime(2026, 6, 10, 12, 0), now: now), '6일 전');
    });

    test('정확히 7일부터는 날짜', () {
      expect(ratingTimeAgo(DateTime(2026, 6, 9, 12, 0), now: now), '2026.06.09');
    });
  });
}
