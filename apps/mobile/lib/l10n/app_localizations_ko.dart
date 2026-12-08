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
  String get loading => '불러오는 중...';

  @override
  String get refreshDone => '반영 완료!';

  @override
  String get select => '선택';

  @override
  String get noMatches => '경기가 없어요';

  @override
  String setInProgress(int setNumber) {
    return 'SET $setNumber 진행중';
  }

  @override
  String get today => '오늘';

  @override
  String yearMonthDay(int year, int month, int day) {
    return '$year년 $month월 $day일';
  }

  @override
  String get setStartAlarm => '세트 시작 알림';

  @override
  String get setEndAlarm => '세트 종료 알림';

  @override
  String get liveEventAlarm => '라이브 이벤트 알림';

  @override
  String get confirm => '확인';

  @override
  String get matchAlarmSettings => '경기 알림 설정';

  @override
  String get matchAlarmRemoved => '경기 알림이 해제되었어요';

  @override
  String get matchAlarmRemoveFailed => '알림 해제에 실패했어요. 다시 시도해주세요';

  @override
  String get matchAlarmRegistered => '경기 알림이 등록되었어요';

  @override
  String get matchAlarmRegisterFailed => '알림 등록에 실패했어요. 다시 시도해주세요';

  @override
  String get spoilerBlock => '스포방지';

  @override
  String get clickToSeeScore => '클릭시 스코어 확인 가능';

  @override
  String get spoilerPrevention => '스포방지';

  @override
  String get spoilerPreventionOn => '스포방지 ON';

  @override
  String get spoilerPreventionOff => '스포방지 OFF';

  @override
  String get weekdayMon => '월';

  @override
  String get weekdayTue => '화';

  @override
  String get weekdayWed => '수';

  @override
  String get weekdayThu => '목';

  @override
  String get weekdayFri => '금';

  @override
  String get weekdaySat => '토';

  @override
  String get weekdaySun => '일';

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
  String get submit => '등록하기';

  @override
  String get liveEvent => '라이브 이벤트';

  @override
  String setLabel(int order) {
    return '세트 $order';
  }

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
  String get matchLoadFailed => '경기를 불러오지 못했어요';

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
  String get filterApply => '조회하기';

  @override
  String get fallbackPlayer => '선수';

  @override
  String get fallbackChampionInfo => '챔피언 정보 확인 중';

  @override
  String get liveMatchNotification => '라이브 경기 알림';

  @override
  String get watchBroadcastFallback => '중계 보기';

  @override
  String get objectKill => '킬';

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
  String get sortRecent => '최근순';

  @override
  String get sortOldest => '오래된 순';

  @override
  String get sortUpcoming => '오늘 이후';

  @override
  String get scheduleLoadFailed => '경기 일정을 불러오지 못했어요';

  @override
  String get filterLoadFailed => '필터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요';

  @override
  String get notificationLoadFailed => '알림을 불러오지 못했습니다.';

  @override
  String get laneTop => '탑';

  @override
  String get laneJungle => '정글';

  @override
  String get laneMid => '미드';

  @override
  String get laneBot => '원딜';

  @override
  String get laneSupport => '서폿';

  @override
  String weekRound(int week) {
    return '$week주 차';
  }

  @override
  String nthRound(int n) {
    return '$n강';
  }

  @override
  String get stagePlayIn => '플레이-인';

  @override
  String get stagePlayInTournament => '플레이-인 토너먼트 스테이지';

  @override
  String get stageGroup => '그룹';

  @override
  String get stageSwiss => '스위스';

  @override
  String get stageTournament => '토너먼트 스테이지';

  @override
  String get stagePlayoff => '플레이오프';

  @override
  String get stageFinal => '결승';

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
  String get communityTitle => '커뮤니티';

  @override
  String get communityCommentHint => '댓글을 입력하세요';

  @override
  String communityCommentLocked(String team) {
    return '$team 팬만 댓글을 쓸 수 있어요';
  }

  @override
  String get communityCommentSubmit => '등록';

  @override
  String communityCommentCount(int count) {
    return '댓글 $count';
  }

  @override
  String communityReplyCount(int count) {
    return '답글 $count개';
  }

  @override
  String get communityReply => '답글';

  @override
  String get communityLike => '추천';

  @override
  String get communityScrap => '스크랩';

  @override
  String communityViewCount(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    return '조회 $countString';
  }

  @override
  String get communityBoardAll => '전체 게시판';

  @override
  String communityBoardTeam(String team) {
    return '$team 게시판';
  }

  @override
  String get communityWriteTitleHint => '제목을 입력하세요';

  @override
  String get communityWriteBodyHint =>
      '경기 이야기, 응원, 질문 무엇이든 좋아요.\n비방·도배는 신고 대상입니다.';

  @override
  String get communityWriteSubmit => '등록';

  @override
  String get communityDraftSave => '임시';

  @override
  String communityDraftCount(int count) {
    return '저장$count';
  }

  @override
  String get communityDraftSaved => '임시저장했어요.';

  @override
  String get communityDraftEmpty => '저장할 내용이 없어요.';

  @override
  String get communityDraftListTitle => '임시저장한 글';

  @override
  String get communityDraftEmptyList => '임시저장한 글이 없어요.';

  @override
  String get communityDraftUntitled => '제목 없음';

  @override
  String get communityDraftEditingBadge => '수정 중';

  @override
  String get communityDraftLoadConfirmTitle => '작성 중인 내용이 있어요';

  @override
  String get communityDraftLoadConfirmMessage => '불러오면 지금 쓰던 내용은 사라져요. 계속할까요?';

  @override
  String get communityDraftLoadConfirm => '불러오기';

  @override
  String get communityDraftLeaveTitle => '임시저장하시겠어요?';

  @override
  String get communityDraftLeaveMessage => '지금 나가면 작성 중인 내용이 사라져요.';

  @override
  String get communityDraftLeaveDiscard => '나가기';

  @override
  String get communityDraftLeaveSave => '임시저장';

  @override
  String get communityAddLink => '링크';

  @override
  String get communityPollLabel => '투표';

  @override
  String get communityPollQuestionHint => '투표 질문을 입력하세요';

  @override
  String get communityPollOptionHint => '선택지';

  @override
  String get communityPollAddOption => '선택지 추가';

  @override
  String communityPollParticipants(int count) {
    return '$count명 참여';
  }

  @override
  String get communityPollVoteToSee => '투표하면 결과를 볼 수 있어요';

  @override
  String get communityPollAllowMultiple => '복수 선택 허용';

  @override
  String get communityPollAlwaysShowResults => '결과 항상 공개';

  @override
  String communityPollDeadlineHours(int hours) {
    return '$hours시간';
  }

  @override
  String communityPollDeadlineDays(int days) {
    return '$days일';
  }

  @override
  String get communityPollClosed => '마감됨';

  @override
  String get communityPollMultipleBadge => '복수 선택';

  @override
  String communityPollClosesIn(String time) {
    return '$time 후 마감';
  }

  @override
  String get communityLinkDialogTitle => '링크 추가';

  @override
  String get communityLinkHint => 'URL을 붙여넣으세요';

  @override
  String get communityLinkConfirm => '추가';

  @override
  String get communityLinkInvalid => '올바른 링크가 아니에요.';

  @override
  String get communityMoreReport => '신고하기';

  @override
  String get communityMoreBlock => '이 사용자 차단';

  @override
  String get communityReportTitle => '신고 사유';

  @override
  String get communityReportAbuse => '욕설·비방';

  @override
  String get communityReportObscene => '음란물 유포';

  @override
  String get communityReportAd => '상업적 광고 및 판매';

  @override
  String get communityReportFraud => '유출·사칭·사기';

  @override
  String get communityReportSpam => '도배';

  @override
  String get communityReportEtc => '기타';

  @override
  String get communityReportEtcHint => '어떤 점이 문제인지 알려주세요';

  @override
  String get communityReportSubmit => '신고하기';

  @override
  String get communityReportDone => '신고가 접수되었어요.';

  @override
  String get communityBlockDone => '이 사용자의 글이 보이지 않아요.';

  @override
  String get termsOfService => '이용약관';

  @override
  String get privacyPolicy => '개인정보처리방침';

  @override
  String loginConsentNotice(String terms, String privacy) {
    return '로그인 시 $terms 및 $privacy에 동의합니다';
  }

  @override
  String get communityGuestWrite => '로그인하고 응원팀을 정하면 글을 쓸 수 있어요.';

  @override
  String get communityRulesTitle => '커뮤니티 이용규칙';

  @override
  String get communityRulesSeeAll => '커뮤니티 이용규칙 전체 보기';

  @override
  String get communityLoadFailed => '글을 불러오지 못했어요.';

  @override
  String get communityActionFailed => '요청을 처리하지 못했어요.';

  @override
  String get communityWriteFailed => '글을 등록하지 못했어요.';

  @override
  String get communityDeletedAuthor => '탈퇴한 사용자';

  @override
  String get communityCommentDeleted => '삭제된 댓글입니다.';

  @override
  String get communityCommentBlocked => '차단한 사용자의 댓글입니다.';

  @override
  String get communityCommentHidden => '숨김 처리된 댓글입니다.';

  @override
  String get communityBlockedPost => '차단한 사용자의 글입니다.';

  @override
  String get notificationReadAll => '모두 읽음';

  @override
  String get communityNotificationTitle => '커뮤니티 알림';

  @override
  String get notificationEmpty => '알림이 없어요';

  @override
  String get communityNotificationOn => '이 글의 알림을 켰어요';

  @override
  String get communityNotificationOff => '이 글의 알림을 껐어요';

  @override
  String get communityMoreEdit => '수정하기';

  @override
  String get communityEditingComment => '댓글 수정 중';

  @override
  String get communityMoreDelete => '삭제하기';

  @override
  String get communityMoreComments => '댓글 더 보기';

  @override
  String get communityEdited => '수정됨';

  @override
  String get communityWriteSubmitting => '등록 중…';

  @override
  String communityReplyingTo(String nickname) {
    return '$nickname님에게 답글';
  }

  @override
  String get communityAttachPhoto => '사진';

  @override
  String communityPhotoCount(int count) {
    return '$count/5';
  }

  @override
  String get matchAlarmOff => '알림 끄기';

  @override
  String get matchAlarmUpdated => '경기 알림 설정을 바꿨어요';

  @override
  String get matchAlarmUpdateFailed => '알림 설정 변경에 실패했어요. 다시 시도해주세요';
}
