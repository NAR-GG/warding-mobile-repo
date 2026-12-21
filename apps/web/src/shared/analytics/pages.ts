import { ANALYTICS_PAGE as P, type AnalyticsPageName } from '@/shared/bridge';

export const PAGE_ROUTES: readonly (readonly [string, AnalyticsPageName])[] = [
  ['/', P.home],
  ['/home', P.home],
  ['/schedule', P.schedule],
  ['/match/:id', P.matchDetail],
  ['/community', P.community],
  ['/community/search', P.communitySearch],
  ['/community/write', P.postWrite],
  ['/community/post/:id', P.postDetail],
  ['/my-activity/:tab', P.myCommunityActivity],
  ['/notice', P.notice],
  ['/notice/:id', P.noticeDetail],
  ['/ad-guide', P.adGuide],
  ['/ads/draft', P.adDraft],
  ['/my-review', P.myReview],
  ['/rating/:gameId/:participantId', P.playerRating],
  ['/notifications', P.notification],
  ['/account-setting', P.accountSetting],
  ['/withdraw', P.withdraw],
  ['/profile-edit', P.profileEdit],
  ['/calendar-setting', P.calendarSetting],
  ['/match-list-setting', P.matchListSetting],
  ['/cheer-ad', P.cheerAd],
  ['/my-subscription-setting', P.mySubscriptionSetting],
  ['/notification-settings', P.notificationSettings],
  ['/subscription-settings', P.subscriptionSettings],
  ['/player/:id', P.playerDetail],
  ['/my-players', P.myPlayers],
  ['/my-player', P.myPlayer],
  ['/subscription-feed', P.subscription],
  ['/mypage', P.mypage],
];

const COMPILED = PAGE_ROUTES.map(([pattern, page]) => ({
  page,
  re: new RegExp(`^${pattern.replace(/:[A-Za-z]+/g, '[^/]+')}/?$`),
}));

export function pageOfPath(pathname: string): AnalyticsPageName | null {
  return COMPILED.find((c) => c.re.test(pathname))?.page ?? null;
}
