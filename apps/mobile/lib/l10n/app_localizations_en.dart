// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get homeShortsFilterAll => 'All';

  @override
  String get homeShortsFilterTeam => 'Supported team';

  @override
  String get homeCheerAdTitle => 'Advertise on Warding';

  @override
  String get homeCheerAdSubtitle => 'Put your message up in the Warding app';

  @override
  String get homeShortsFilterEmpty => 'No shorts match this filter yet';

  @override
  String get homeShortsTeamUnset =>
      'Set your favorite team in My Page to see its shorts';

  @override
  String get homeShortsShowAll => 'Show all';

  @override
  String get shortsFeedWatchOnYoutube => 'Watch on YouTube';

  @override
  String get shortsFeedUnavailable => 'This video can\'t be played';

  @override
  String get shortsFeedOpenYoutube => 'Open in YouTube';

  @override
  String get shortsFeedRetry => 'Try again';

  @override
  String get shortsFeedEnd => 'You\'re all caught up';

  @override
  String get shortsFeedEndHint => 'Check out more from Home';

  @override
  String get shortsFeedClose => 'Close';

  @override
  String get matchList => 'Match List';

  @override
  String get season => 'Season';

  @override
  String get league => 'League';

  @override
  String get loading => 'Loading...';

  @override
  String get refreshDone => 'Refreshed!';

  @override
  String get select => 'Select';

  @override
  String get noMatches => 'No matches found';

  @override
  String setInProgress(int setNumber) {
    return 'SET $setNumber In Progress';
  }

  @override
  String get today => 'Today';

  @override
  String yearMonthDay(int year, int month, int day) {
    return '$month/$day/$year';
  }

  @override
  String get setStartAlarm => 'Set Start Alarm';

  @override
  String get setEndAlarm => 'Set End Alarm';

  @override
  String get liveEventAlarm => 'Live Event Alarm';

  @override
  String get confirm => 'OK';

  @override
  String get matchAlarmSettings => 'Match Alarm Settings';

  @override
  String get matchAlarmRemoved => 'Match alarm has been removed';

  @override
  String get matchAlarmRemoveFailed =>
      'Failed to remove alarm. Please try again.';

  @override
  String get matchAlarmRegistered => 'Match alarm has been registered';

  @override
  String get matchAlarmRegisterFailed =>
      'Failed to register alarm. Please try again.';

  @override
  String get spoilerBlock => 'Spoiler';

  @override
  String get clickToSeeScore => 'Tap to reveal score';

  @override
  String get spoilerPrevention => 'Spoiler';

  @override
  String get spoilerPreventionOn => 'Spoiler ON';

  @override
  String get spoilerPreventionOff => 'Spoiler OFF';

  @override
  String get weekdayMon => 'Mon';

  @override
  String get weekdayTue => 'Tue';

  @override
  String get weekdayWed => 'Wed';

  @override
  String get weekdayThu => 'Thu';

  @override
  String get weekdayFri => 'Fri';

  @override
  String get weekdaySat => 'Sat';

  @override
  String get weekdaySun => 'Sun';

  @override
  String get filter => 'Filter';

  @override
  String get team => 'Team';

  @override
  String get sort => 'Sort';

  @override
  String get all => 'All';

  @override
  String get cancel => 'Cancel';

  @override
  String get delete => 'Delete';

  @override
  String get playerRating => 'Player Rating';

  @override
  String get submit => 'Submit';

  @override
  String get liveEvent => 'Live Event';

  @override
  String setLabel(int order) {
    return 'Set $order';
  }

  @override
  String get matchDetail => 'Match Detail';

  @override
  String get justNow => 'Just now';

  @override
  String minutesAgo(int minutes) {
    return '${minutes}m ago';
  }

  @override
  String hoursAgo(int hours) {
    return '${hours}h ago';
  }

  @override
  String daysAgo(int days) {
    return '${days}d ago';
  }

  @override
  String get deleteSwipe => 'Delete';

  @override
  String get deleteFailed => 'Failed to delete.';

  @override
  String get subscriptionSettings => 'Subscription Settings';

  @override
  String get player => 'Player';

  @override
  String get subscribing => 'Subscribed';

  @override
  String get subscribe => 'Subscribe';

  @override
  String get soloRank => 'Solo Rank';

  @override
  String rankStartTitle(String playerName) {
    return '$playerName started a ranked game';
  }

  @override
  String rankStartBody(String champion, String particle, String queueType) {
    return 'Playing $queueType as $champion';
  }

  @override
  String rankEndTitle(String playerName) {
    return '$playerName finished a ranked game';
  }

  @override
  String rankEndBodyResult(String champion, String particle, String result) {
    return '$result with $champion';
  }

  @override
  String rankEndBodyNoResult(String champion) {
    return 'Game ended with $champion';
  }

  @override
  String get rankEndWin => 'Win';

  @override
  String get rankEndLose => 'Loss';

  @override
  String rankEndDurationMinutes(int minutes) {
    return '${minutes}m';
  }

  @override
  String get withdraw => 'Delete Account';

  @override
  String get mySubscriptionSetting => 'My Subscription Settings';

  @override
  String get matchListSetting => 'Match List Settings';

  @override
  String get calendarSetting => 'Calendar Settings';

  @override
  String get accountSetting => 'Account Settings';

  @override
  String get notice => 'Notices';

  @override
  String get adGuide => 'Advertise';

  @override
  String currentVersion(String version) {
    return '(Version $version)';
  }

  @override
  String get logout => 'Log Out';

  @override
  String get profileEdit => 'Edit Profile';

  @override
  String get myCommunityActivity => 'My Activity';

  @override
  String get loginFailed => 'Login failed. Please try again later.';

  @override
  String get appleLogin => 'Sign in with Apple';

  @override
  String get kakaoLogin => 'Sign in with Kakao';

  @override
  String get naverLogin => 'Sign in with Naver';

  @override
  String get googleLogin => 'Sign in with Google';

  @override
  String get guestStart => 'Continue as Guest';

  @override
  String get easyLogin => 'Sign In';

  @override
  String get skipButton => 'Skip';

  @override
  String get startWarding => 'Start Warding';

  @override
  String get next => 'Next';

  @override
  String get preferredLeague => 'Preferred League';

  @override
  String get preferredTeam => 'Preferred Team';

  @override
  String get preferredPlayer => 'Preferred Player';

  @override
  String get notificationPermission => 'Notifications';

  @override
  String get favoriteLeagueQuestion => 'Which leagues do you watch?';

  @override
  String get leagueLoadFailed => 'Failed to load leagues';

  @override
  String get favoriteTeamQuestion => 'Select your favorite team';

  @override
  String get domesticTeamNote => 'Based on LCK domestic teams.';

  @override
  String get teamLoadFailed => 'Failed to load teams';

  @override
  String get favoritePlayerQuestion => 'Select your favorite players';

  @override
  String get domesticPlayerNote =>
      'Based on LCK domestic teams. (Multiple selection)';

  @override
  String get playerLoadFailed => 'Couldn\'t load player';

  @override
  String get noPlayerInfo => 'No player info available';

  @override
  String get teamSelect => 'Select Team';

  @override
  String get notificationQuestion =>
      'Would you like to receive events and notifications from Warding?';

  @override
  String get notificationConsentMessage =>
      'By opting in, you can receive notifications about events, matches, teams, and players.';

  @override
  String get readyComplete => 'All Set!';

  @override
  String get enjoyMessage =>
      'Never miss a match from\nyour favorite teams and players.';

  @override
  String get deny => 'Deny';

  @override
  String get allow => 'Allow';

  @override
  String get retry => 'Retry';

  @override
  String get selected => 'Selected';

  @override
  String get matchLoadFailed => 'Failed to load matches';

  @override
  String get navHome => 'Home';

  @override
  String get navSchedule => 'Schedule';

  @override
  String get navMatchList => 'Matches';

  @override
  String get navMyPlayer => 'My Players';

  @override
  String get navCommunity => 'Community';

  @override
  String get navSubscription => 'My Subs';

  @override
  String get navMyPage => 'Me';

  @override
  String get defaultCancel => 'Cancel';

  @override
  String get defaultConfirm => 'OK';

  @override
  String get filterApply => 'Apply';

  @override
  String get fallbackPlayer => 'Player';

  @override
  String get fallbackChampionInfo => 'Loading champion info';

  @override
  String get liveMatchNotification => 'Live Match Notification';

  @override
  String get watchBroadcastFallback => 'Watch';

  @override
  String get objectKill => 'Kill';

  @override
  String get objectDragon => 'Dragon';

  @override
  String objectSubDragon(String sub) {
    return '$sub Dragon';
  }

  @override
  String get objectBaron => 'Baron';

  @override
  String get objectTower => 'Tower';

  @override
  String get objectInhibitor => 'Inhibitor';

  @override
  String get objectNexus => 'Nexus';

  @override
  String get duplicateNickname => 'This nickname is already in use';

  @override
  String get sortRecent => 'Recent';

  @override
  String get sortOldest => 'Oldest';

  @override
  String get sortUpcoming => 'Upcoming';

  @override
  String get scheduleLoadFailed => 'Failed to load schedule';

  @override
  String get filterLoadFailed =>
      'Couldn\'t load filters. Please try again in a moment';

  @override
  String get notificationLoadFailed => 'Failed to load notifications.';

  @override
  String get laneTop => 'Top';

  @override
  String get laneJungle => 'Jungle';

  @override
  String get laneMid => 'Mid';

  @override
  String get laneBot => 'ADC';

  @override
  String get laneSupport => 'Support';

  @override
  String weekRound(int week) {
    return 'Week $week';
  }

  @override
  String nthRound(int n) {
    return 'Top $n';
  }

  @override
  String get stagePlayIn => 'Play-In';

  @override
  String get stagePlayInTournament => 'Play-In Tournament Stage';

  @override
  String get stageGroup => 'Group';

  @override
  String get stageSwiss => 'Swiss';

  @override
  String get stageTournament => 'Tournament Stage';

  @override
  String get stagePlayoff => 'Playoff';

  @override
  String get stageFinal => 'Final';

  @override
  String get updateAvailableTitle => 'Update Available';

  @override
  String get updateAvailableMessage =>
      'A new version is available.\nPlease update to the latest version.';

  @override
  String get updateNow => 'Update';

  @override
  String get guideExit => 'Exit guide';

  @override
  String get guide1Section => 'My Subscription';

  @override
  String get guide1Headline =>
      'Never miss your team\'s matches or your players\' solo queue';

  @override
  String get guide1Description =>
      'The teams and players you picked during onboarding are subscribed automatically.';

  @override
  String get guide1CalloutPage => '1. On the My Subscription page';

  @override
  String get guide1CalloutSettings => '2. Tap the settings icon!';

  @override
  String get guide2Description =>
      'Want to follow more teams or players? Add them anytime in My Subscription settings.';

  @override
  String get guide3Section => 'My Page';

  @override
  String get guide3Headline => 'Customize your match and solo queue alerts';

  @override
  String get guide3Description =>
      'Fine-tune notifications for the teams and players you follow.';

  @override
  String get guide5Headline => 'Make Warding work the way you want';

  @override
  String get guide5Description =>
      'Use Do Not Disturb, calendar start day, and more to tailor the app to you.';

  @override
  String get guide6Section => 'Home screen & live widgets';

  @override
  String get guide6Headline => 'Widgets for every screen';

  @override
  String get guide6Description =>
      'Get the most out of Warding with calendar, live, and home screen widgets.';

  @override
  String get guide6Footnote =>
      '(Image is for illustration only. Actual screens may differ.)';

  @override
  String get guide2CalloutAuto => '1. Teams you picked are subscribed';

  @override
  String get guide2CalloutAdd => '2. Add more teams anytime!';

  @override
  String get guide3CalloutMypage => '1. From My Page';

  @override
  String get guide3CalloutDisplay => '2. Display settings > My Subscription';

  @override
  String get communityTitle => 'Community';

  @override
  String get communityCommentHint => 'Write a comment';

  @override
  String communityCommentLocked(String team) {
    return 'Only $team fans can comment';
  }

  @override
  String get communityCommentSubmit => 'Post';

  @override
  String communityCommentCount(int count) {
    return 'Comments $count';
  }

  @override
  String communityReplyCount(int count) {
    return '$count replies';
  }

  @override
  String get communityReply => 'Reply';

  @override
  String get communityLike => 'Like';

  @override
  String get communityScrap => 'Save';

  @override
  String communityViewCount(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    return 'Views $countString';
  }

  @override
  String get communityBoardAll => 'All board';

  @override
  String communityBoardTeam(String team) {
    return '$team board';
  }

  @override
  String get communityWriteTitleHint => 'Enter a title';

  @override
  String get communityWriteBodyHint =>
      'Matches, cheers, questions — anything goes.\nAbuse and spam will be reported.';

  @override
  String get communityWriteSubmit => 'Post';

  @override
  String get communityDraftSave => 'Draft';

  @override
  String communityDraftCount(int count) {
    return 'Saved $count';
  }

  @override
  String get communityDraftSaved => 'Saved as draft.';

  @override
  String get communityDraftEmpty => 'There\'s nothing to save.';

  @override
  String get communityDraftListTitle => 'Drafts';

  @override
  String get communityDraftEmptyList => 'No drafts yet.';

  @override
  String get communityDraftUntitled => 'Untitled';

  @override
  String get communityDraftEditingBadge => 'Editing';

  @override
  String get communityDraftLoadConfirmTitle => 'You have unsaved content';

  @override
  String get communityDraftLoadConfirmMessage =>
      'Loading this draft will replace what you\'re writing now. Continue?';

  @override
  String get communityDraftLoadConfirm => 'Load';

  @override
  String get communityDraftLeaveTitle => 'Save as draft?';

  @override
  String get communityDraftLeaveMessage =>
      'Leaving now will discard what you\'re writing.';

  @override
  String get communityDraftLeaveDiscard => 'Leave';

  @override
  String get communityDraftLeaveSave => 'Save draft';

  @override
  String get communityAddLink => 'Link';

  @override
  String get communityPollLabel => 'Poll';

  @override
  String get communityPollQuestionHint => 'Ask a question';

  @override
  String get communityPollOptionHint => 'Option';

  @override
  String get communityPollAddOption => 'Add option';

  @override
  String communityPollParticipants(int count) {
    return '$count votes';
  }

  @override
  String get communityPollVoteToSee => 'Vote to see the results';

  @override
  String get communityPollAllowMultiple => 'Allow multiple choices';

  @override
  String get communityPollAlwaysShowResults => 'Always show results';

  @override
  String communityPollDeadlineHours(int hours) {
    return '${hours}h';
  }

  @override
  String communityPollDeadlineDays(int days) {
    return '${days}d';
  }

  @override
  String get communityPollClosed => 'Closed';

  @override
  String get communityPollMultipleBadge => 'Multiple choice';

  @override
  String communityPollClosesIn(String time) {
    return 'Closes in $time';
  }

  @override
  String get communityLinkDialogTitle => 'Add a link';

  @override
  String get communityLinkHint => 'Paste a URL';

  @override
  String get communityLinkConfirm => 'Add';

  @override
  String get communityLinkInvalid => 'That doesn\'t look like a valid link.';

  @override
  String get communityMoreReport => 'Report';

  @override
  String get communityMoreBlock => 'Block this user';

  @override
  String get communityReportTitle => 'Reason';

  @override
  String get communityReportAbuse => 'Abuse';

  @override
  String get communityReportObscene => 'Sexual content';

  @override
  String get communityReportAd => 'Advertising or selling';

  @override
  String get communityReportFraud => 'Leaks, impersonation, scams';

  @override
  String get communityReportSpam => 'Spam';

  @override
  String get communityReportEtc => 'Other';

  @override
  String get communityReportEtcHint => 'Tell us what the problem is';

  @override
  String get communityReportSubmit => 'Report';

  @override
  String get communityReportDone => 'Report submitted.';

  @override
  String get communityBlockDone => 'You will no longer see this user\'s posts.';

  @override
  String get termsOfService => 'Terms of Service';

  @override
  String get privacyPolicy => 'Privacy Policy';

  @override
  String loginConsentNotice(String terms, String privacy) {
    return 'By signing in you agree to the $terms and $privacy';
  }

  @override
  String get communityGuestWrite => 'Sign in and pick a team to start posting.';

  @override
  String get communityRulesTitle => 'Community Rules';

  @override
  String get communityRulesSeeAll => 'Read the full community rules';

  @override
  String get communityLoadFailed => 'Couldn\'t load posts.';

  @override
  String get communityActionFailed => 'Couldn\'t complete the request.';

  @override
  String get communityWriteFailed => 'Couldn\'t post.';

  @override
  String get communityDeletedAuthor => 'Deleted user';

  @override
  String get communityCommentDeleted => 'This comment was deleted.';

  @override
  String get communityCommentBlocked => 'Comment from a blocked user.';

  @override
  String get communityCommentHidden => 'This comment is hidden.';

  @override
  String get communityBlockedPost => 'Post from a blocked user.';

  @override
  String get notificationReadAll => 'Mark all read';

  @override
  String get communityNotificationTitle => 'Community notifications';

  @override
  String get notificationEmpty => 'No notifications yet';

  @override
  String get communityNotificationOn => 'Notifications on for this post';

  @override
  String get communityNotificationOff => 'Notifications off for this post';

  @override
  String get communityMoreEdit => 'Edit';

  @override
  String get communityEditingComment => 'Editing comment';

  @override
  String get communityMoreDelete => 'Delete';

  @override
  String get communityMoreComments => 'Show more comments';

  @override
  String get communityEdited => 'edited';

  @override
  String get communityWriteSubmitting => 'Posting…';

  @override
  String communityReplyingTo(String nickname) {
    return 'Replying to $nickname';
  }

  @override
  String get communityAttachPhoto => 'Photo';

  @override
  String communityPhotoCount(int count) {
    return '$count/5';
  }

  @override
  String get matchAlarmOff => 'Turn off alerts';

  @override
  String get matchAlarmUpdated => 'Match alert settings updated';

  @override
  String get matchAlarmUpdateFailed =>
      'Couldn\'t update alerts. Please try again';
}
