import 'server-only';

import { fetchMyPlayerSubscriptions, fetchMySoloRank } from 'warding-api/server';
import type { PlayerSubscription } from 'warding-api';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수라, 서버 액션으로
// 만들면 클라이언트가 호출할 수 있는 공개 엔드포인트가 된다.

/** 상단 "내 선수" 줄의 한 칸. */
export type StoryPlayer = {
  playerId: number;
  playerName: string;
  playerImageUrl: string;
  /** 지금 솔랭 중 — 사진 둘레 링. */
  live: boolean;
};

/**
 * 내 선수 줄 데이터. 로그인 필수라 토큰이 없으면 호출하지 않고 빈 목록이다(줄에는 "+ 관리"만 남는다).
 * 구독 목록이 실패하면 빈 줄, 솔랭 현황이 실패하면 링만 없다 — 줄 하나 때문에 페이지를 막지 않는다.
 *
 * 솔랭 중 판정은 **선수 id** 로 한다(`LiveSoloPlayer.playerId`). id 가 비어 오는 항목은 이름으로
 * 대조한다(내 선수 화면과 같은 키).
 */
export async function loadStoryPlayers(token: string | null, now: Date): Promise<StoryPlayer[]> {
  return (await loadStoryResult(token, now)).players;
}

/** [loadStoryPlayers] 와 같되, 구독 목록이 왜 비었는지(`status`)도 돌려준다 — 탭 루트가 빈 상태를 가른다. */
export type StoryResult = {
  players: StoryPlayer[];
  /** `ok` 정상 · `guest` 토큰 없음 · `unauthorized` 서버가 토큰을 거절 · `failed` 그 밖의 실패. */
  status: 'ok' | 'guest' | 'unauthorized' | 'failed';
};

export async function loadStoryResult(token: string | null, now: Date): Promise<StoryResult> {
  if (token === null) return { players: [], status: 'guest' };
  const options = { token, cache: 'no-store' as const };
  const [subs, solo] = await Promise.all([fetchMyPlayerSubscriptions(options), fetchMySoloRank(now, options)]);
  if (!subs.ok) {
    return { players: [], status: subs.failure.kind === 'unauthorized' ? 'unauthorized' : 'failed' };
  }
  const liveIds = new Set<number>();
  const liveNames = new Set<string>();
  if (solo.ok) {
    for (const p of solo.value.live) {
      if (p.playerId !== null) liveIds.add(p.playerId);
      liveNames.add(p.name);
    }
  }
  const players = subs.value.map((p: PlayerSubscription) => ({
    playerId: p.playerId,
    playerName: p.playerName,
    playerImageUrl: p.playerImageUrl,
    live: liveIds.has(p.playerId) || liveNames.has(p.playerName),
  }));
  return { players, status: 'ok' };
}
