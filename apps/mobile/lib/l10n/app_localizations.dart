import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_ko.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('ko'),
  ];

  /// No description provided for @homeShortsFilterAll.
  ///
  /// In ko, this message translates to:
  /// **'전체'**
  String get homeShortsFilterAll;

  /// No description provided for @homeShortsFilterTeam.
  ///
  /// In ko, this message translates to:
  /// **'응원 팀'**
  String get homeShortsFilterTeam;

  /// No description provided for @homeCheerAdTitle.
  ///
  /// In ko, this message translates to:
  /// **'와딩 광고 신청'**
  String get homeCheerAdTitle;

  /// No description provided for @homeCheerAdSubtitle.
  ///
  /// In ko, this message translates to:
  /// **'전하고 싶은 메시지를 와딩 앱에 올려보세요'**
  String get homeCheerAdSubtitle;

  /// No description provided for @homeShortsFilterEmpty.
  ///
  /// In ko, this message translates to:
  /// **'조건에 맞는 쇼츠가 아직 없어요'**
  String get homeShortsFilterEmpty;

  /// No description provided for @homeShortsTeamUnset.
  ///
  /// In ko, this message translates to:
  /// **'마이페이지에서 응원팀을 설정하면 내 팀 쇼츠를 볼 수 있어요'**
  String get homeShortsTeamUnset;

  /// No description provided for @homeShortsShowAll.
  ///
  /// In ko, this message translates to:
  /// **'전체 보기'**
  String get homeShortsShowAll;

  /// No description provided for @shortsFeedWatchOnYoutube.
  ///
  /// In ko, this message translates to:
  /// **'유튜브에서 보기'**
  String get shortsFeedWatchOnYoutube;

  /// No description provided for @shortsFeedUnavailable.
  ///
  /// In ko, this message translates to:
  /// **'재생할 수 없어요'**
  String get shortsFeedUnavailable;

  /// No description provided for @shortsFeedOpenYoutube.
  ///
  /// In ko, this message translates to:
  /// **'유튜브에서 열기'**
  String get shortsFeedOpenYoutube;

  /// No description provided for @shortsFeedRetry.
  ///
  /// In ko, this message translates to:
  /// **'다시 시도'**
  String get shortsFeedRetry;

  /// No description provided for @shortsFeedEnd.
  ///
  /// In ko, this message translates to:
  /// **'다 봤어요'**
  String get shortsFeedEnd;

  /// No description provided for @shortsFeedEndHint.
  ///
  /// In ko, this message translates to:
  /// **'홈에서 다른 소식도 둘러보세요'**
  String get shortsFeedEndHint;

  /// No description provided for @shortsFeedClose.
  ///
  /// In ko, this message translates to:
  /// **'닫기'**
  String get shortsFeedClose;

  /// No description provided for @matchList.
  ///
  /// In ko, this message translates to:
  /// **'경기리스트'**
  String get matchList;

  /// No description provided for @season.
  ///
  /// In ko, this message translates to:
  /// **'시즌'**
  String get season;

  /// No description provided for @league.
  ///
  /// In ko, this message translates to:
  /// **'리그'**
  String get league;

  /// No description provided for @loading.
  ///
  /// In ko, this message translates to:
  /// **'불러오는 중...'**
  String get loading;

  /// No description provided for @refreshDone.
  ///
  /// In ko, this message translates to:
  /// **'반영 완료!'**
  String get refreshDone;

  /// No description provided for @select.
  ///
  /// In ko, this message translates to:
  /// **'선택'**
  String get select;

  /// No description provided for @noMatches.
  ///
  /// In ko, this message translates to:
  /// **'경기가 없어요'**
  String get noMatches;

  /// No description provided for @setInProgress.
  ///
  /// In ko, this message translates to:
  /// **'SET {setNumber} 진행중'**
  String setInProgress(int setNumber);

  /// No description provided for @today.
  ///
  /// In ko, this message translates to:
  /// **'오늘'**
  String get today;

  /// No description provided for @yearMonthDay.
  ///
  /// In ko, this message translates to:
  /// **'{year}년 {month}월 {day}일'**
  String yearMonthDay(int year, int month, int day);

  /// No description provided for @setStartAlarm.
  ///
  /// In ko, this message translates to:
  /// **'세트 시작 알림'**
  String get setStartAlarm;

  /// No description provided for @setEndAlarm.
  ///
  /// In ko, this message translates to:
  /// **'세트 종료 알림'**
  String get setEndAlarm;

  /// No description provided for @liveEventAlarm.
  ///
  /// In ko, this message translates to:
  /// **'라이브 이벤트 알림'**
  String get liveEventAlarm;

  /// No description provided for @confirm.
  ///
  /// In ko, this message translates to:
  /// **'확인'**
  String get confirm;

  /// No description provided for @matchAlarmSettings.
  ///
  /// In ko, this message translates to:
  /// **'경기 알림 설정'**
  String get matchAlarmSettings;

  /// No description provided for @matchAlarmRemoved.
  ///
  /// In ko, this message translates to:
  /// **'경기 알림이 해제되었어요'**
  String get matchAlarmRemoved;

  /// No description provided for @matchAlarmRemoveFailed.
  ///
  /// In ko, this message translates to:
  /// **'알림 해제에 실패했어요. 다시 시도해주세요'**
  String get matchAlarmRemoveFailed;

  /// No description provided for @matchAlarmRegistered.
  ///
  /// In ko, this message translates to:
  /// **'경기 알림이 등록되었어요'**
  String get matchAlarmRegistered;

  /// No description provided for @matchAlarmRegisterFailed.
  ///
  /// In ko, this message translates to:
  /// **'알림 등록에 실패했어요. 다시 시도해주세요'**
  String get matchAlarmRegisterFailed;

  /// No description provided for @spoilerBlock.
  ///
  /// In ko, this message translates to:
  /// **'스포방지'**
  String get spoilerBlock;

  /// No description provided for @clickToSeeScore.
  ///
  /// In ko, this message translates to:
  /// **'클릭시 스코어 확인 가능'**
  String get clickToSeeScore;

  /// No description provided for @spoilerPrevention.
  ///
  /// In ko, this message translates to:
  /// **'스포방지'**
  String get spoilerPrevention;

  /// No description provided for @spoilerPreventionOn.
  ///
  /// In ko, this message translates to:
  /// **'스포방지 ON'**
  String get spoilerPreventionOn;

  /// No description provided for @spoilerPreventionOff.
  ///
  /// In ko, this message translates to:
  /// **'스포방지 OFF'**
  String get spoilerPreventionOff;

  /// No description provided for @weekdayMon.
  ///
  /// In ko, this message translates to:
  /// **'월'**
  String get weekdayMon;

  /// No description provided for @weekdayTue.
  ///
  /// In ko, this message translates to:
  /// **'화'**
  String get weekdayTue;

  /// No description provided for @weekdayWed.
  ///
  /// In ko, this message translates to:
  /// **'수'**
  String get weekdayWed;

  /// No description provided for @weekdayThu.
  ///
  /// In ko, this message translates to:
  /// **'목'**
  String get weekdayThu;

  /// No description provided for @weekdayFri.
  ///
  /// In ko, this message translates to:
  /// **'금'**
  String get weekdayFri;

  /// No description provided for @weekdaySat.
  ///
  /// In ko, this message translates to:
  /// **'토'**
  String get weekdaySat;

  /// No description provided for @weekdaySun.
  ///
  /// In ko, this message translates to:
  /// **'일'**
  String get weekdaySun;

  /// No description provided for @filter.
  ///
  /// In ko, this message translates to:
  /// **'필터'**
  String get filter;

  /// No description provided for @team.
  ///
  /// In ko, this message translates to:
  /// **'팀'**
  String get team;

  /// No description provided for @sort.
  ///
  /// In ko, this message translates to:
  /// **'정렬'**
  String get sort;

  /// No description provided for @all.
  ///
  /// In ko, this message translates to:
  /// **'전체'**
  String get all;

  /// No description provided for @cancel.
  ///
  /// In ko, this message translates to:
  /// **'취소'**
  String get cancel;

  /// No description provided for @delete.
  ///
  /// In ko, this message translates to:
  /// **'삭제'**
  String get delete;

  /// No description provided for @playerRating.
  ///
  /// In ko, this message translates to:
  /// **'선수 평점'**
  String get playerRating;

  /// No description provided for @submit.
  ///
  /// In ko, this message translates to:
  /// **'등록하기'**
  String get submit;

  /// No description provided for @liveEvent.
  ///
  /// In ko, this message translates to:
  /// **'라이브 이벤트'**
  String get liveEvent;

  /// No description provided for @setLabel.
  ///
  /// In ko, this message translates to:
  /// **'세트 {order}'**
  String setLabel(int order);

  /// No description provided for @matchDetail.
  ///
  /// In ko, this message translates to:
  /// **'경기 상세'**
  String get matchDetail;

  /// No description provided for @justNow.
  ///
  /// In ko, this message translates to:
  /// **'방금 전'**
  String get justNow;

  /// No description provided for @minutesAgo.
  ///
  /// In ko, this message translates to:
  /// **'{minutes}분 전'**
  String minutesAgo(int minutes);

  /// No description provided for @hoursAgo.
  ///
  /// In ko, this message translates to:
  /// **'{hours}시간 전'**
  String hoursAgo(int hours);

  /// No description provided for @daysAgo.
  ///
  /// In ko, this message translates to:
  /// **'{days}일 전'**
  String daysAgo(int days);

  /// No description provided for @deleteSwipe.
  ///
  /// In ko, this message translates to:
  /// **'삭제'**
  String get deleteSwipe;

  /// No description provided for @deleteFailed.
  ///
  /// In ko, this message translates to:
  /// **'삭제하지 못했습니다.'**
  String get deleteFailed;

  /// No description provided for @subscriptionSettings.
  ///
  /// In ko, this message translates to:
  /// **'구독 설정'**
  String get subscriptionSettings;

  /// No description provided for @player.
  ///
  /// In ko, this message translates to:
  /// **'선수'**
  String get player;

  /// No description provided for @subscribing.
  ///
  /// In ko, this message translates to:
  /// **'구독중'**
  String get subscribing;

  /// No description provided for @subscribe.
  ///
  /// In ko, this message translates to:
  /// **'구독'**
  String get subscribe;

  /// No description provided for @soloRank.
  ///
  /// In ko, this message translates to:
  /// **'솔로 랭크'**
  String get soloRank;

  /// No description provided for @rankStartTitle.
  ///
  /// In ko, this message translates to:
  /// **'{playerName} 선수가 솔랭을 시작했어요'**
  String rankStartTitle(String playerName);

  /// No description provided for @rankStartBody.
  ///
  /// In ko, this message translates to:
  /// **'{champion}{particle} {queueType} 플레이 중'**
  String rankStartBody(String champion, String particle, String queueType);

  /// No description provided for @rankEndTitle.
  ///
  /// In ko, this message translates to:
  /// **'{playerName} 선수가 솔랭을 끝냈어요'**
  String rankEndTitle(String playerName);

  /// 승패를 아는 종료 알림. result 는 승리/패배. KDA 는 위젯에서 ' · 18/1/11' 로 덧붙인다
  ///
  /// In ko, this message translates to:
  /// **'{champion}{particle} {result}'**
  String rankEndBodyResult(String champion, String particle, String result);

  /// match-v5 결과를 못 읽어 승패를 모르는 종료 알림
  ///
  /// In ko, this message translates to:
  /// **'{champion} 경기 종료'**
  String rankEndBodyNoResult(String champion);

  /// No description provided for @rankEndWin.
  ///
  /// In ko, this message translates to:
  /// **'승리'**
  String get rankEndWin;

  /// No description provided for @rankEndLose.
  ///
  /// In ko, this message translates to:
  /// **'패배'**
  String get rankEndLose;

  /// 경기 길이. 본문 끝에 ' · 28분' 으로 덧붙는다. 초는 솔랭 결과에서 쓸모가 없어 분만 쓴다
  ///
  /// In ko, this message translates to:
  /// **'{minutes}분'**
  String rankEndDurationMinutes(int minutes);

  /// No description provided for @withdraw.
  ///
  /// In ko, this message translates to:
  /// **'회원탈퇴'**
  String get withdraw;

  /// No description provided for @mySubscriptionSetting.
  ///
  /// In ko, this message translates to:
  /// **'마이 구독 설정'**
  String get mySubscriptionSetting;

  /// No description provided for @matchListSetting.
  ///
  /// In ko, this message translates to:
  /// **'경기리스트 설정'**
  String get matchListSetting;

  /// No description provided for @calendarSetting.
  ///
  /// In ko, this message translates to:
  /// **'캘린더 설정'**
  String get calendarSetting;

  /// No description provided for @accountSetting.
  ///
  /// In ko, this message translates to:
  /// **'계정 설정'**
  String get accountSetting;

  /// No description provided for @notice.
  ///
  /// In ko, this message translates to:
  /// **'공지사항'**
  String get notice;

  /// No description provided for @adGuide.
  ///
  /// In ko, this message translates to:
  /// **'광고 안내'**
  String get adGuide;

  /// No description provided for @currentVersion.
  ///
  /// In ko, this message translates to:
  /// **'(현재 버전 {version})'**
  String currentVersion(String version);

  /// No description provided for @logout.
  ///
  /// In ko, this message translates to:
  /// **'로그아웃'**
  String get logout;

  /// No description provided for @profileEdit.
  ///
  /// In ko, this message translates to:
  /// **'프로필 수정'**
  String get profileEdit;

  /// No description provided for @myCommunityActivity.
  ///
  /// In ko, this message translates to:
  /// **'내 활동'**
  String get myCommunityActivity;

  /// No description provided for @loginFailed.
  ///
  /// In ko, this message translates to:
  /// **'로그인에 실패했습니다. 잠시 후 다시 시도해주세요.'**
  String get loginFailed;

  /// No description provided for @appleLogin.
  ///
  /// In ko, this message translates to:
  /// **'Apple 로그인'**
  String get appleLogin;

  /// No description provided for @kakaoLogin.
  ///
  /// In ko, this message translates to:
  /// **'카카오 로그인'**
  String get kakaoLogin;

  /// No description provided for @naverLogin.
  ///
  /// In ko, this message translates to:
  /// **'네이버 로그인'**
  String get naverLogin;

  /// No description provided for @googleLogin.
  ///
  /// In ko, this message translates to:
  /// **'Google 로그인'**
  String get googleLogin;

  /// No description provided for @guestStart.
  ///
  /// In ko, this message translates to:
  /// **'비회원으로 시작하기'**
  String get guestStart;

  /// No description provided for @easyLogin.
  ///
  /// In ko, this message translates to:
  /// **'간편 로그인'**
  String get easyLogin;

  /// No description provided for @skipButton.
  ///
  /// In ko, this message translates to:
  /// **'건너뛰기'**
  String get skipButton;

  /// No description provided for @startWarding.
  ///
  /// In ko, this message translates to:
  /// **'와딩 시작하기'**
  String get startWarding;

  /// No description provided for @next.
  ///
  /// In ko, this message translates to:
  /// **'다음'**
  String get next;

  /// No description provided for @preferredLeague.
  ///
  /// In ko, this message translates to:
  /// **'선호 리그'**
  String get preferredLeague;

  /// No description provided for @preferredTeam.
  ///
  /// In ko, this message translates to:
  /// **'선호 팀'**
  String get preferredTeam;

  /// No description provided for @preferredPlayer.
  ///
  /// In ko, this message translates to:
  /// **'선호 선수'**
  String get preferredPlayer;

  /// No description provided for @notificationPermission.
  ///
  /// In ko, this message translates to:
  /// **'알림 권한'**
  String get notificationPermission;

  /// No description provided for @favoriteLeagueQuestion.
  ///
  /// In ko, this message translates to:
  /// **'즐겨 시청하는 리그는 무엇인가요?'**
  String get favoriteLeagueQuestion;

  /// No description provided for @leagueLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'리그 목록을 불러오지 못했어요'**
  String get leagueLoadFailed;

  /// No description provided for @favoriteTeamQuestion.
  ///
  /// In ko, this message translates to:
  /// **'가장 응원하는 팀을 선택해주세요'**
  String get favoriteTeamQuestion;

  /// No description provided for @domesticTeamNote.
  ///
  /// In ko, this message translates to:
  /// **'LCK 국내 팀 기준입니다.'**
  String get domesticTeamNote;

  /// No description provided for @teamLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'팀 목록을 불러오지 못했어요'**
  String get teamLoadFailed;

  /// No description provided for @favoritePlayerQuestion.
  ///
  /// In ko, this message translates to:
  /// **'응원하는 선수를 선택해주세요'**
  String get favoritePlayerQuestion;

  /// No description provided for @domesticPlayerNote.
  ///
  /// In ko, this message translates to:
  /// **'LCK 국내 팀 기준입니다. (중복 가능)'**
  String get domesticPlayerNote;

  /// No description provided for @playerLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'선수 정보를 불러오지 못했어요'**
  String get playerLoadFailed;

  /// No description provided for @noPlayerInfo.
  ///
  /// In ko, this message translates to:
  /// **'선수 정보가 없어요'**
  String get noPlayerInfo;

  /// No description provided for @teamSelect.
  ///
  /// In ko, this message translates to:
  /// **'팀 선택'**
  String get teamSelect;

  /// No description provided for @notificationQuestion.
  ///
  /// In ko, this message translates to:
  /// **'\'Warding\'에서 보내는 이벤트 및 알림을 받아보시겠습니까?'**
  String get notificationQuestion;

  /// No description provided for @notificationConsentMessage.
  ///
  /// In ko, this message translates to:
  /// **'수신 동의 시 이벤트, 경기/팀/선수 등 다양한 정보에 대한 알림을 받아보실 수 있습니다.'**
  String get notificationConsentMessage;

  /// No description provided for @readyComplete.
  ///
  /// In ko, this message translates to:
  /// **'준비 완료!'**
  String get readyComplete;

  /// No description provided for @enjoyMessage.
  ///
  /// In ko, this message translates to:
  /// **'응원하는 팀과 선수의 경기,\n이제 놓치지 말고 즐겨보세요.'**
  String get enjoyMessage;

  /// No description provided for @deny.
  ///
  /// In ko, this message translates to:
  /// **'허용 안 함'**
  String get deny;

  /// No description provided for @allow.
  ///
  /// In ko, this message translates to:
  /// **'허용'**
  String get allow;

  /// No description provided for @retry.
  ///
  /// In ko, this message translates to:
  /// **'다시 시도'**
  String get retry;

  /// No description provided for @selected.
  ///
  /// In ko, this message translates to:
  /// **'선택됨'**
  String get selected;

  /// No description provided for @matchLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'경기를 불러오지 못했어요'**
  String get matchLoadFailed;

  /// No description provided for @navHome.
  ///
  /// In ko, this message translates to:
  /// **'홈'**
  String get navHome;

  /// No description provided for @navSchedule.
  ///
  /// In ko, this message translates to:
  /// **'경기일정'**
  String get navSchedule;

  /// No description provided for @navMatchList.
  ///
  /// In ko, this message translates to:
  /// **'경기리스트'**
  String get navMatchList;

  /// No description provided for @navMyPlayer.
  ///
  /// In ko, this message translates to:
  /// **'내 선수'**
  String get navMyPlayer;

  /// No description provided for @navCommunity.
  ///
  /// In ko, this message translates to:
  /// **'커뮤니티'**
  String get navCommunity;

  /// No description provided for @navSubscription.
  ///
  /// In ko, this message translates to:
  /// **'마이 구독'**
  String get navSubscription;

  /// No description provided for @navMyPage.
  ///
  /// In ko, this message translates to:
  /// **'마이페이지'**
  String get navMyPage;

  /// No description provided for @defaultCancel.
  ///
  /// In ko, this message translates to:
  /// **'취소'**
  String get defaultCancel;

  /// No description provided for @defaultConfirm.
  ///
  /// In ko, this message translates to:
  /// **'확인'**
  String get defaultConfirm;

  /// No description provided for @filterApply.
  ///
  /// In ko, this message translates to:
  /// **'조회하기'**
  String get filterApply;

  /// No description provided for @fallbackPlayer.
  ///
  /// In ko, this message translates to:
  /// **'선수'**
  String get fallbackPlayer;

  /// No description provided for @fallbackChampionInfo.
  ///
  /// In ko, this message translates to:
  /// **'챔피언 정보 확인 중'**
  String get fallbackChampionInfo;

  /// No description provided for @liveMatchNotification.
  ///
  /// In ko, this message translates to:
  /// **'라이브 경기 알림'**
  String get liveMatchNotification;

  /// No description provided for @watchBroadcastFallback.
  ///
  /// In ko, this message translates to:
  /// **'중계 보기'**
  String get watchBroadcastFallback;

  /// No description provided for @objectKill.
  ///
  /// In ko, this message translates to:
  /// **'킬'**
  String get objectKill;

  /// No description provided for @objectDragon.
  ///
  /// In ko, this message translates to:
  /// **'드래곤'**
  String get objectDragon;

  /// No description provided for @objectSubDragon.
  ///
  /// In ko, this message translates to:
  /// **'{sub}드래곤'**
  String objectSubDragon(String sub);

  /// No description provided for @objectBaron.
  ///
  /// In ko, this message translates to:
  /// **'바론'**
  String get objectBaron;

  /// No description provided for @objectTower.
  ///
  /// In ko, this message translates to:
  /// **'타워'**
  String get objectTower;

  /// No description provided for @objectInhibitor.
  ///
  /// In ko, this message translates to:
  /// **'억제기'**
  String get objectInhibitor;

  /// No description provided for @objectNexus.
  ///
  /// In ko, this message translates to:
  /// **'넥서스'**
  String get objectNexus;

  /// No description provided for @duplicateNickname.
  ///
  /// In ko, this message translates to:
  /// **'이미 사용 중인 닉네임입니다'**
  String get duplicateNickname;

  /// No description provided for @sortRecent.
  ///
  /// In ko, this message translates to:
  /// **'최근순'**
  String get sortRecent;

  /// No description provided for @sortOldest.
  ///
  /// In ko, this message translates to:
  /// **'오래된 순'**
  String get sortOldest;

  /// No description provided for @sortUpcoming.
  ///
  /// In ko, this message translates to:
  /// **'오늘 이후'**
  String get sortUpcoming;

  /// No description provided for @scheduleLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'경기 일정을 불러오지 못했어요'**
  String get scheduleLoadFailed;

  /// No description provided for @filterLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'필터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요'**
  String get filterLoadFailed;

  /// No description provided for @notificationLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'알림을 불러오지 못했습니다.'**
  String get notificationLoadFailed;

  /// No description provided for @laneTop.
  ///
  /// In ko, this message translates to:
  /// **'탑'**
  String get laneTop;

  /// No description provided for @laneJungle.
  ///
  /// In ko, this message translates to:
  /// **'정글'**
  String get laneJungle;

  /// No description provided for @laneMid.
  ///
  /// In ko, this message translates to:
  /// **'미드'**
  String get laneMid;

  /// No description provided for @laneBot.
  ///
  /// In ko, this message translates to:
  /// **'원딜'**
  String get laneBot;

  /// No description provided for @laneSupport.
  ///
  /// In ko, this message translates to:
  /// **'서폿'**
  String get laneSupport;

  /// No description provided for @weekRound.
  ///
  /// In ko, this message translates to:
  /// **'{week}주 차'**
  String weekRound(int week);

  /// No description provided for @nthRound.
  ///
  /// In ko, this message translates to:
  /// **'{n}강'**
  String nthRound(int n);

  /// No description provided for @stagePlayIn.
  ///
  /// In ko, this message translates to:
  /// **'플레이-인'**
  String get stagePlayIn;

  /// No description provided for @stagePlayInTournament.
  ///
  /// In ko, this message translates to:
  /// **'플레이-인 토너먼트 스테이지'**
  String get stagePlayInTournament;

  /// No description provided for @stageGroup.
  ///
  /// In ko, this message translates to:
  /// **'그룹'**
  String get stageGroup;

  /// No description provided for @stageSwiss.
  ///
  /// In ko, this message translates to:
  /// **'스위스'**
  String get stageSwiss;

  /// No description provided for @stageTournament.
  ///
  /// In ko, this message translates to:
  /// **'토너먼트 스테이지'**
  String get stageTournament;

  /// No description provided for @stagePlayoff.
  ///
  /// In ko, this message translates to:
  /// **'플레이오프'**
  String get stagePlayoff;

  /// No description provided for @stageFinal.
  ///
  /// In ko, this message translates to:
  /// **'결승'**
  String get stageFinal;

  /// No description provided for @updateAvailableTitle.
  ///
  /// In ko, this message translates to:
  /// **'업데이트 안내'**
  String get updateAvailableTitle;

  /// No description provided for @updateAvailableMessage.
  ///
  /// In ko, this message translates to:
  /// **'새로운 버전이 출시되었습니다.\n최신 버전으로 업데이트해주세요.'**
  String get updateAvailableMessage;

  /// No description provided for @updateNow.
  ///
  /// In ko, this message translates to:
  /// **'업데이트'**
  String get updateNow;

  /// No description provided for @guideExit.
  ///
  /// In ko, this message translates to:
  /// **'가이드 종료하기'**
  String get guideExit;

  /// No description provided for @guide1Section.
  ///
  /// In ko, this message translates to:
  /// **'마이 구독'**
  String get guide1Section;

  /// No description provided for @guide1Headline.
  ///
  /// In ko, this message translates to:
  /// **'좋아하는 팀 경기, 선수 솔랭 놓치지 않고 챙겨보세요'**
  String get guide1Headline;

  /// No description provided for @guide1Description.
  ///
  /// In ko, this message translates to:
  /// **'온보딩에서 선택한 팀, 선수가 자동으로 구독돼요.'**
  String get guide1Description;

  /// No description provided for @guide1CalloutPage.
  ///
  /// In ko, this message translates to:
  /// **'1. 마이구독 페이지에서'**
  String get guide1CalloutPage;

  /// No description provided for @guide1CalloutSettings.
  ///
  /// In ko, this message translates to:
  /// **'2. 구독 설정 아이콘 클릭!'**
  String get guide1CalloutSettings;

  /// No description provided for @guide2Description.
  ///
  /// In ko, this message translates to:
  /// **'응원하는 팀,선수가 더 있다면 마이구독 설정에서 언제든 추가할 수 있어요.'**
  String get guide2Description;

  /// No description provided for @guide3Section.
  ///
  /// In ko, this message translates to:
  /// **'마이 페이지'**
  String get guide3Section;

  /// No description provided for @guide3Headline.
  ///
  /// In ko, this message translates to:
  /// **'경기, 솔랭 알림을 커스텀 해보세요'**
  String get guide3Headline;

  /// No description provided for @guide3Description.
  ///
  /// In ko, this message translates to:
  /// **'응원하는 팀,선수에 대한 알림 세부 설정을 커스텀 할 수 있어요.'**
  String get guide3Description;

  /// No description provided for @guide5Headline.
  ///
  /// In ko, this message translates to:
  /// **'와딩 사용자 편의성 맞춤 설정'**
  String get guide5Headline;

  /// No description provided for @guide5Description.
  ///
  /// In ko, this message translates to:
  /// **'방해 금지 모드, 캘린더 시작 요일 설정 등을 이용하여 더 편리하게 앱을 사용해 보세요'**
  String get guide5Description;

  /// No description provided for @guide6Section.
  ///
  /// In ko, this message translates to:
  /// **'배경화면 위젯, 라이브 위젯'**
  String get guide6Section;

  /// No description provided for @guide6Headline.
  ///
  /// In ko, this message translates to:
  /// **'다양한 와딩 위젯 제공'**
  String get guide6Headline;

  /// No description provided for @guide6Description.
  ///
  /// In ko, this message translates to:
  /// **'캘린더 위젯 ,라이브 위젯, 배경화면 위젯을 활용하여 와딩앱을 100% 활용해보세요.'**
  String get guide6Description;

  /// No description provided for @guide6Footnote.
  ///
  /// In ko, this message translates to:
  /// **'(위 이미지는 연출된 이미지 입니다. 실제 적용 화면은 상이할 수 있습니다.)'**
  String get guide6Footnote;

  /// No description provided for @guide2CalloutAuto.
  ///
  /// In ko, this message translates to:
  /// **'1. 온보딩에서 선택한 팀 자동 구독'**
  String get guide2CalloutAuto;

  /// No description provided for @guide2CalloutAdd.
  ///
  /// In ko, this message translates to:
  /// **'2. 원하는 팀 추가 구독 설정 가능!'**
  String get guide2CalloutAdd;

  /// No description provided for @guide3CalloutMypage.
  ///
  /// In ko, this message translates to:
  /// **'1. 마이페이지에서'**
  String get guide3CalloutMypage;

  /// No description provided for @guide3CalloutDisplay.
  ///
  /// In ko, this message translates to:
  /// **'2. 화면설정> 마이구독 클릭!'**
  String get guide3CalloutDisplay;

  /// No description provided for @communityTitle.
  ///
  /// In ko, this message translates to:
  /// **'커뮤니티'**
  String get communityTitle;

  /// No description provided for @communityCommentHint.
  ///
  /// In ko, this message translates to:
  /// **'댓글을 입력하세요'**
  String get communityCommentHint;

  /// No description provided for @communityCommentLocked.
  ///
  /// In ko, this message translates to:
  /// **'{team} 팬만 댓글을 쓸 수 있어요'**
  String communityCommentLocked(String team);

  /// No description provided for @communityCommentSubmit.
  ///
  /// In ko, this message translates to:
  /// **'등록'**
  String get communityCommentSubmit;

  /// No description provided for @communityCommentCount.
  ///
  /// In ko, this message translates to:
  /// **'댓글 {count}'**
  String communityCommentCount(int count);

  /// No description provided for @communityReplyCount.
  ///
  /// In ko, this message translates to:
  /// **'답글 {count}개'**
  String communityReplyCount(int count);

  /// No description provided for @communityReply.
  ///
  /// In ko, this message translates to:
  /// **'답글'**
  String get communityReply;

  /// No description provided for @communityLike.
  ///
  /// In ko, this message translates to:
  /// **'추천'**
  String get communityLike;

  /// No description provided for @communityScrap.
  ///
  /// In ko, this message translates to:
  /// **'스크랩'**
  String get communityScrap;

  /// No description provided for @communityViewCount.
  ///
  /// In ko, this message translates to:
  /// **'조회 {count}'**
  String communityViewCount(int count);

  /// No description provided for @communityBoardAll.
  ///
  /// In ko, this message translates to:
  /// **'전체 게시판'**
  String get communityBoardAll;

  /// No description provided for @communityBoardTeam.
  ///
  /// In ko, this message translates to:
  /// **'{team} 게시판'**
  String communityBoardTeam(String team);

  /// No description provided for @communityWriteTitleHint.
  ///
  /// In ko, this message translates to:
  /// **'제목을 입력하세요'**
  String get communityWriteTitleHint;

  /// No description provided for @communityWriteBodyHint.
  ///
  /// In ko, this message translates to:
  /// **'경기 이야기, 응원, 질문 무엇이든 좋아요.\n비방·도배는 신고 대상입니다.'**
  String get communityWriteBodyHint;

  /// No description provided for @communityWriteSubmit.
  ///
  /// In ko, this message translates to:
  /// **'등록'**
  String get communityWriteSubmit;

  /// No description provided for @communityDraftSave.
  ///
  /// In ko, this message translates to:
  /// **'임시'**
  String get communityDraftSave;

  /// No description provided for @communityDraftCount.
  ///
  /// In ko, this message translates to:
  /// **'저장{count}'**
  String communityDraftCount(int count);

  /// No description provided for @communityDraftSaved.
  ///
  /// In ko, this message translates to:
  /// **'임시저장했어요.'**
  String get communityDraftSaved;

  /// No description provided for @communityDraftEmpty.
  ///
  /// In ko, this message translates to:
  /// **'저장할 내용이 없어요.'**
  String get communityDraftEmpty;

  /// No description provided for @communityDraftListTitle.
  ///
  /// In ko, this message translates to:
  /// **'임시저장한 글'**
  String get communityDraftListTitle;

  /// No description provided for @communityDraftEmptyList.
  ///
  /// In ko, this message translates to:
  /// **'임시저장한 글이 없어요.'**
  String get communityDraftEmptyList;

  /// No description provided for @communityDraftUntitled.
  ///
  /// In ko, this message translates to:
  /// **'제목 없음'**
  String get communityDraftUntitled;

  /// No description provided for @communityDraftEditingBadge.
  ///
  /// In ko, this message translates to:
  /// **'수정 중'**
  String get communityDraftEditingBadge;

  /// No description provided for @communityDraftLoadConfirmTitle.
  ///
  /// In ko, this message translates to:
  /// **'작성 중인 내용이 있어요'**
  String get communityDraftLoadConfirmTitle;

  /// No description provided for @communityDraftLoadConfirmMessage.
  ///
  /// In ko, this message translates to:
  /// **'불러오면 지금 쓰던 내용은 사라져요. 계속할까요?'**
  String get communityDraftLoadConfirmMessage;

  /// No description provided for @communityDraftLoadConfirm.
  ///
  /// In ko, this message translates to:
  /// **'불러오기'**
  String get communityDraftLoadConfirm;

  /// No description provided for @communityDraftLeaveTitle.
  ///
  /// In ko, this message translates to:
  /// **'임시저장하시겠어요?'**
  String get communityDraftLeaveTitle;

  /// No description provided for @communityDraftLeaveMessage.
  ///
  /// In ko, this message translates to:
  /// **'지금 나가면 작성 중인 내용이 사라져요.'**
  String get communityDraftLeaveMessage;

  /// No description provided for @communityDraftLeaveDiscard.
  ///
  /// In ko, this message translates to:
  /// **'나가기'**
  String get communityDraftLeaveDiscard;

  /// No description provided for @communityDraftLeaveSave.
  ///
  /// In ko, this message translates to:
  /// **'임시저장'**
  String get communityDraftLeaveSave;

  /// No description provided for @communityAddLink.
  ///
  /// In ko, this message translates to:
  /// **'링크'**
  String get communityAddLink;

  /// No description provided for @communityPollLabel.
  ///
  /// In ko, this message translates to:
  /// **'투표'**
  String get communityPollLabel;

  /// No description provided for @communityPollQuestionHint.
  ///
  /// In ko, this message translates to:
  /// **'투표 질문을 입력하세요'**
  String get communityPollQuestionHint;

  /// No description provided for @communityPollOptionHint.
  ///
  /// In ko, this message translates to:
  /// **'선택지'**
  String get communityPollOptionHint;

  /// No description provided for @communityPollAddOption.
  ///
  /// In ko, this message translates to:
  /// **'선택지 추가'**
  String get communityPollAddOption;

  /// No description provided for @communityPollParticipants.
  ///
  /// In ko, this message translates to:
  /// **'{count}명 참여'**
  String communityPollParticipants(int count);

  /// No description provided for @communityPollVoteToSee.
  ///
  /// In ko, this message translates to:
  /// **'투표하면 결과를 볼 수 있어요'**
  String get communityPollVoteToSee;

  /// No description provided for @communityPollAllowMultiple.
  ///
  /// In ko, this message translates to:
  /// **'복수 선택 허용'**
  String get communityPollAllowMultiple;

  /// No description provided for @communityPollAlwaysShowResults.
  ///
  /// In ko, this message translates to:
  /// **'결과 항상 공개'**
  String get communityPollAlwaysShowResults;

  /// No description provided for @communityPollDeadlineHours.
  ///
  /// In ko, this message translates to:
  /// **'{hours}시간'**
  String communityPollDeadlineHours(int hours);

  /// No description provided for @communityPollDeadlineDays.
  ///
  /// In ko, this message translates to:
  /// **'{days}일'**
  String communityPollDeadlineDays(int days);

  /// No description provided for @communityPollClosed.
  ///
  /// In ko, this message translates to:
  /// **'마감됨'**
  String get communityPollClosed;

  /// No description provided for @communityPollMultipleBadge.
  ///
  /// In ko, this message translates to:
  /// **'복수 선택'**
  String get communityPollMultipleBadge;

  /// No description provided for @communityPollClosesIn.
  ///
  /// In ko, this message translates to:
  /// **'{time} 후 마감'**
  String communityPollClosesIn(String time);

  /// No description provided for @communityLinkDialogTitle.
  ///
  /// In ko, this message translates to:
  /// **'링크 추가'**
  String get communityLinkDialogTitle;

  /// No description provided for @communityLinkHint.
  ///
  /// In ko, this message translates to:
  /// **'URL을 붙여넣으세요'**
  String get communityLinkHint;

  /// No description provided for @communityLinkConfirm.
  ///
  /// In ko, this message translates to:
  /// **'추가'**
  String get communityLinkConfirm;

  /// No description provided for @communityLinkInvalid.
  ///
  /// In ko, this message translates to:
  /// **'올바른 링크가 아니에요.'**
  String get communityLinkInvalid;

  /// No description provided for @communityMoreReport.
  ///
  /// In ko, this message translates to:
  /// **'신고하기'**
  String get communityMoreReport;

  /// No description provided for @communityMoreBlock.
  ///
  /// In ko, this message translates to:
  /// **'이 사용자 차단'**
  String get communityMoreBlock;

  /// No description provided for @communityReportTitle.
  ///
  /// In ko, this message translates to:
  /// **'신고 사유'**
  String get communityReportTitle;

  /// No description provided for @communityReportAbuse.
  ///
  /// In ko, this message translates to:
  /// **'욕설·비방'**
  String get communityReportAbuse;

  /// No description provided for @communityReportObscene.
  ///
  /// In ko, this message translates to:
  /// **'음란물 유포'**
  String get communityReportObscene;

  /// No description provided for @communityReportAd.
  ///
  /// In ko, this message translates to:
  /// **'상업적 광고 및 판매'**
  String get communityReportAd;

  /// No description provided for @communityReportFraud.
  ///
  /// In ko, this message translates to:
  /// **'유출·사칭·사기'**
  String get communityReportFraud;

  /// No description provided for @communityReportSpam.
  ///
  /// In ko, this message translates to:
  /// **'도배'**
  String get communityReportSpam;

  /// No description provided for @communityReportEtc.
  ///
  /// In ko, this message translates to:
  /// **'기타'**
  String get communityReportEtc;

  /// No description provided for @communityReportEtcHint.
  ///
  /// In ko, this message translates to:
  /// **'어떤 점이 문제인지 알려주세요'**
  String get communityReportEtcHint;

  /// No description provided for @communityReportSubmit.
  ///
  /// In ko, this message translates to:
  /// **'신고하기'**
  String get communityReportSubmit;

  /// No description provided for @communityReportDone.
  ///
  /// In ko, this message translates to:
  /// **'신고가 접수되었어요.'**
  String get communityReportDone;

  /// No description provided for @communityBlockDone.
  ///
  /// In ko, this message translates to:
  /// **'이 사용자의 글이 보이지 않아요.'**
  String get communityBlockDone;

  /// No description provided for @termsOfService.
  ///
  /// In ko, this message translates to:
  /// **'이용약관'**
  String get termsOfService;

  /// No description provided for @privacyPolicy.
  ///
  /// In ko, this message translates to:
  /// **'개인정보처리방침'**
  String get privacyPolicy;

  /// No description provided for @loginConsentNotice.
  ///
  /// In ko, this message translates to:
  /// **'로그인 시 {terms} 및 {privacy}에 동의합니다'**
  String loginConsentNotice(String terms, String privacy);

  /// No description provided for @communityGuestWrite.
  ///
  /// In ko, this message translates to:
  /// **'로그인하고 응원팀을 정하면 글을 쓸 수 있어요.'**
  String get communityGuestWrite;

  /// No description provided for @communityRulesTitle.
  ///
  /// In ko, this message translates to:
  /// **'커뮤니티 이용규칙'**
  String get communityRulesTitle;

  /// No description provided for @communityRulesSeeAll.
  ///
  /// In ko, this message translates to:
  /// **'커뮤니티 이용규칙 전체 보기'**
  String get communityRulesSeeAll;

  /// No description provided for @communityLoadFailed.
  ///
  /// In ko, this message translates to:
  /// **'글을 불러오지 못했어요.'**
  String get communityLoadFailed;

  /// No description provided for @communityActionFailed.
  ///
  /// In ko, this message translates to:
  /// **'요청을 처리하지 못했어요.'**
  String get communityActionFailed;

  /// No description provided for @communityWriteFailed.
  ///
  /// In ko, this message translates to:
  /// **'글을 등록하지 못했어요.'**
  String get communityWriteFailed;

  /// No description provided for @communityDeletedAuthor.
  ///
  /// In ko, this message translates to:
  /// **'탈퇴한 사용자'**
  String get communityDeletedAuthor;

  /// No description provided for @communityCommentDeleted.
  ///
  /// In ko, this message translates to:
  /// **'삭제된 댓글입니다.'**
  String get communityCommentDeleted;

  /// No description provided for @communityCommentBlocked.
  ///
  /// In ko, this message translates to:
  /// **'차단한 사용자의 댓글입니다.'**
  String get communityCommentBlocked;

  /// No description provided for @communityCommentHidden.
  ///
  /// In ko, this message translates to:
  /// **'숨김 처리된 댓글입니다.'**
  String get communityCommentHidden;

  /// No description provided for @communityBlockedPost.
  ///
  /// In ko, this message translates to:
  /// **'차단한 사용자의 글입니다.'**
  String get communityBlockedPost;

  /// No description provided for @notificationReadAll.
  ///
  /// In ko, this message translates to:
  /// **'모두 읽음'**
  String get notificationReadAll;

  /// No description provided for @communityNotificationTitle.
  ///
  /// In ko, this message translates to:
  /// **'커뮤니티 알림'**
  String get communityNotificationTitle;

  /// No description provided for @notificationEmpty.
  ///
  /// In ko, this message translates to:
  /// **'알림이 없어요'**
  String get notificationEmpty;

  /// No description provided for @communityNotificationOn.
  ///
  /// In ko, this message translates to:
  /// **'이 글의 알림을 켰어요'**
  String get communityNotificationOn;

  /// No description provided for @communityNotificationOff.
  ///
  /// In ko, this message translates to:
  /// **'이 글의 알림을 껐어요'**
  String get communityNotificationOff;

  /// No description provided for @communityMoreEdit.
  ///
  /// In ko, this message translates to:
  /// **'수정하기'**
  String get communityMoreEdit;

  /// No description provided for @communityEditingComment.
  ///
  /// In ko, this message translates to:
  /// **'댓글 수정 중'**
  String get communityEditingComment;

  /// No description provided for @communityMoreDelete.
  ///
  /// In ko, this message translates to:
  /// **'삭제하기'**
  String get communityMoreDelete;

  /// No description provided for @communityMoreComments.
  ///
  /// In ko, this message translates to:
  /// **'댓글 더 보기'**
  String get communityMoreComments;

  /// No description provided for @communityEdited.
  ///
  /// In ko, this message translates to:
  /// **'수정됨'**
  String get communityEdited;

  /// No description provided for @communityWriteSubmitting.
  ///
  /// In ko, this message translates to:
  /// **'등록 중…'**
  String get communityWriteSubmitting;

  /// No description provided for @communityReplyingTo.
  ///
  /// In ko, this message translates to:
  /// **'{nickname}님에게 답글'**
  String communityReplyingTo(String nickname);

  /// No description provided for @communityAttachPhoto.
  ///
  /// In ko, this message translates to:
  /// **'사진'**
  String get communityAttachPhoto;

  /// No description provided for @communityPhotoCount.
  ///
  /// In ko, this message translates to:
  /// **'{count}/5'**
  String communityPhotoCount(int count);

  /// No description provided for @matchAlarmOff.
  ///
  /// In ko, this message translates to:
  /// **'알림 끄기'**
  String get matchAlarmOff;

  /// No description provided for @matchAlarmUpdated.
  ///
  /// In ko, this message translates to:
  /// **'경기 알림 설정을 바꿨어요'**
  String get matchAlarmUpdated;

  /// No description provided for @matchAlarmUpdateFailed.
  ///
  /// In ko, this message translates to:
  /// **'알림 설정 변경에 실패했어요. 다시 시도해주세요'**
  String get matchAlarmUpdateFailed;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'ko'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'ko':
      return AppLocalizationsKo();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
