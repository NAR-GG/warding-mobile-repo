/// 웹이 읽고 쓸 수 있는 **기기 설정의 화이트리스트**.
///
/// 로컬 설정(캘린더 시작 요일·스포 방지)은 secure storage 에 있고 네이티브
/// 화면이 저장소의 **메모리 캐시**를 읽는다. 웹이 저장소를 직접 건드릴 수도
/// 없고(별도 `localStorage` 는 네이티브가 못 본다), 건드려서도 안 된다 —
/// 같은 저장소에 JWT 가 있다. 그래서 **이 표에 적은 키만** 브리지로 지나가고,
/// 쓰기는 반드시 각 저장소의 `save()` 를 거친다(캐시가 같이 갱신된다).
///
/// 값은 문자열로 주고받는다. 웹이 모양을 알 필요 없도록 검증은 여기서 한다 —
/// 모르는 값이면 던져서 웹이 실패 응답을 받는다.
///
/// **키를 추가하면 웹 쪽 호출부(`usePref`)와 이름을 맞춘다.** 코드 생성이 없다.
library;

import 'package:warding/app/bridge/webview_auth.dart';
import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/config/app_language.dart';
import 'package:warding/core/config/secure_storage.dart';
import 'package:warding/features/calendar_setting/data/calendar_week_start_preference_repository.dart';
import 'package:warding/features/cheer_ad/data/cheer_ad_popup_preference_repository.dart';
import 'package:warding/features/guide/data/guide_popup_preference_repository.dart';
import 'package:warding/features/calendar_setting/domain/calendar_week_start.dart';
import 'package:warding/features/match_list_setting/data/spoiler_preference_repository.dart';
import 'package:warding/features/schedule/data/schedule_widget_writer.dart';

class WebPref {
  const WebPref({required this.read, required this.write});

  final Future<String> Function() read;

  /// 잘못된 값이면 [ArgumentError] 를 던진다.
  final Future<void> Function(String value) write;
}

final Map<String, WebPref> kWebPrefs = {
  // 'monday' | 'sunday'
  'calendarWeekStart': WebPref(
    read: () async =>
        (await CalendarWeekStartPreferenceRepository.instance.load()).name,
    write: (value) async {
      final v = CalendarWeekStart.values.where((e) => e.name == value);
      if (v.isEmpty) throw ArgumentError('calendarWeekStart: $value');
      await CalendarWeekStartPreferenceRepository.instance.save(v.first);
      // 네이티브 화면도 저장 뒤에 위젯을 갱신한다. 빠지면 앱 안은 바뀌는데
      // 홈 화면 위젯만 옛 시작 요일로 남는다. 실패해도 저장은 이미 됐다
      // (`updateWeekStart` 가 내부에서 삼킨다).
      await ScheduleWidgetWriter.updateWeekStart(v.first);
    },
  ),
  // 'true' | 'false'
  'spoilerPrevention': WebPref(
    read: () async => '${await SpoilerPreferenceRepository.instance.load()}',
    write: (value) async {
      if (value != 'true' && value != 'false') {
        throw ArgumentError('spoilerPrevention: $value');
      }
      await SpoilerPreferenceRepository.instance.save(value == 'true');
    },
  ),
  // 'ko' | 'en' — 앱 언어. 원본은 `AppLanguage` 하나다(웹은 쿠키로 읽기만 한다).
  // 저장 뒤 **쿠키까지 심고 나서** 돌아가야 웹의 `router.refresh()` 가 새 언어를 받는다.
  // `setLanguage` 가 notifyListeners 로 `MaterialApp` 로케일(하단 네비 등)도 바꾼다.
  'appLanguage': WebPref(
    read: () async => AppLanguage.instance.current.name,
    write: (value) async {
      final v = AppLang.values.where((e) => e.name == value);
      if (v.isEmpty) throw ArgumentError('appLanguage: $value');
      await AppLanguage.instance.setLanguage(v.first);
      await WebViewAuth().applyLanguage(webHost: ApiConfig.webViewHost);
    },
  ),
  // 'true' | 'false' — 응원팀 자동설정 안내 배너를 **눌러 봤는지**.
  // 값은 `MypageViewModel` 의 저장 키와 같은 자리를 읽고 쓴다(네이티브·웹 공유).
  // 이 키 하나만 연다 — 같은 저장소에 JWT 가 있다.
  'mypageTeamBannerTapped': WebPref(
    read: () async =>
        '${await secureStorage.read(key: 'mypage_team_banner_tapped') == 'true'}',
    write: (value) async {
      if (value != 'true' && value != 'false') {
        throw ArgumentError('mypageTeamBannerTapped: $value');
      }
      await secureStorage.write(key: 'mypage_team_banner_tapped', value: value);
    },
  ),
  // 'true' | 'false' — 홈 사용 가이드 팝업을 **이미 봤는지**(현재 버전 기준). 읽기는
  // `shouldShow` 의 반대고, 쓰기는 `'true'` 만 받아 `markSeen` 을 부른다(되돌리는 길은
  // 없다 — 네이티브도 '봤다' 기록만 남긴다).
  'guidePopupSeen': WebPref(
    read: () async =>
        '${!await GuidePopupPreferenceRepository.instance.shouldShow()}',
    write: (value) async {
      if (value != 'true') throw ArgumentError('guidePopupSeen: $value');
      await GuidePopupPreferenceRepository.instance.markSeen();
    },
  ),
  // 'true' | 'false' — 응원 광고 팝업의 '오늘 하루 보지 않기' 를 오늘 눌렀는지(KST).
  // 읽기는 `shouldShowToday` 의 반대, 쓰기는 `'true'` 만 받아 `markDismissedToday`.
  'cheerAdPopupDismissedToday': WebPref(
    read: () async =>
        '${!await CheerAdPopupPreferenceRepository.instance.shouldShowToday()}',
    write: (value) async {
      if (value != 'true') {
        throw ArgumentError('cheerAdPopupDismissedToday: $value');
      }
      await CheerAdPopupPreferenceRepository.instance.markDismissedToday();
    },
  ),
};
