'use server';

import {
  API_HOST,
  deletePlayerCheerMessage,
  fetchPlayerCheerMessages,
  likePlayerCheerMessage,
  postPlayerCheerMessage,
  sendPlayerAlwaysCheer,
  unlikePlayerCheerMessage,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { toCheerMessages, toRankRows } from '../lib/cheer/map';
import { CHEER_BATCH_MAX, validateMessage } from '../lib/cheer/rules';
import type { CheerMessage, CheerRankRow } from '../lib/cheer/types';
import { toCheerWrite, type CheerWrite } from '../lib/cheer/writeResult';
import { CHEER_PAGE_SIZE } from './cheerLoad';

// 응원 탭 쓰기·더 보기. **서버 액션은 누구나 부를 수 있는 공개 엔드포인트다** — 클라이언트가 보낸 값을
// 믿지 않고(id 는 양의 정수, 개수·길이는 범위) 토큰은 쿠키에서 서버가 읽는다. 검증에 걸리면 서버로 보내지 않는다.

export type CheerPage = { messages: CheerMessage[]; total: number; nextCursor: number | null };

const validId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/**
 * 상시 응원 `count` 개(1~30)를 한 번에 보낸다 — 화면이 연타를 모아 부른다. 갱신된 이번 주 합계·랭킹을 돌려준다.
 * 429(속도 제한)는 `rateLimited`.
 */
export async function sendCheerAction(
  playerId: number,
  count: number,
): Promise<CheerWrite<{ weeklyCount: number; ranking: CheerRankRow[] }>> {
  if (!validId(playerId) || !Number.isInteger(count) || count < 1 || count > CHEER_BATCH_MAX) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await sendPlayerAlwaysCheer(playerId, count, { token });
  return toCheerWrite(r, (s) => ({ weeklyCount: s.weekTotal, ranking: toRankRows(s) }));
}

/** 한마디 첫 페이지(최신순) — 글을 쓴 직후 서버가 정한 id·시각으로 목록을 다시 받는 데도 쓴다. */
async function firstPage(playerId: number, token: string | null): Promise<CheerPage | null> {
  const r = await fetchPlayerCheerMessages(
    playerId,
    { size: CHEER_PAGE_SIZE },
    token === null ? { revalidate: 0 } : { token, cache: 'no-store' },
  );
  return r.ok ? { messages: toCheerMessages(r.value, API_HOST), total: r.value.total, nextCursor: r.value.nextCursor } : null;
}

/**
 * 한마디 쓰기(1~40자). 성공하면 첫 페이지를 다시 받아 돌려준다 — 새 글의 id·시각·프로필은 서버가 정한 값을
 * 써야 하고(쓰기 응답이 id 만 주는지 스펙에 형태가 없다), 그래야 바로 삭제·공감이 된다. 다시 받기가 실패하면
 * `null` 이고 화면은 글이 올라간 것만 알린다. 편집 차단 회원은 `blocked`.
 */
export async function postCheerMessageAction(playerId: number, text: string): Promise<CheerWrite<CheerPage | null>> {
  if (!validId(playerId) || typeof text !== 'string') return { kind: 'failed' };
  const checked = validateMessage(text);
  if (!checked.ok) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const posted = await postPlayerCheerMessage(playerId, checked.text, { token });
  if (!posted.ok) return toCheerWrite(posted, () => null);
  return { kind: 'ok', value: await firstPage(playerId, token) };
}

/** 내 한마디 삭제. */
export async function deleteCheerMessageAction(playerId: number, messageId: number): Promise<CheerWrite> {
  if (!validId(playerId) || !validId(messageId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return toCheerWrite(await deletePlayerCheerMessage(playerId, messageId, { token }), () => undefined);
}

/** 공감 켜기·끄기(멱등). 서버가 센 바뀐 공감 수를 돌려준다(응답에 없으면 null). */
export async function setCheerLikeAction(
  playerId: number,
  messageId: number,
  liked: boolean,
): Promise<CheerWrite<number | null>> {
  if (!validId(playerId) || !validId(messageId) || typeof liked !== 'boolean') return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = liked
    ? await likePlayerCheerMessage(playerId, messageId, { token })
    : await unlikePlayerCheerMessage(playerId, messageId, { token });
  return toCheerWrite(r, (n) => n);
}

/** 한마디 다음 페이지. 비회원도 읽을 수 있다. */
export async function loadMoreCheerMessagesAction(playerId: number, cursor: number): Promise<CheerWrite<CheerPage>> {
  if (!validId(playerId) || !validId(cursor)) return { kind: 'failed' };
  const token = await readAuthToken();
  const r = await fetchPlayerCheerMessages(
    playerId,
    { cursor, size: CHEER_PAGE_SIZE },
    token === null ? { revalidate: 0 } : { token, cache: 'no-store' },
  );
  return toCheerWrite(r, (p) => ({ messages: toCheerMessages(p, API_HOST), total: p.total, nextCursor: p.nextCursor }));
}
