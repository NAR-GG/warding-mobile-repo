import { fetchMyPlayerSubscriptions, fetchNotifications } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { FEED_PAGE_SIZE } from '../lib/feed';
import { LoginButton } from './LoginButton';
import { SubscriptionFeedHeader } from './SubscriptionFeedHeader';
import { SubscriptionFeedView } from './SubscriptionFeedView';

/**
 * 마이 구독 탭 — 스물세 번째 웹뷰 전환 화면.
 *
 * **로그인 필수다**(알림 API 무인증 401). 비회원은 네이티브 `GuestLockOverlay`
 * 처럼 흐리게 덮지 않고 안내 문구와 로그인 버튼만 둔다 — 버튼은 새 브리지 없이
 * 기존 `navigate('login')`(Stage A)을 쓴다.
 *
 * **캐시하지 않는다** — 읽음 상태가 바로 바뀌고 사용자마다 다르다.
 * 알림 권한 안내 배너는 OS 권한이라 웹이 알 수 없어 옮기지 않았다(네이티브
 * 화면에 남는다 — 아래 보고 참고).
 */
export async function SubscriptionFeedPage() {
  const token = await readAuthToken();
  if (token === null) {
    return (
      <>
        <SubscriptionFeedHeader />
        <p className="sf-empty">로그인 후 사용 가능</p>
        <LoginButton />
      </>
    );
  }

  const options = { token, cache: 'no-store' as const };
  const [feed, subs] = await Promise.all([
    fetchNotifications({ page: 0, size: FEED_PAGE_SIZE }, options),
    fetchMyPlayerSubscriptions(options),
  ]);

  if (!feed.ok) {
    const message =
      feed.failure.kind === 'unauthorized'
        ? '로그인이 필요합니다'
        : '알림을 불러오지 못했습니다.';
    return (
      <>
        <SubscriptionFeedHeader />
        <p className="sf-empty">{message}</p>
      </>
    );
  }

  // 선수 목록은 필터 시트에만 쓰므로 실패하면 빈 목록으로 둔다.
  const players = subs.ok ? subs.value.map((p) => p.playerName) : [];

  return <SubscriptionFeedView initial={feed.value} players={players} />;
}
