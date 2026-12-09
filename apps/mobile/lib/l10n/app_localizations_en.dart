// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get homeShortsAll => 'All';

  @override
  String get homeShortsTeam => 'Supported team';

  @override
  String get homeCheerAdTitle => 'Advertise on Warding';

  @override
  String get homeCheerAdSubtitle => 'Put your message up in the Warding app';

  @override
  String get homeShortsEmpty => 'No shorts match this filter yet';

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
  String get refreshDone => 'Refreshed!';

  @override
  String get select => 'Select';

  @override
  String get confirm => 'OK';

  @override
  String get spoilerPrevention => 'Spoiler';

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
  String get playerRatingTitle => 'Player Rating';

  @override
  String get liveEvent => 'Live Event';

  @override
  String get matchDetailTitle => 'Match Detail';

  @override
  String get myReviewTimeJustNow => 'Just now';

  @override
  String playerMinutesAgo(int minutes) {
    return '${minutes}m ago';
  }

  @override
  String playerHoursAgo(int hours) {
    return '${hours}h ago';
  }

  @override
  String playerDaysAgo(int days) {
    return '${days}d ago';
  }

  @override
  String get deleteSwipe => 'Delete';

  @override
  String get subscriptionFeedDeleteFailed => 'Failed to delete.';

  @override
  String get subscriptionSettingsTitle => 'Subscription Settings';

  @override
  String get player => 'Player';

  @override
  String get subscribing => 'Subscribed';

  @override
  String get subscribe => 'Subscribe';

  @override
  String get soloRank => 'Solo Rank';

  @override
  String notificationsSoloStartTitle(String playerName) {
    return '$playerName started a ranked game';
  }

  @override
  String notificationsSoloStartBody(
    String champion,
    String particle,
    String queueType,
  ) {
    return 'Playing $queueType as $champion';
  }

  @override
  String notificationsSoloEndTitle(String playerName) {
    return '$playerName finished a ranked game';
  }

  @override
  String notificationsSoloEndResult(
    String champion,
    String particle,
    String result,
  ) {
    return '$result with $champion';
  }

  @override
  String notificationsSoloEndNoResult(String champion) {
    return 'Game ended with $champion';
  }

  @override
  String get notificationsSoloWin => 'Win';

  @override
  String get notificationsSoloLose => 'Loss';

  @override
  String notificationsSoloMinutes(int minutes) {
    return '${minutes}m';
  }

  @override
  String get withdraw => 'Delete Account';

  @override
  String get mySubscriptionSettingTitle => 'My Subscription Settings';

  @override
  String get matchListSettingTitle => 'Match List Settings';

  @override
  String get calendarSettingTitle => 'Calendar Settings';

  @override
  String get accountSettingTitle => 'Account Settings';

  @override
  String get notice => 'Notices';

  @override
  String get adGuideTitle => 'Advertise';

  @override
  String mypageCurrentVersion(String version) {
    return '(Version $version)';
  }

  @override
  String get logout => 'Log Out';

  @override
  String get profileEditTitle => 'Edit Profile';

  @override
  String get myActivityTitle => 'My Activity';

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
  String get fallbackPlayer => 'Player';

  @override
  String get fallbackChampionInfo => 'Loading champion info';

  @override
  String get liveMatchNotification => 'Live Match Notification';

  @override
  String get watchBroadcastFallback => 'Watch';

  @override
  String get matchAlarmDragon => 'Dragon';

  @override
  String matchDetailSubDragon(String sub) {
    return '$sub Dragon';
  }

  @override
  String get matchAlarmBaron => 'Baron';

  @override
  String get matchAlarmTower => 'Tower';

  @override
  String get matchAlarmInhibitor => 'Inhibitor';

  @override
  String get matchDetailNexus => 'Nexus';

  @override
  String get duplicateNickname => 'This nickname is already in use';

  @override
  String get subscriptionFeedLoadFailed => 'Failed to load notifications.';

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
  String get communityCommentReply => 'Reply';

  @override
  String get communityPostLike => 'Like';

  @override
  String communityPostStatsViews(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    return 'Views $countString';
  }

  @override
  String get mypageTerms => 'Terms of Service';

  @override
  String get mypagePrivacy => 'Privacy Policy';

  @override
  String loginConsentNotice(String terms, String privacy) {
    return 'By signing in you agree to the $terms and $privacy';
  }

  @override
  String get communityLoadFailed => 'Couldn\'t load posts.';

  @override
  String get notificationsReadAll => 'Mark all read';

  @override
  String get notificationsTitle => 'Community notifications';

  @override
  String get notificationsEmpty => 'No notifications yet';
}
