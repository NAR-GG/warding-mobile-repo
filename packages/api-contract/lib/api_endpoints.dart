// GENERATED — packages/api-contract/build.mjs 가 만든다. 직접 고치지 않는다.
// 값을 바꾸려면 packages/api-contract/source/endpoints.json 을 고치고 `pnpm api-contract:build`.

class ApiEndpoints {
  ApiEndpoints._();

  static String ads() => '/ads';

  static String authMe() => '/auth/me';

  static String onboardingTeams() => '/auth/onboarding/teams';

  static String scheduleCalendar({required String month, required List<String> leagues, List<int>? teamIds, required int utcOffset}) {
    final parts = <String>[
      'month=${Uri.encodeQueryComponent(month)}',
      for (final v in leagues) 'league=${Uri.encodeQueryComponent(v)}',
      if (teamIds != null) for (final v in teamIds) 'teamId=$v',
      'utcOffset=$utcOffset',
    ];
    return '/mobile/schedules/calendar?${parts.join('&')}';
  }

  static String schedules({required String date, required List<String> leagues, List<int>? teamIds, required int utcOffset}) {
    final parts = <String>[
      'date=${Uri.encodeQueryComponent(date)}',
      for (final v in leagues) 'league=${Uri.encodeQueryComponent(v)}',
      if (teamIds != null) for (final v in teamIds) 'teamId=$v',
      'utcOffset=$utcOffset',
    ];
    return '/mobile/schedules?${parts.join('&')}';
  }

  static String scheduleFilters({String league = 'LCK'}) {
    final parts = <String>[
      'league=${Uri.encodeQueryComponent(league)}',
    ];
    return '/mobile/schedules/filters?${parts.join('&')}';
  }

  static String matches({required String league, int size = 20, String? cursor, int? teamId, int? seasonYear, String? split, String? from, String? around, String? before, required int utcOffset}) {
    final parts = <String>[
      'league=${Uri.encodeQueryComponent(league)}',
      'size=$size',
      if (cursor != null && cursor.isNotEmpty) 'cursor=${Uri.encodeQueryComponent(cursor)}',
      if (teamId != null && teamId != 0) 'teamId=$teamId',
      if (seasonYear != null && seasonYear != 0) 'seasonYear=$seasonYear',
      if (split != null && split.isNotEmpty) 'split=${Uri.encodeQueryComponent(split)}',
      if (from != null && from.isNotEmpty) 'from=${Uri.encodeQueryComponent(from)}',
      if (around != null && around.isNotEmpty) 'around=${Uri.encodeQueryComponent(around)}',
      if (before != null && before.isNotEmpty) 'before=${Uri.encodeQueryComponent(before)}',
      'utcOffset=$utcOffset',
    ];
    return '/mobile/matches?${parts.join('&')}';
  }

  static String matchById({required String matchId}) => '/mobile/matches/${Uri.encodeComponent(matchId)}';

  static String matchGames({required String matchId}) => '/mobile/matches/${Uri.encodeComponent(matchId)}/games';

  static String gameChampions({required String gameId}) => '/mobile/live/games/${Uri.encodeComponent(gameId)}/champions';

  static String gameEvents({required String gameId}) => '/mobile/live/games/${Uri.encodeComponent(gameId)}/events';

  static String notices({int page = 0, int size = 20}) {
    final parts = <String>[
      'page=$page',
      'size=$size',
    ];
    return '/notices?${parts.join('&')}';
  }

  static String noticeBySlug({required String slug}) => '/notices/by-slug/${Uri.encodeComponent(slug)}';

  static String noticesPromoted() => '/notices/promoted';

  static String notifications({int page = 0, int size = 20, String? type, String? group}) {
    final parts = <String>[
      'page=$page',
      'size=$size',
      if (type != null && type.isNotEmpty) 'type=${Uri.encodeQueryComponent(type)}',
      if (group != null && group.isNotEmpty) 'group=${Uri.encodeQueryComponent(group)}',
    ];
    return '/mobile/me/notifications?${parts.join('&')}';
  }

  static String notificationsReadAll({String? group}) {
    final parts = <String>[
      if (group != null && group.isNotEmpty) 'group=${Uri.encodeQueryComponent(group)}',
    ];
    return parts.isEmpty ? '/mobile/me/notifications/read' : '/mobile/me/notifications/read?${parts.join('&')}';
  }

  static String notificationRead({required int id}) => '/mobile/me/notifications/$id/read';

  static String notificationDelete({required int id}) => '/mobile/me/notifications/$id';

  static String notificationsDeleteAll() => '/mobile/me/notifications';

  static String playerSubscriptions() => '/mobile/me/player-subscriptions';

  static String playerSubscription({required int playerId}) => '/mobile/me/player-subscriptions/$playerId';

  static String availablePlayers({int page = 0, int? size, String? query, int? teamId}) {
    final parts = <String>[
      'page=$page',
      if (size != null) 'size=$size',
      if (query != null && query.isNotEmpty) 'query=${Uri.encodeQueryComponent(query)}',
      if (teamId != null) 'teamId=$teamId',
    ];
    return '/mobile/me/player-subscriptions/available-players?${parts.join('&')}';
  }

  static String shorts({String sort = 'latest', int size = 20, int page = 0, String? teamCode}) {
    final parts = <String>[
      'category=shorts',
      'sort=${Uri.encodeQueryComponent(sort)}',
      'size=$size',
      'page=$page',
      if (teamCode != null && teamCode.isNotEmpty) 'teamCode=${Uri.encodeQueryComponent(teamCode)}',
    ];
    return '/story/videos?${parts.join('&')}';
  }
}
