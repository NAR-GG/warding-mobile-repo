import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/calendar_setting/data/calendar_week_start_preference_repository.dart';
import 'package:warding/features/calendar_setting/domain/calendar_week_start.dart';
import 'package:warding/features/cheer_ad/data/cheer_ad_popup_preference_repository.dart';
import 'package:warding/features/guide/data/guide_popup_preference_repository.dart';
import 'package:warding/features/match_list_setting/data/spoiler_preference_repository.dart';

Future<String?> _raw(String key) => const FlutterSecureStorage().read(key: key);

String _todayKst() {
  final kst = DateTime.now().toUtc().add(const Duration(hours: 9));
  final m = kst.month.toString().padLeft(2, '0');
  final d = kst.day.toString().padLeft(2, '0');
  return '${kst.year}-$m-$d';
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('SpoilerPreferenceRepository', () {
    test('저장된 값이 없으면 켜짐(true)이 기본이다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final repo = SpoilerPreferenceRepository();

      expect(repo.cachedValue, isNull);
      expect(await repo.load(), isTrue);
      expect(repo.cachedValue, isTrue);
    });

    test('빈 문자열도 켜짐으로 본다', () async {
      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': ''});

      expect(await SpoilerPreferenceRepository().load(), isTrue);
    });

    test("'false' 는 꺼짐, 'true' 는 켜짐, 그 밖의 값은 꺼짐이다", () async {
      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': 'false'});
      expect(await SpoilerPreferenceRepository().load(), isFalse);

      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': 'true'});
      expect(await SpoilerPreferenceRepository().load(), isTrue);

      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': 'yes'});
      expect(await SpoilerPreferenceRepository().load(), isFalse);
    });

    test('load 는 한 번 읽은 값을 캐시하고 저장소를 다시 읽지 않는다', () async {
      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': 'false'});
      final repo = SpoilerPreferenceRepository();
      await repo.load();

      FlutterSecureStorage.setMockInitialValues({'spoiler_prevention_enabled': 'true'});

      expect(await repo.load(), isFalse);
    });

    test('save 는 캐시와 저장소에 문자열로 기록한다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final repo = SpoilerPreferenceRepository();

      await repo.save(false);

      expect(repo.cachedValue, isFalse);
      expect(await _raw('spoiler_prevention_enabled'), 'false');
      await repo.save(true);
      expect(repo.cachedValue, isTrue);
      expect(await _raw('spoiler_prevention_enabled'), 'true');
    });
  });

  group('CalendarWeekStartPreferenceRepository', () {
    test('저장된 값이 없으면 월요일이 기본이다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final repo = CalendarWeekStartPreferenceRepository();

      expect(repo.cachedValue, isNull);
      expect(await repo.load(), CalendarWeekStart.monday);
    });

    test('저장된 sunday 를 복원한다', () async {
      FlutterSecureStorage.setMockInitialValues({'calendar_week_start': 'sunday'});
      final repo = CalendarWeekStartPreferenceRepository();

      expect(await repo.load(), CalendarWeekStart.sunday);
      expect(repo.cachedValue, CalendarWeekStart.sunday);
    });

    test('알 수 없는 값은 월요일로 복원한다', () async {
      FlutterSecureStorage.setMockInitialValues({'calendar_week_start': 'friday'});

      expect(
        await CalendarWeekStartPreferenceRepository().load(),
        CalendarWeekStart.monday,
      );
    });

    test('load 는 캐시를 재사용한다', () async {
      FlutterSecureStorage.setMockInitialValues({'calendar_week_start': 'sunday'});
      final repo = CalendarWeekStartPreferenceRepository();
      await repo.load();
      FlutterSecureStorage.setMockInitialValues({'calendar_week_start': 'monday'});

      expect(await repo.load(), CalendarWeekStart.sunday);
    });

    test('save 는 캐시와 저장소에 이름으로 기록한다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final repo = CalendarWeekStartPreferenceRepository();

      await repo.save(CalendarWeekStart.sunday);

      expect(repo.cachedValue, CalendarWeekStart.sunday);
      expect(await _raw('calendar_week_start'), 'sunday');
    });
  });

  group('CheerAdPopupPreferenceRepository', () {
    final repo = CheerAdPopupPreferenceRepository.instance;

    test('저장된 적이 없으면 오늘 보여 준다', () async {
      FlutterSecureStorage.setMockInitialValues({});

      expect(await repo.shouldShowToday(), isTrue);
    });

    test('오늘 닫았으면 KST 날짜로 저장하고 오늘은 보여 주지 않는다', () async {
      FlutterSecureStorage.setMockInitialValues({});

      await repo.markDismissedToday();

      expect(await _raw('cheer_ad_popup_dismissed_date'), _todayKst());
      expect(await repo.shouldShowToday(), isFalse);
    });

    test('다른 날짜에 닫았다면 다시 보여 준다', () async {
      FlutterSecureStorage.setMockInitialValues({
        'cheer_ad_popup_dismissed_date': '2000-01-01',
      });

      expect(await repo.shouldShowToday(), isTrue);
    });
  });

  group('GuidePopupPreferenceRepository', () {
    final repo = GuidePopupPreferenceRepository.instance;

    test('현재 버전은 1 이다', () {
      expect(GuidePopupPreferenceRepository.currentVersion, 1);
    });

    test('저장된 값이 없거나 비어 있으면 보여 준다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      expect(await repo.shouldShow(), isTrue);

      FlutterSecureStorage.setMockInitialValues({'seen_guide_popup_version': ''});
      expect(await repo.shouldShow(), isTrue);
    });

    test('숫자가 아닌 값은 보여 준다', () async {
      FlutterSecureStorage.setMockInitialValues({'seen_guide_popup_version': 'abc'});

      expect(await repo.shouldShow(), isTrue);
    });

    test('본 버전이 현재보다 낮으면 보여 주고 같거나 높으면 숨긴다', () async {
      FlutterSecureStorage.setMockInitialValues({'seen_guide_popup_version': '0'});
      expect(await repo.shouldShow(), isTrue);

      FlutterSecureStorage.setMockInitialValues({'seen_guide_popup_version': '1'});
      expect(await repo.shouldShow(), isFalse);

      FlutterSecureStorage.setMockInitialValues({'seen_guide_popup_version': '2'});
      expect(await repo.shouldShow(), isFalse);
    });

    test('markSeen 은 현재 버전을 기록하고 이후 숨긴다', () async {
      FlutterSecureStorage.setMockInitialValues({});

      await repo.markSeen();

      expect(await _raw('seen_guide_popup_version'), '1');
      expect(await repo.shouldShow(), isFalse);
    });
  });
}
