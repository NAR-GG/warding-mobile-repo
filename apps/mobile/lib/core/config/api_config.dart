import 'package:flutter/foundation.dart';

class ApiConfig {
  ApiConfig._();

  /// e2e 만 `--dart-define=API_HOST=http://localhost:3199` 로 돌린다 — 가짜 토큰으로
  /// 운영 API 를 부르면 401 → 자동 로그아웃으로 흐름이 끊긴다. 미지정이면 운영이라
  /// 플래그를 빼먹어도 안전하다(`WEBVIEW_HOST` 와 같은 방식).
  static const String host = String.fromEnvironment(
    'API_HOST',
    defaultValue: 'https://api.nar.kr',
  );
  static const String apiBaseUrl = '$host/api';

  static const String kakaoNativeAppKey = '838b3def5acdd1dfbbe6b14e301ba05a';

  /// 카카오 access token을 백엔드로 보내 검증·자체 JWT 발급 (모바일 전용).
  static String get kakaoLoginUrl => '$apiBaseUrl/auth/mobile/kakao';

  /// Refresh Token으로 Access Token 재발급.
  /// [refreshToken] 은 query 파라미터로 전달한다 (백엔드 명세).
  static String refreshUrl(String refreshToken) =>
      '$apiBaseUrl/auth/refresh?refreshToken=${Uri.encodeQueryComponent(refreshToken)}';

  /// 로그인 회원 정보 조회 (인증 필요).
  static String get meUrl => '$apiBaseUrl/auth/me';

  /// 프로필 이미지 Cloudinary 서명 업로드용 파라미터 발급 (POST, 인증 필요).
  /// 응답값으로 Cloudinary 에 직접 업로드한 뒤 받은 secure_url 을
  /// [meUrl] PUT 의 profileImageUrl 로 저장한다.
  static String get profileImageSignatureUrl =>
      '$apiBaseUrl/auth/me/profile-image/signature';

  /// 네이버 access token을 백엔드로 보내 검증·자체 JWT 발급 (모바일 전용).
  static String get naverLoginUrl => '$apiBaseUrl/auth/mobile/naver';

  /// 구글 idToken을 백엔드로 보내 검증·자체 JWT 발급 (모바일 전용).
  static String get googleLoginUrl => '$apiBaseUrl/auth/mobile/google';

  /// 애플 identityToken을 백엔드로 보내 검증·자체 JWT 발급 (모바일 전용, iOS 전용).
  /// 구글과 동일하게 idToken 키로 전달한다: `{ "idToken": "<identityToken>" }`.
  /// 백엔드에 아직 이 엔드포인트가 없다면, 팀과 계약을 맞춘 뒤 이 URL/키를 조정한다.
  static String get appleLoginUrl => '$apiBaseUrl/auth/mobile/apple';

  /// 구글 OAuth "웹" 클라이언트 ID. idToken의 audience(serverClientId)로 쓰이며,
  /// 백엔드도 이 값으로 idToken을 검증한다. (Google Cloud Console에서 발급)
  static const String googleServerClientId =
      '12814317442-egra6e1lni0dmepp793sj5389qpsf1r0.apps.googleusercontent.com';

  /// 온보딩용 리그 목록 조회 (인증 불필요).
  static String get onboardingLeaguesUrl =>
      '$apiBaseUrl/auth/onboarding/leagues';

  /// 온보딩용 LCK 팀 목록 조회 (인증 불필요).
  static String get onboardingTeamsUrl => '$apiBaseUrl/auth/onboarding/teams';

  /// 온보딩용 선수 목록 조회 (인증 불필요).
  /// [teamId] 를 주면 해당 팀 선수만 조회한다.
  static String onboardingPlayersUrl({required int year, int? teamId}) {
    final query = StringBuffer('year=$year');
    if (teamId != null) query.write('&teamId=$teamId');
    return '$apiBaseUrl/auth/onboarding/players?$query';
  }

  /// 온보딩 완료 — 로그인 사용자의 선호 리그·팀·선수 서버 저장 (인증 필요).
  static String get onboardingUrl => '$apiBaseUrl/auth/onboarding';

  /// 모바일 월별 캘린더 마킹용 조회 (인증 불필요).
  /// 날짜별 경기 수와 칩에 쓸 대진 정보를 한 번에 내려준다.
  /// [month] 형식은 'yyyy-MM' (예: '2026-04').
  /// [leagues] 는 같은 키(`league`)를 반복해 배열로 보낸다 (백엔드가 `List<String>` 로 받음).
  static String mobileScheduleCalendarUrl({
    required String month,
    List<String> leagues = const ['LCK'],
    List<int>? teamIds,
  }) {
    final query = StringBuffer('month=$month')
      ..write(_repeatedParam('league', leagues));
    if (teamIds != null && teamIds.isNotEmpty) {
      query.write(_repeatedParam('teamId', teamIds));
    }
    query.write(_utcOffsetParam);
    return '$apiBaseUrl/mobile/schedules/calendar?$query';
  }

  /// `league=ALL` 치환에 쓸 리그 코드 — 서버 목록을 못 받았을 때의 폴백.
  ///
  /// 평소에는 [allRealLeagueCodes] 가 `/mobile/schedules/filters` 로 받아 둔
  /// 최신 목록을 돌려준다. 이 상수는 첫 실행·오프라인처럼 아직 못 받은
  /// 상태에서만 쓰인다 — 비워 두면 그 상태에서 경기 조회 자체가 실패한다.
  ///
  /// **여기에 리그를 추가하는 것으로 대응을 끝내지 않는다.** 백엔드가 리그를
  /// 추가하면 서버 목록으로 자동으로 따라가는 게 정상 경로다(이 목록을 손으로
  /// 맞추다 ASIAN_GAMES·DEMACIA_CUP 을 빠뜨려 "그 리그만 있는 날 경기가 통째로
  /// 사라지는" 버그가 반복됐다).
  static const List<String> fallbackLeagueCodes = [
    'LCK',
    'LPL',
    'LEC',
    'LCS',
    'MSI',
    'WORLDS',
    'EWC',
    'FIRST_STAND',
    'KESPA',
    'CBLOL',
    'LCP',
    'ASIAN_GAMES',
    'DEMACIA_CUP',
  ];

  /// 서버에서 받아 둔 리그 코드 전체. null 이면 아직 못 받았다.
  static List<String>? _serverLeagueCodes;

  /// `league=ALL` 을 펼칠 실제 리그 코드 전체.
  /// 서버 목록이 있으면 그걸, 없으면 [fallbackLeagueCodes] 를 쓴다.
  static List<String> get allRealLeagueCodes =>
      _serverLeagueCodes ?? fallbackLeagueCodes;

  /// `/mobile/schedules/filters` 로 받은 리그 목록을 반영한다.
  /// 'ALL' 은 치환 대상이 아니므로 걸러 낸다. 빈 목록은 무시한다(폴백 유지).
  static void updateLeagueCodes(Iterable<String> codes) {
    final filtered = codes
        .where((c) => c.isNotEmpty && c != 'ALL')
        .toSet()
        .toList(growable: false);
    if (filtered.isEmpty) return;
    _serverLeagueCodes = filtered;
  }

  /// 테스트에서 상태를 되돌릴 때 쓴다.
  @visibleForTesting
  static void resetLeagueCodes() => _serverLeagueCodes = null;

  /// 모바일 선택 날짜의 경기 리스트 카드 조회 (인증 불필요).
  /// [date] 형식은 'yyyy-MM-dd' (예: '2026-04-01').
  /// [leagues] 는 같은 키(`league`)를 반복해 배열로 보낸다 (백엔드가 `List<String>` 로 받음).
  ///
  /// 이 엔드포인트는 캘린더 조회(`mobileScheduleCalendarUrl`)와 달리 일부 날짜에서
  /// `league=ALL` 자체를 400으로 거부하는 백엔드 버그가 있다(예: 2026-07-26·27).
  /// 그래서 [leagues] 가 'ALL' 하나뿐이면 실제 리그 코드 전체를 나열해 보낸다.
  static String mobileSchedulesUrl({
    required String date,
    List<String> leagues = const ['LCK'],
    List<int>? teamIds,
  }) {
    final effectiveLeagues = leagues.length == 1 && leagues.first == 'ALL'
        ? allRealLeagueCodes
        : leagues;
    final query = StringBuffer('date=$date')
      ..write(_repeatedParam('league', effectiveLeagues));
    if (teamIds != null && teamIds.isNotEmpty) {
      query.write(_repeatedParam('teamId', teamIds));
    }
    query.write(_utcOffsetParam);
    return '$apiBaseUrl/mobile/schedules?$query';
  }

  /// 기기 시간대의 UTC 오프셋(분). 일정 API 는 이 기준으로 날짜를 묶고 시각을
  /// 내려준다(없으면 KST). 해외 사용자가 경기 시각을 현지 시간으로 보게 한다.
  /// ponytail: 요청 시점 오프셋 하나만 보낸다 — 한 달 안에 서머타임이 바뀌면 경계 경기
  /// 하나가 1시간 어긋날 수 있다. 문제 되면 IANA 시간대 이름(네이티브 플러그인)으로 바꾼다.
  static String get _utcOffsetParam =>
      '&utcOffset=${DateTime.now().timeZoneOffset.inMinutes}';

  /// [key] 를 반복하는 쿼리 파라미터 조각을 만든다. 예: `&league=LCK&league=LEC`.
  static String _repeatedParam(String key, List<Object> values) {
    final buffer = StringBuffer();
    for (final value in values) {
      buffer.write('&$key=${Uri.encodeQueryComponent(value.toString())}');
    }
    return buffer.toString();
  }

  /// 모바일 경기 리스트 커서 페이지 조회 (인증 불필요).
  /// 단일 요청으로 최신 날짜부터 [size] 개씩 받는다. [cursor] 는 첫 페이지에서 생략.
  ///
  /// [from] (`yyyy-MM-dd`) 을 주면 그 날짜(기기 시간대 00:00) 이후 경기만, 과거→미래
  /// 오름차순으로 받는다. [cursor] 와 함께 주면 같은 오름차순 축에서 이어받는다.
  ///
  /// [around] (`yyyy-MM-dd`) 를 주면 그 날짜를 기준으로 과거 절반 + 미래 절반을
  /// 한 번에 받는다(진입용). [before] 는 응답의 `prevCursor` 를 그대로 넘겨
  /// 그보다 과거를 이어받는다(위로 스크롤용).
  ///
  /// [around] / [before] / [cursor] 는 서로 배타적이다 — 두 개 이상 함께 보내면
  /// 서버가 400 을 준다.
  ///
  /// `sort` 파라미터는 서버가 지원하지 않는다(보내도 무시되고 항상 최신→과거
  /// 순으로 내려온다) — 화면 표시 방향은 앱이 처리한다.
  static String matchesUrl({
    required String league,
    int size = 20,
    String? cursor,
    int? teamId,
    int? seasonYear,
    String? split,
    String? from,
    String? around,
    String? before,
  }) {
    final query = StringBuffer('league=$league&size=$size');
    if (cursor != null && cursor.isNotEmpty) {
      query.write('&cursor=${Uri.encodeQueryComponent(cursor)}');
    }
    if (teamId != null) query.write('&teamId=$teamId');
    if (seasonYear != null) query.write('&seasonYear=$seasonYear');
    if (split != null && split.isNotEmpty) query.write('&split=$split');
    if (from != null && from.isNotEmpty) query.write('&from=$from');
    if (around != null && around.isNotEmpty) query.write('&around=$around');
    if (before != null && before.isNotEmpty) {
      query.write('&before=${Uri.encodeQueryComponent(before)}');
    }
    query.write(_utcOffsetParam);
    return '$apiBaseUrl/mobile/matches?$query';
  }

  /// 모바일 일정/리스트 화면의 리그·팀 필터 옵션 조회 (인증 불필요).
  /// [league] 의 소속 팀 목록을 함께 내려준다.
  static String mobileScheduleFiltersUrl({String league = 'LCK'}) =>
      '$apiBaseUrl/mobile/schedules/filters?league=$league';

  /// 카테고리 트리(리그 > 시즌 > 팀) 조회 (인증 불필요).
  static String categoriesTreeUrl({required int year}) =>
      '$apiBaseUrl/categories/tree?year=$year';

  // ── 알림 잠자기 (인증 필요) ───────────────────────────────────────

  /// 알림 잠자기 설정 조회(GET) / 변경(PUT).
  static String get quietHoursUrl => '$apiBaseUrl/mobile/me/quiet-hours';

  // ── 선수 구독 (인증 필요) ─────────────────────────────────────────

  /// 내 구독 선수 목록 조회 / 선수 구독 추가(POST {playerId}).
  static String get playerSubscriptionsUrl =>
      '$apiBaseUrl/mobile/me/player-subscriptions';

  /// 선수 구독 해제 (DELETE).
  static String playerSubscriptionUrl(int playerId) =>
      '$apiBaseUrl/mobile/me/player-subscriptions/$playerId';

  /// 구독 가능한 2026 LCK 선수 검색 (페이지네이션).
  static String availablePlayersUrl({
    String? query,
    int? teamId,
    int page = 0,
    int size = 20,
  }) {
    final q = StringBuffer('page=$page&size=$size');
    if (query != null && query.isNotEmpty) {
      q.write('&query=${Uri.encodeQueryComponent(query)}');
    }
    if (teamId != null) q.write('&teamId=$teamId');
    return '$apiBaseUrl/mobile/me/player-subscriptions/available-players?$q';
  }

  // ── 팀 알림 구독 (인증 필요) ───────────────────────────────────────

  /// 내 팀 알림 구독 목록 조회 / 팀 알림 구독 추가(POST {teamId}).
  static String get teamNotificationsUrl =>
      '$apiBaseUrl/mobile/me/notification-subscriptions';

  /// 팀별 알림 설정 변경(PUT) / 팀 알림 구독 삭제(DELETE).
  static String teamNotificationUrl(int teamId) =>
      '$apiBaseUrl/mobile/me/notification-subscriptions/$teamId';

  /// 구독 가능한 LCK 팀 목록 조회.
  static String get availableTeamsUrl =>
      '$apiBaseUrl/mobile/me/notification-subscriptions/available-teams';

  // ── 경기 예약 구독 (인증 필요) ─────────────────────────────────────

  /// 내 경기 예약 구독 목록 조회(GET, matchId 배열) / 구독 추가(POST {matchId}).
  static String get matchSubscriptionsUrl =>
      '$apiBaseUrl/mobile/me/match-subscriptions';

  /// 경기 예약 구독 해제(DELETE).
  static String matchSubscriptionUrl(String matchId) =>
      '$apiBaseUrl/mobile/me/match-subscriptions/$matchId';

  // ── 마이구독 알림 피드 (인증 필요) ────────────────────────────────

  /// 받은 알림 리스트 (type·group 필터·페이징). 미지정 시 전체.
  /// group(예: 'COMMUNITY')이 있으면 unreadCount 도 그 묶음 기준으로 내려온다.
  static String notificationsUrl({
    String? type,
    String? group,
    int page = 0,
    int size = 20,
  }) {
    final params = <String, String>{'page': '$page', 'size': '$size'};
    if (type != null) params['type'] = type;
    if (group != null) params['group'] = group;
    final query = params.entries
        .map((e) => '${e.key}=${Uri.encodeQueryComponent(e.value)}')
        .join('&');
    return '$apiBaseUrl/mobile/me/notifications?$query';
  }

  /// 알림 전체 읽음 처리(POST). group 이 있으면 그 묶음만.
  static String notificationsReadAllUrl({String? group}) =>
      '$apiBaseUrl/mobile/me/notifications/read'
      '${group != null ? '?group=$group' : ''}';

  /// 알림 단건 읽음 처리(POST).
  static String notificationReadUrl(int id) =>
      '$apiBaseUrl/mobile/me/notifications/$id/read';

  /// 알림 단건 삭제(DELETE).
  static String notificationDeleteUrl(int id) =>
      '$apiBaseUrl/mobile/me/notifications/$id';

  /// 알림 전체 삭제(DELETE).
  static String get notificationsDeleteAllUrl =>
      '$apiBaseUrl/mobile/me/notifications';

  // ── 선수 평점 (인증 필요) ─────────────────────────────────────────

  /// 세트(게임) 전체 선수 평점 목록.
  static String gameRatingsUrl(String gameId, {String teamSide = 'ALL'}) =>
      '$apiBaseUrl/mobile/live/games/$gameId/ratings?teamSide=$teamSide';

  /// 선수 평점 상세 + 리뷰 (페이지네이션).
  static String playerRatingUrl(
    String gameId,
    int participantId, {
    int page = 0,
    int size = 20,
  }) =>
      '$apiBaseUrl/mobile/live/games/$gameId/participants/$participantId/ratings'
      '?page=$page&size=$size';

  /// 내 평가 작성·수정(PUT) / 삭제(DELETE).
  static String myRatingUrl(String gameId, int participantId) =>
      '$apiBaseUrl/mobile/live/games/$gameId/participants/$participantId/my-rating';

  /// 내가 작성한 평가 전체 목록 (페이지네이션, 인증 필요).
  static String myRatingsUrl({int page = 0, int size = 20}) =>
      '$apiBaseUrl/mobile/me/ratings?page=$page&size=$size';

  // ── 경기 상세: 세트(게임)·챔피언 픽·라이브 이벤트 (인증 불필요) ──────────

  /// 단일 경기 정보 조회 (인증 불필요).
  static String matchUrl(String matchId) =>
      '$apiBaseUrl/mobile/matches/$matchId';

  /// 경기(matchId)의 세트별 게임 목록 조회. 세트 순서 → gameId 해석에 쓴다.
  static String matchGamesUrl(String matchId) =>
      '$apiBaseUrl/mobile/matches/$matchId/games';

  /// 세트(게임)의 챔피언 밴·픽 조회.
  static String gameChampionsUrl(String gameId) =>
      '$apiBaseUrl/mobile/live/games/$gameId/champions';

  /// 세트(게임)의 라이브 이벤트(킬·오브젝트) 조회. (최신순)
  static String gameEventsUrl(String gameId) =>
      '$apiBaseUrl/mobile/live/games/$gameId/events';

  // ── 공지사항 (인증 불필요) ─────────────────────────────────────────

  /// 공지사항 목록 (발행분만, 고정 공지 먼저, 최신순).
  static String noticesUrl({int page = 0, int size = 20}) =>
      '$apiBaseUrl/notices?page=$page&size=$size';

  /// 앱 전용 고정 페이지 1건(예: slug=`ad-guide` 광고 안내). 공지 목록·띠배너에는
  /// 나오지 않는다. 발행분만, 없거나 임시저장이면 404.
  static String noticePageUrl(String slug) =>
      '$apiBaseUrl/notices/by-slug/$slug';

  /// 공지 조회수 +1 (POST, 본문 없음, 204). 목록 응답에 본문이 함께 오므로
  /// 상세 조회 요청이 없다 — 앱이 상세를 열 때 직접 알려줘야 조회수가 쌓인다.
  static String noticeViewUrl(int id) => '$apiBaseUrl/notices/$id/view';

  /// 캘린더 상단 띠배너용 공지 1건 (`promote_until > now`인 최신 발행 공지).
  /// 없으면 204.
  static String get promotedNoticeUrl => '$apiBaseUrl/notices/promoted';

  /// 노출 중인 광고 배너 목록 (공개). 위치별 첫 건을 앱이 쓴다.
  static String get adsUrl => '$apiBaseUrl/ads';

  // ── Live Activity 푸시 토큰 (인증 필요) ──────────────────────────────

  /// 실시간 경기 카드 푸시 토큰 등록(POST {matchId, pushToken}).
  /// 카드 하나에 붙는 토큰이라 카드를 띄울 때마다 새로 발급된다.
  static String get liveActivitiesUrl =>
      '$apiBaseUrl/mobile/me/live-activities';

  /// push-to-start 토큰 등록(POST {pushToken}).
  ///
  /// [liveActivitiesUrl] 과 달리 앱 단위 토큰이라 카드가 없어도 존재한다.
  /// 서버는 이 토큰이 있어야 앱이 안 떠 있는 상태에서 카드를 새로 만들 수 있다.
  static String get liveActivityStartTokenUrl =>
      '$apiBaseUrl/mobile/me/live-activities/start-token';

  // ── FCM 기기 토큰 (인증 필요) ──────────────────────────────────────

  /// FCM 토큰 등록·갱신 (POST {fcmToken, platform}).
  static String get devicesUrl => '$apiBaseUrl/mobile/me/devices';

  /// 현재 기기 비활성화 (DELETE).
  static String deviceUrl(String deviceId) =>
      '$apiBaseUrl/mobile/me/devices/$deviceId';

  // ── 커뮤니티 (읽기는 비로그인 허용, 쓰기는 인증 필요) ────────────────

  /// 게시글 목록. [boardTeamId] 생략 = 전체 게시판, 값 = 그 팀 게시판.
  /// [size] 기본 20, 최대 50. [sort]는 'hot' 또는 'latest', null이면 쿼리에 붙이지 않는다.
  static String communityPostsUrl({
    int? boardTeamId,
    int? cursor,
    int size = 20,
    String? sort,
  }) {
    final query = StringBuffer('size=$size');
    if (boardTeamId != null) query.write('&boardTeamId=$boardTeamId');
    if (cursor != null) query.write('&cursor=$cursor');
    if (sort != null) query.write('&sort=$sort');
    return '$apiBaseUrl/mobile/community/posts?$query';
  }

  /// 글 검색(GET). q 는 2~50자 — 그 밖이면 서버가 400 을 준다.
  static String communitySearchUrl({
    required String q,
    int? cursor,
    int size = 20,
  }) {
    final query = StringBuffer('q=${Uri.encodeQueryComponent(q)}&size=$size');
    if (cursor != null) query.write('&cursor=$cursor');
    return '$apiBaseUrl/mobile/community/posts/search?$query';
  }

  /// 게시글 작성(POST).
  static String get communityCreatePostUrl =>
      '$apiBaseUrl/mobile/community/posts';

  /// 링크 프리뷰(GET, 인증 필수) — OG 스냅샷. 작성 중 링크 카드용.
  static String communityLinkPreviewUrl(String url) =>
      '$apiBaseUrl/mobile/community/link-preview'
      '?url=${Uri.encodeQueryComponent(url)}';

  /// 게시글 상세(GET) / 수정(PUT) / 삭제(DELETE).
  static String communityPostUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId';

  /// 투표(POST) — 단일 선택, 변경 불가.
  static String communityPollVoteUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/poll/vote';

  /// 조회수 +1(POST).
  static String communityPostViewUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/view';

  /// 추천 토글(POST).
  static String communityPostLikeUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/like';

  /// 스크랩 토글(POST).
  static String communityPostScrapUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/scrap';

  /// 이 글 알림 켬/끔 토글(POST). 끄면 이 글의 댓글·답글 알림이 안 온다.
  static String communityPostNotificationUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/notification';

  /// 댓글 목록(GET, 오래된 순). [size] 기본 50, 최대 100.
  static String communityCommentsUrl(int postId, {int? cursor, int size = 50}) {
    final query = StringBuffer('size=$size');
    if (cursor != null) query.write('&cursor=$cursor');
    return '$apiBaseUrl/mobile/community/posts/$postId/comments?$query';
  }

  /// 댓글 작성(POST).
  static String communityCreateCommentUrl(int postId) =>
      '$apiBaseUrl/mobile/community/posts/$postId/comments';

  /// 댓글 삭제(DELETE).
  static String communityCommentUrl(int commentId) =>
      '$apiBaseUrl/mobile/community/comments/$commentId';

  /// 댓글 추천 토글(POST).
  static String communityCommentLikeUrl(int commentId) =>
      '$apiBaseUrl/mobile/community/comments/$commentId/like';

  /// 신고 등록(POST).
  static String get communityReportsUrl =>
      '$apiBaseUrl/mobile/community/reports';

  /// 차단(POST).
  static String get communityBlocksUrl => '$apiBaseUrl/mobile/community/blocks';

  /// 차단 해제(DELETE).
  static String communityBlockUrl(int memberId) =>
      '$apiBaseUrl/mobile/community/blocks/$memberId';

  static String _meCommunityUrl(String path, {int? cursor, int size = 20}) {
    final query = StringBuffer('size=$size');
    if (cursor != null) query.write('&cursor=$cursor');
    return '$apiBaseUrl/mobile/me/community/$path?$query';
  }

  /// 내 스크랩 목록(GET, 최신순, 커서 = scrapId).
  static String meCommunityScrapsUrl({int? cursor, int size = 20}) =>
      _meCommunityUrl('scraps', cursor: cursor, size: size);

  /// 내가 쓴 글 목록(GET, 최신순, 커서 = 글 id).
  static String meCommunityPostsUrl({int? cursor, int size = 20}) =>
      _meCommunityUrl('posts', cursor: cursor, size: size);

  /// 좋아요한 글 목록(GET, 최신순, 커서 = likeId).
  static String meCommunityLikesUrl({int? cursor, int size = 20}) =>
      _meCommunityUrl('likes', cursor: cursor, size: size);

  /// 내가 쓴 댓글 목록(GET, 최신순, 커서 = 댓글 id).
  static String meCommunityCommentsUrl({int? cursor, int size = 20}) =>
      _meCommunityUrl('comments', cursor: cursor, size: size);

  /// 커뮤니티 사진 Cloudinary 서명 업로드용 파라미터 발급(POST, 인증 필요).
  /// [profileImageSignatureUrl]과 달리 이미지 1장마다 새 publicId가 발급된다.
  static String get communityImageSignatureUrl =>
      '$apiBaseUrl/auth/me/community-image/signature';

  // ── 약관·정책 (웹 문서) ─────────────────────────────────────────────

  /// 약관·정책 문서가 사는 서비스 도메인. [host] 는 API 서버(`api.nar.kr`) 라
  /// 사람이 읽는 문서를 걸 자리가 아니다.
  static const String webHost = 'https://nar.kr';

  /// 이용약관. **문서 자체는 다른 곳(노션 등)에 있어도 앱은 항상 우리 도메인을
  /// 가리킨다.** 앱에 외부 서비스 URL 을 직접 박으면 그쪽 주소가 바뀔 때
  /// 링크가 죽고, 고치려면 앱을 다시 심사받아야 한다. 도메인을 앞에 두면
  /// 리다이렉트 대상만 갈아끼우면 된다.
  /// 웹뷰가 여는 웹앱의 오리진.
  ///
  /// 호스팅이 아직 안 정해져 빌드 때 넘긴다(미지정이면 [webHost]).
  /// 로컬 개발은 `--dart-define=WEBVIEW_HOST=http://localhost:3000`.
  static const String webViewHost = String.fromEnvironment(
    'WEBVIEW_HOST',
    defaultValue: webHost,
  );

  static const String termsUrl = '$webHost/terms';

  /// 개인정보처리방침. [termsUrl] 과 같은 이유로 우리 도메인을 쓴다.
  static const String privacyUrl = '$webHost/privacy';

  /// 로그아웃 — Refresh Token 폐기. [deviceId] 전달 시 해당 FCM 기기도 비활성화.
  static String logoutUrl({String? deviceId}) {
    final base = '$apiBaseUrl/auth/logout';
    return deviceId == null ? base : '$base?deviceId=$deviceId';
  }

  // ── 순위표 (인증 불필요) ─────────────────────────────────────────

  /// 리그 순위표 조회. 현재 서버는 LCK만 준다.
  static String standingsUrl({required String league}) =>
      '$apiBaseUrl/standings?league=${Uri.encodeQueryComponent(league)}';

  // ── 유튜브 쇼츠 (인증 불필요) ───────────────────────────────────────

  /// 쇼츠 목록. 백엔드 `YoutubeController`의 `GET /api/story/videos`
  /// (nar-back-repo에서 확인; `/api/videos`는 없다).
  /// [sort] 는 'latest'(기본) | 'views' | 'likes' — 그 외 값('popular' 등)은
  /// 서버가 에러 없이 latest로 처리한다. 응답은 Spring `Page` (`content` 래퍼).
  static String shortsUrl({
    String sort = 'latest',
    int size = 20,
    int page = 0,
    String? teamCode,
  }) {
    final team = teamCode == null || teamCode.isEmpty
        ? ''
        : '&teamCode=${Uri.encodeQueryComponent(teamCode)}';
    return '$apiBaseUrl/story/videos?category=shorts&sort=$sort&size=$size&page=$page$team';
  }

  // ── 홈 (솔랭·뉴스) ───────────────────────────────────────────────────

  /// 구독 선수 솔랭 상태 (로그인 필수). `live`·`finished` 두 목록을 준다.
  static String get soloRankUrl => '$apiBaseUrl/mobile/me/solo-rank';

  /// 월즈 솔랭 (로그인 필수). 월즈 부트캠프 계정이 등록된 선수 전체의
  /// `players`(구독 여부 포함)·`live`·`finished`.
  static String get worldsSoloRankUrl =>
      '$apiBaseUrl/mobile/me/solo-rank/worlds';

  /// 솔랭 응원 전송 (POST, 로그인 필수). body `{"count": 1..30}`.
  static String soloRankCheerUrl(int playerId) =>
      '$apiBaseUrl/mobile/solo-rank/players/$playerId/cheers';

  /// 선수 페이지 헤더·다음 경기·지표 (비로그인 가능, 로그인 시 개인화 필드).
  static String playerUrl(int playerId) =>
      '$apiBaseUrl/mobile/players/$playerId';

  /// 선수 페이지 월즈 탭.
  static String playerWorldsUrl(int playerId) =>
      '$apiBaseUrl/mobile/players/$playerId/worlds';

  /// 선수 페이지 월즈 한줄평 전체(최신순, 페이지).
  static String playerWorldsReviewsUrl(
    int playerId, {
    required int page,
    int size = 20,
  }) =>
      '$apiBaseUrl/mobile/players/$playerId/worlds/reviews?page=$page&size=$size';

  /// 선수 페이지 솔랭 탭.
  static String playerSoloRankUrl(int playerId) =>
      '$apiBaseUrl/mobile/players/$playerId/solo-rank';

  /// 홈 뉴스 최신 TOP 5 (인증 불필요). nar.kr 웹과 같은 API.
  static String get homeNewsUrl => '$apiBaseUrl/home/news';

  /// 최근 한줄평 목록 (인증 불필요, 로그인이면 차단 회원 평가를 뺀다).
  static String recentRatingsUrl({int size = 20}) =>
      '$apiBaseUrl/mobile/ratings/recent?size=$size';
}
