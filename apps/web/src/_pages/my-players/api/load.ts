import 'server-only';

import { fetchMyPlayerSubscriptions, fetchMySoloRank } from 'warding-api/server';
import type { PlayerSubscription, SoloRankSnapshot } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수라, 서버 액션으로
// 만들면 클라이언트가 호출할 수 있는 공개 엔드포인트가 된다.

/** 화면 데이터. 조회 실패·비회원은 빈 값이다(Dart 가 구독 0명·솔랭 없음으로 본다). */
export type MyPlayersData = {
  players: PlayerSubscription[];
  solo: SoloRankSnapshot | null;
  status: 'ok' | 'guest' | 'unauthorized';
};

/** 내 선수 데이터. 로그인 필수라 토큰이 없으면 호출하지 않는다. */
export async function loadMyPlayers(now: Date): Promise<MyPlayersData> {
  const token = await readAuthToken();
  if (token === null) return { players: [], solo: null, status: 'guest' };
  const options = { token, cache: 'no-store' as const };
  const [subs, solo] = await Promise.all([
    fetchMyPlayerSubscriptions(options),
    fetchMySoloRank(now, options),
  ]);
  const rejected =
    (!subs.ok && subs.failure.kind === 'unauthorized') || (!solo.ok && solo.failure.kind === 'unauthorized');
  return {
    players: subs.ok ? subs.value : [],
    solo: solo.ok ? solo.value : null,
    status: rejected ? 'unauthorized' : 'ok',
  };
}
