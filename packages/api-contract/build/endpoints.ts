// GENERATED — packages/api-contract/build.mjs 가 만든다. 직접 고치지 않는다.
// 값을 바꾸려면 packages/api-contract/source/endpoints.json 을 고치고 `pnpm api-contract:build`.

export const endpoints = {
  ads: (): string => `/ads`,
  authMe: (): string => `/auth/me`,
  onboardingTeams: (): string => `/auth/onboarding/teams`,
  scheduleCalendar: (p: { month: string; leagues: readonly string[]; teamIds?: readonly number[] | null | undefined; utcOffset: number }): string => {
    const parts = [
      `month=${encodeURIComponent(p.month)}`,
      ...p.leagues.map((v) => `league=${encodeURIComponent(v)}`),
      ...(p.teamIds ?? []).map((v) => `teamId=${String(v)}`),
      `utcOffset=${String(p.utcOffset)}`,
    ];
    return `/mobile/schedules/calendar?${parts.join('&')}`;
  },
  schedules: (p: { date: string; leagues: readonly string[]; teamIds?: readonly number[] | null | undefined; utcOffset: number }): string => {
    const parts = [
      `date=${encodeURIComponent(p.date)}`,
      ...p.leagues.map((v) => `league=${encodeURIComponent(v)}`),
      ...(p.teamIds ?? []).map((v) => `teamId=${String(v)}`),
      `utcOffset=${String(p.utcOffset)}`,
    ];
    return `/mobile/schedules?${parts.join('&')}`;
  },
  scheduleFilters: (p: { league?: string | null | undefined } = {}): string => {
    const parts = [
      `league=${encodeURIComponent((p.league ?? 'LCK'))}`,
    ];
    return `/mobile/schedules/filters?${parts.join('&')}`;
  },
  matches: (p: { league: string; size?: number | null | undefined; cursor?: string | null | undefined; teamId?: number | null | undefined; seasonYear?: number | null | undefined; split?: string | null | undefined; from?: string | null | undefined; around?: string | null | undefined; before?: string | null | undefined; utcOffset: number }): string => {
    const parts = [
      `league=${encodeURIComponent(p.league)}`,
      `size=${String((p.size ?? 20))}`,
      ...(p.cursor ? [`cursor=${encodeURIComponent(p.cursor)}`] : []),
      ...(p.teamId != null ? [`teamId=${String(p.teamId)}`] : []),
      ...(p.seasonYear != null ? [`seasonYear=${String(p.seasonYear)}`] : []),
      ...(p.split ? [`split=${encodeURIComponent(p.split)}`] : []),
      ...(p.from ? [`from=${encodeURIComponent(p.from)}`] : []),
      ...(p.around ? [`around=${encodeURIComponent(p.around)}`] : []),
      ...(p.before ? [`before=${encodeURIComponent(p.before)}`] : []),
      `utcOffset=${String(p.utcOffset)}`,
    ];
    return `/mobile/matches?${parts.join('&')}`;
  },
  matchById: (p: { matchId: string }): string => `/mobile/matches/${encodeURIComponent(p.matchId)}`,
  matchGames: (p: { matchId: string }): string => `/mobile/matches/${encodeURIComponent(p.matchId)}/games`,
  gameChampions: (p: { gameId: string }): string => `/mobile/live/games/${encodeURIComponent(p.gameId)}/champions`,
  gameEvents: (p: { gameId: string }): string => `/mobile/live/games/${encodeURIComponent(p.gameId)}/events`,
  notices: (p: { page?: number | null | undefined; size?: number | null | undefined } = {}): string => {
    const parts = [
      `page=${String((p.page ?? 0))}`,
      `size=${String((p.size ?? 20))}`,
    ];
    return `/notices?${parts.join('&')}`;
  },
  noticeBySlug: (p: { slug: string }): string => `/notices/by-slug/${encodeURIComponent(p.slug)}`,
  noticesPromoted: (): string => `/notices/promoted`,
  notifications: (p: { page?: number | null | undefined; size?: number | null | undefined; type?: string | null | undefined; group?: string | null | undefined } = {}): string => {
    const parts = [
      `page=${String((p.page ?? 0))}`,
      `size=${String((p.size ?? 20))}`,
      ...(p.type ? [`type=${encodeURIComponent(p.type)}`] : []),
      ...(p.group ? [`group=${encodeURIComponent(p.group)}`] : []),
    ];
    return `/mobile/me/notifications?${parts.join('&')}`;
  },
  notificationsReadAll: (p: { group?: string | null | undefined } = {}): string => {
    const parts = [
      ...(p.group ? [`group=${encodeURIComponent(p.group)}`] : []),
    ];
    return parts.length === 0 ? `/mobile/me/notifications/read` : `/mobile/me/notifications/read?${parts.join('&')}`;
  },
  notificationRead: (p: { id: number }): string => `/mobile/me/notifications/${String(p.id)}/read`,
  notificationDelete: (p: { id: number }): string => `/mobile/me/notifications/${String(p.id)}`,
  notificationsDeleteAll: (): string => `/mobile/me/notifications`,
  playerSubscriptions: (): string => `/mobile/me/player-subscriptions`,
  playerSubscription: (p: { playerId: number }): string => `/mobile/me/player-subscriptions/${String(p.playerId)}`,
  availablePlayers: (p: { page?: number | null | undefined; size?: number | null | undefined; query?: string | null | undefined; teamId?: number | null | undefined } = {}): string => {
    const parts = [
      `page=${String((p.page ?? 0))}`,
      ...(p.size != null ? [`size=${String(p.size)}`] : []),
      ...(p.query ? [`query=${encodeURIComponent(p.query)}`] : []),
      ...(p.teamId != null ? [`teamId=${String(p.teamId)}`] : []),
    ];
    return `/mobile/me/player-subscriptions/available-players?${parts.join('&')}`;
  },
  shorts: (p: { sort?: string | null | undefined; size?: number | null | undefined; page?: number | null | undefined; teamCode?: string | null | undefined } = {}): string => {
    const parts = [
      'category=shorts',
      `sort=${encodeURIComponent((p.sort ?? 'latest'))}`,
      `size=${String((p.size ?? 20))}`,
      `page=${String((p.page ?? 0))}`,
      ...(p.teamCode ? [`teamCode=${encodeURIComponent(p.teamCode)}`] : []),
    ];
    return `/story/videos?${parts.join('&')}`;
  },
} as const;
