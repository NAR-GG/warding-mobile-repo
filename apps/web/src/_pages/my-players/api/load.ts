import { fetchMyPlayerSubscriptions, fetchMySoloRank, fetchMyWorldsSoloRank } from 'warding-api/server';
import type { PlayerSubscription, SoloRankSnapshot, WorldsSoloSnapshot } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수라, 서버 액션으로
// 만들면 클라이언트가 호출할 수 있는 공개 엔드포인트가 된다.

/** 화면 데이터. 조회 실패·비회원은 빈 값이다(Dart 가 구독 0명·솔랭 없음으로 본다). */
export type MyPlayersData = {
  loggedIn: boolean;
  players: PlayerSubscription[];
  solo: SoloRankSnapshot | null;
  today: WorldsSoloSnapshot['today'];
};

/** 내 선수 데이터. 로그인 필수라 토큰이 없으면 호출하지 않는다. */
export async function loadMyPlayers(now: Date): Promise<MyPlayersData> {
  const token = await readAuthToken();
  if (token === null) return { players: [], solo: null, today: {}, loggedIn: false };
  const options = { token, cache: 'no-store' as const };
  const [subs, solo] = await Promise.all([
    fetchMyPlayerSubscriptions(options),
    fetchMySoloRank(now, options),
  ]);
  return {
    players: subs.ok ? subs.value : [],
    solo: solo.ok ? solo.value : null,
    today: {},
    loggedIn: true,
  };
}

/**
 * 월즈 솔랭 데이터. 비회원도 명단은 받는다(구독 표시만 전부 false).
 *
 * **토큰이 있으면 만료일 수 있다.** 네이티브는 401 도 빈 스냅샷으로 삼켰다.
 */
export async function loadWorldsSolo(now: Date): Promise<MyPlayersData> {
  const token = await readAuthToken();
  const r = await fetchMyWorldsSoloRank(
    now,
    token === null ? { revalidate: 0 } : { token, cache: 'no-store' },
  );
  if (!r.ok) return { players: [], solo: null, today: {}, loggedIn: token !== null };
  return { players: r.value.players, solo: r.value.solo, today: r.value.today, loggedIn: token !== null };
}
