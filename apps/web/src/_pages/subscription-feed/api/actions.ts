'use server';

import {
  deleteAllNotifications,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from 'warding-api/server';
import type { NotificationPage } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

import { FEED_PAGE_SIZE } from '../lib/feed';

/** 다음 페이지. 실패하면 null — 이미 받은 목록은 그대로 두고 다음 스크롤에 재시도한다. */
export async function loadFeedPage(page: number): Promise<NotificationPage | null> {
  const token = await readAuthToken();
  if (token === null) return null;
  const r = await fetchNotifications(
    { page, size: FEED_PAGE_SIZE },
    { token, cache: 'no-store' },
  );
  return r.ok ? r.value : null;
}

/** 당겨서 새로고침·복귀 시 처음부터 다시. */
export async function reloadFeed(): Promise<NotificationPage | null> {
  return loadFeedPage(0);
}

/** 단건 읽음. 실패해도 화면은 그대로 둔다(Dart 도 결과를 보지 않는다). */
export async function markFeedRead(id: number): Promise<void> {
  const token = await readAuthToken();
  if (token === null) return;
  await markNotificationRead(id, { token });
}

/** 단건 삭제. 실패하면 호출부가 항목을 되살린다. */
export async function removeFeedNotification(id: number): Promise<boolean> {
  const token = await readAuthToken();
  if (token === null) return false;
  return (await deleteNotification(id, { token })).ok;
}

/** 전체 삭제('비우기'). 요청 모양은 Dart 에서 옮겼고 서버에 쏴 보지 않았다. */
export async function clearFeed(): Promise<boolean> {
  const token = await readAuthToken();
  if (token === null) return false;
  return (await deleteAllNotifications({ token })).ok;
}

/**
 * 화면을 나갈 때 전부 읽음으로 넘긴다 — 홈 벨 배지가 남아 있을 이유가 없다.
 * 마이구독은 group 없이 전체 범위다. 실패는 조용히 넘긴다.
 */
export async function markFeedAllReadOnExit(): Promise<void> {
  const token = await readAuthToken();
  if (token === null) return;
  await markAllNotificationsRead({}, { token });
}
