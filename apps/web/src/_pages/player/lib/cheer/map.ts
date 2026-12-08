import type { PlayerCheerMessage, PlayerCheerMessagePage, PlayerCheerSummary } from 'warding-api';

import { resolveImageUrl } from '@/shared/lib';

import type { CheerData, CheerMessage, CheerRankRow } from './types';

/**
 * 응원 랭킹 → 화면 줄. 서버는 상위 3명과 내 순위(`me`)를 따로 준다 — 내가 3위 안이면 `me` 가 상위 목록에도
 * 들어 있어 **같은 사람이 두 줄이 되지 않게** 멤버 id 로 걸러 한 줄만 둔다. 3위 밖이면 마지막에 내 줄을 붙인다.
 */
export function toRankRows(summary: Pick<PlayerCheerSummary, 'ranking' | 'me'>): CheerRankRow[] {
  const meId = summary.me?.memberId ?? null;
  const rows: CheerRankRow[] = summary.ranking.map((r) => ({
    rank: r.rank,
    nickname: r.memberName,
    count: r.count,
    mine: meId !== null && r.memberId === meId,
  }));
  const me = summary.me;
  if (me !== null && !rows.some((r) => r.mine)) {
    rows.push({ rank: me.rank, nickname: me.memberName, count: me.count, mine: true });
  }
  return rows;
}

export function toCheerMessage(m: PlayerCheerMessage, host: string): CheerMessage {
  return {
    id: m.id,
    nickname: m.memberName,
    avatarUrl: resolveImageUrl(m.memberProfileImageUrl, host),
    text: m.body,
    createdAt: m.createdAt === null ? null : m.createdAt.toISOString(),
    likes: m.likeCount,
    liked: m.likedByMe,
    mine: m.mine,
  };
}

export function toCheerMessages(page: PlayerCheerMessagePage, host: string): CheerMessage[] {
  return page.items.filter((m) => m.id > 0).map((m) => toCheerMessage(m, host));
}

export function toCheerData(summary: PlayerCheerSummary, page: PlayerCheerMessagePage | null, host: string): CheerData {
  return {
    weeklyCount: summary.weekTotal,
    ranking: toRankRows(summary),
    messages: page === null ? [] : toCheerMessages(page, host),
    messageTotal: page === null ? 0 : page.total,
    nextCursor: page === null ? null : page.nextCursor,
  };
}

/** 목록에 다음 페이지를 이어 붙인다 — 같은 id 는 한 번만(새 글이 밀려 한 건이 겹칠 수 있다). */
export function appendMessages(prev: readonly CheerMessage[], next: readonly CheerMessage[]): CheerMessage[] {
  const seen = new Set(prev.map((m) => m.id));
  return [...prev, ...next.filter((m) => !seen.has(m.id))];
}

/** 공감 낙관 갱신 — 이미 그 상태면 그대로(멱등). 개수는 0 밑으로 내려가지 않는다. */
export function withLike(messages: readonly CheerMessage[], id: number, liked: boolean): CheerMessage[] {
  return messages.map((m) => {
    if (m.id !== id || m.liked === liked) return m;
    return { ...m, liked, likes: Math.max(0, m.likes + (liked ? 1 : -1)) };
  });
}
