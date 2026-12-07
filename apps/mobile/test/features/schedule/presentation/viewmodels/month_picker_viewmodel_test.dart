import 'package:flutter_test/flutter_test.dart';
import 'package:fpdart/fpdart.dart';
import 'package:mocktail/mocktail.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/features/schedule/domain/match_calendar_day.dart';
import 'package:warding/features/schedule/domain/repositories/schedule_repository.dart';
import 'package:warding/features/schedule/presentation/viewmodels/month_picker_viewmodel.dart';

class MockScheduleRepository extends Mock implements ScheduleRepository {}

MatchCalendarDay _day(int y, int m, int d) =>
    MatchCalendarDay(date: DateTime(y, m, d), matchCount: 1, matches: const []);

void main() {
  late MockScheduleRepository repo;

  setUp(() {
    repo = MockScheduleRepository();
  });

  void stubCalendar(Map<String, List<MatchCalendarDay>> byMonth) {
    when(
      () => repo.fetchCalendar(
        any(),
        leagues: any(named: 'leagues'),
        teamIds: any(named: 'teamIds'),
      ),
    ).thenAnswer((inv) async {
      final month = inv.positionalArguments.first as DateTime;
      return right(byMonth['${month.year}-${month.month}'] ?? const []);
    });
  }

  test('초기 월을 1일 0시로 정규화하고 라벨을 0 패딩한다', () async {
    stubCalendar({});
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 3, 17, 15, 30),
      repository: repo,
    );
    expect(vm.month, DateTime(2026, 3));
    expect(vm.monthLabel, '2026.03');
    await Future<void>.delayed(Duration.zero);
    vm.dispose();
  });

  test('경기 있는 일(day) 집합을 만든다', () async {
    stubCalendar({
      '2026-12': [_day(2026, 12, 3), _day(2026, 12, 20), _day(2026, 12, 3)],
    });
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      repository: repo,
    );
    await Future<void>.delayed(Duration.zero);
    expect(vm.matchDays, {3, 20});
    vm.dispose();
  });

  test('필터(리그·팀)를 그대로 조회에 넘긴다', () async {
    stubCalendar({});
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      filterLeagues: const ['LCK', 'LEC'],
      filterTeamIds: const [1, 2],
      repository: repo,
    );
    await Future<void>.delayed(Duration.zero);
    verify(
      () => repo.fetchCalendar(
        DateTime(2026, 12),
        leagues: const ['LCK', 'LEC'],
        teamIds: const [1, 2],
      ),
    ).called(1);
    vm.dispose();
  });

  test('shiftMonth 는 연도를 넘기고(12→1, 1→12) 새 달을 조회한다', () async {
    stubCalendar({
      '2027-1': [_day(2027, 1, 5)],
      '2026-12': [_day(2026, 12, 9)],
    });
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      repository: repo,
    );
    await Future<void>.delayed(Duration.zero);
    expect(vm.matchDays, {9});

    vm.shiftMonth(1);
    // 새 달 조회가 끝나기 전에는 점을 비운다.
    expect(vm.month, DateTime(2027, 1));
    expect(vm.monthLabel, '2027.01');
    expect(vm.matchDays, isEmpty);
    await Future<void>.delayed(Duration.zero);
    expect(vm.matchDays, {5});

    vm.shiftMonth(-1);
    expect(vm.month, DateTime(2026, 12));
    await Future<void>.delayed(Duration.zero);
    expect(vm.matchDays, {9});

    vm.shiftMonth(-12);
    expect(vm.month, DateTime(2025, 12));
    await Future<void>.delayed(Duration.zero);
    vm.dispose();
  });

  test('조회가 실패하면 점을 비우고 예외를 삼킨다', () async {
    when(
      () => repo.fetchCalendar(
        any(),
        leagues: any(named: 'leagues'),
        teamIds: any(named: 'teamIds'),
      ),
    ).thenAnswer((_) async => left(const NetworkFailure()));
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      repository: repo,
    );
    await Future<void>.delayed(Duration.zero);
    expect(vm.matchDays, isEmpty);
    vm.dispose();
  });

  test('dispose 뒤에는 통지하지 않는다(늦게 온 응답이 예외를 만들지 않는다)', () async {
    stubCalendar({
      '2026-12': [_day(2026, 12, 1)],
    });
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      repository: repo,
    );
    vm.dispose();
    await Future<void>.delayed(Duration.zero); // 응답이 dispose 뒤에 도착한다
  });

  test('통지는 월 이동·조회 완료마다 간다', () async {
    stubCalendar({});
    final vm = MonthPickerViewModel(
      initialMonth: DateTime(2026, 12),
      repository: repo,
    );
    await Future<void>.delayed(Duration.zero);
    var n = 0;
    vm.addListener(() => n++);
    vm.shiftMonth(1);
    expect(n, 1); // 점을 비우며 한 번
    await Future<void>.delayed(Duration.zero);
    expect(n, 2); // 조회 완료로 한 번
    vm.dispose();
  });
}
