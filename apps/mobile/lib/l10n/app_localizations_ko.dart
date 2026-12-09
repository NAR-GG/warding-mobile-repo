// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Korean (`ko`).
class AppLocalizationsKo extends AppLocalizations {
  AppLocalizationsKo([String locale = 'ko']) : super(locale);

  @override
  String get homeShortsFilterAll => '전체';

  @override
  String get homeShortsFilterTeam => '응원 팀';

  @override
  String get homeCheerAdTitle => '와딩 광고 신청';

  @override
  String get homeCheerAdSubtitle => '전하고 싶은 메시지를 와딩 앱에 올려보세요';

  @override
  String get homeShortsFilterEmpty => '조건에 맞는 쇼츠가 아직 없어요';

  @override
  String get homeShortsTeamUnset => '마이페이지에서 응원팀을 설정하면 내 팀 쇼츠를 볼 수 있어요';

  @override
  String get homeShortsShowAll => '전체 보기';

  @override
  String get shortsFeedWatchOnYoutube => '유튜브에서 보기';

  @override
  String get shortsFeedUnavailable => '재생할 수 없어요';

  @override
  String get shortsFeedOpenYoutube => '유튜브에서 열기';

  @override
  String get shortsFeedRetry => '다시 시도';

  @override
  String get shortsFeedEnd => '다 봤어요';

  @override
  String get shortsFeedEndHint => '홈에서 다른 소식도 둘러보세요';

  @override
  String get shortsFeedClose => '닫기';

  @override
  String get matchList => '경기리스트';

  @override
  String get season => '시즌';

  @override
  String get league => '리그';

  @override
  String get refreshDone => '반영 완료!';

  @override
  String get select => '선택';

  @override
  String get confirm => '확인';

  @override
  String get spoilerPrevention => '스포방지';

  @override
  String get filter => '필터';

  @override
  String get team => '팀';

  @override
  String get sort => '정렬';

  @override
  String get all => '전체';

  @override
  String get cancel => '취소';

  @override
  String get delete => '삭제';

  @override
  String get playerRating => '선수 평점';

  @override
  String get liveEvent => '라이브 이벤트';

  @override
  String get matchDetail => '경기 상세';

  @override
  String get justNow => '방금 전';

  @override
  String minutesAgo(int minutes) {
    return '$minutes분 전';
  }

  @override
  String hoursAgo(int hours) {
    return '$hours시간 전';
  }

  @override
  String daysAgo(int days) {
    return '$days일 전';
  }

  @override
  String get deleteSwipe => '삭제';

  @override
  String get deleteFailed => '삭제하지 못했습니다.';

  @override
  String get subscriptionSettings => '구독 설정';

  @override
  String get player => '선수';

  @override
  String get subscribing => '구독중';

  @override
  String get subscribe => '구독';

  @override
  String get soloRank => '솔로 랭크';

  @override
  String rankStartTitle(String playerName) {
    return '$playerName 선수가 솔랭을 시작했어요';
  }

  @override
  String rankStartBody(String champion, String particle, String queueType) {
    return '$champion$particle $queueType 플레이 중';
  }

  @override
  String rankEndTitle(String playerName) {
    return '$playerName 선수가 솔랭을 끝냈어요';
  }

  @override
  String rankEndBodyResult(String champion, String particle, String result) {
    return '$champion$particle $result';
  }

  @override
  String rankEndBodyNoResult(String champion) {
    return '$champion 경기 종료';
  }

  @override
  String get rankEndWin => '승리';

  @override
  String get rankEndLose => '패배';

  @override
  String rankEndDurationMinutes(int minutes) {
    return '$minutes분';
  }

  @override
  String get withdraw => '회원탈퇴';

  @override
  String get mySubscriptionSetting => '마이 구독 설정';

  @override
  String get matchListSetting => '경기리스트 설정';

  @override
  String get calendarSetting => '캘린더 설정';

  @override
  String get accountSetting => '계정 설정';

  @override
  String get notice => '공지사항';

  @override
  String get adGuide => '광고 안내';

  @override
  String currentVersion(String version) {
    return '(현재 버전 $version)';
  }

  @override
  String get logout => '로그아웃';

  @override
  String get profileEdit => '프로필 수정';

  @override
  String get myCommunityActivity => '내 활동';

  @override
  String get loginFailed => '로그인에 실패했습니다. 잠시 후 다시 시도해주세요.';

  @override
  String get appleLogin => 'Apple 로그인';

  @override
  String get kakaoLogin => '카카오 로그인';

  @override
  String get naverLogin => '네이버 로그인';

  @override
  String get googleLogin => 'Google 로그인';

  @override
  String get guestStart => '비회원으로 시작하기';

  @override
  String get easyLogin => '간편 로그인';

  @override
  String get skipButton => '건너뛰기';

  @override
  String get startWarding => '와딩 시작하기';

  @override
  String get next => '다음';

  @override
  String get preferredLeague => '선호 리그';

  @override
  String get preferredTeam => '선호 팀';

  @override
  String get preferredPlayer => '선호 선수';

  @override
  String get notificationPermission => '알림 권한';

  @override
  String get favoriteLeagueQuestion => '즐겨 시청하는 리그는 무엇인가요?';

  @override
  String get leagueLoadFailed => '리그 목록을 불러오지 못했어요';

  @override
  String get favoriteTeamQuestion => '가장 응원하는 팀을 선택해주세요';

  @override
  String get domesticTeamNote => 'LCK 국내 팀 기준입니다.';

  @override
  String get teamLoadFailed => '팀 목록을 불러오지 못했어요';

  @override
  String get favoritePlayerQuestion => '응원하는 선수를 선택해주세요';

  @override
  String get domesticPlayerNote => 'LCK 국내 팀 기준입니다. (중복 가능)';

  @override
  String get playerLoadFailed => '선수 정보를 불러오지 못했어요';

  @override
  String get noPlayerInfo => '선수 정보가 없어요';

  @override
  String get teamSelect => '팀 선택';

  @override
  String get notificationQuestion => '\'Warding\'에서 보내는 이벤트 및 알림을 받아보시겠습니까?';

  @override
  String get notificationConsentMessage =>
      '수신 동의 시 이벤트, 경기/팀/선수 등 다양한 정보에 대한 알림을 받아보실 수 있습니다.';

  @override
  String get readyComplete => '준비 완료!';

  @override
  String get enjoyMessage => '응원하는 팀과 선수의 경기,\n이제 놓치지 말고 즐겨보세요.';

  @override
  String get deny => '허용 안 함';

  @override
  String get allow => '허용';

  @override
  String get retry => '다시 시도';

  @override
  String get selected => '선택됨';

  @override
  String get navHome => '홈';

  @override
  String get navSchedule => '경기일정';

  @override
  String get navMatchList => '경기리스트';

  @override
  String get navMyPlayer => '내 선수';

  @override
  String get navCommunity => '커뮤니티';

  @override
  String get navSubscription => '마이 구독';

  @override
  String get navMyPage => '마이페이지';

  @override
  String get defaultCancel => '취소';

  @override
  String get defaultConfirm => '확인';

  @override
  String get fallbackPlayer => '선수';

  @override
  String get fallbackChampionInfo => '챔피언 정보 확인 중';

  @override
  String get liveMatchNotification => '라이브 경기 알림';

  @override
  String get watchBroadcastFallback => '중계 보기';

  @override
  String get objectDragon => '드래곤';

  @override
  String objectSubDragon(String sub) {
    return '$sub드래곤';
  }

  @override
  String get objectBaron => '바론';

  @override
  String get objectTower => '타워';

  @override
  String get objectInhibitor => '억제기';

  @override
  String get objectNexus => '넥서스';

  @override
  String get duplicateNickname => '이미 사용 중인 닉네임입니다';

  @override
  String get notificationLoadFailed => '알림을 불러오지 못했습니다.';

  @override
  String get updateAvailableTitle => '업데이트 안내';

  @override
  String get updateAvailableMessage => '새로운 버전이 출시되었습니다.\n최신 버전으로 업데이트해주세요.';

  @override
  String get updateNow => '업데이트';

  @override
  String get guideExit => '가이드 종료하기';

  @override
  String get guide1Section => '마이 구독';

  @override
  String get guide1Headline => '좋아하는 팀 경기, 선수 솔랭 놓치지 않고 챙겨보세요';

  @override
  String get guide1Description => '온보딩에서 선택한 팀, 선수가 자동으로 구독돼요.';

  @override
  String get guide1CalloutPage => '1. 마이구독 페이지에서';

  @override
  String get guide1CalloutSettings => '2. 구독 설정 아이콘 클릭!';

  @override
  String get guide2Description => '응원하는 팀,선수가 더 있다면 마이구독 설정에서 언제든 추가할 수 있어요.';

  @override
  String get guide3Section => '마이 페이지';

  @override
  String get guide3Headline => '경기, 솔랭 알림을 커스텀 해보세요';

  @override
  String get guide3Description => '응원하는 팀,선수에 대한 알림 세부 설정을 커스텀 할 수 있어요.';

  @override
  String get guide5Headline => '와딩 사용자 편의성 맞춤 설정';

  @override
  String get guide5Description =>
      '방해 금지 모드, 캘린더 시작 요일 설정 등을 이용하여 더 편리하게 앱을 사용해 보세요';

  @override
  String get guide6Section => '배경화면 위젯, 라이브 위젯';

  @override
  String get guide6Headline => '다양한 와딩 위젯 제공';

  @override
  String get guide6Description =>
      '캘린더 위젯 ,라이브 위젯, 배경화면 위젯을 활용하여 와딩앱을 100% 활용해보세요.';

  @override
  String get guide6Footnote => '(위 이미지는 연출된 이미지 입니다. 실제 적용 화면은 상이할 수 있습니다.)';

  @override
  String get guide2CalloutAuto => '1. 온보딩에서 선택한 팀 자동 구독';

  @override
  String get guide2CalloutAdd => '2. 원하는 팀 추가 구독 설정 가능!';

  @override
  String get guide3CalloutMypage => '1. 마이페이지에서';

  @override
  String get guide3CalloutDisplay => '2. 화면설정> 마이구독 클릭!';

  @override
  String get communityReply => '답글';

  @override
  String get communityLike => '추천';

  @override
  String communityViewCount(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    return '조회 $countString';
  }

  @override
  String get termsOfService => '이용약관';

  @override
  String get privacyPolicy => '개인정보처리방침';

  @override
  String loginConsentNotice(String terms, String privacy) {
    return '로그인 시 $terms 및 $privacy에 동의합니다';
  }

  @override
  String get communityLoadFailed => '글을 불러오지 못했어요.';

  @override
  String get notificationReadAll => '모두 읽음';

  @override
  String get communityNotificationTitle => '커뮤니티 알림';

  @override
  String get notificationEmpty => '알림이 없어요';
}
