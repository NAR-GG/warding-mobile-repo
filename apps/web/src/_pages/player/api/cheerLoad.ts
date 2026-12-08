import 'server-only';

import { cache } from 'react';
import { API_HOST, fetchPlayerCheerMessages, fetchPlayerCheers } from 'warding-api/server';

import { toCheerData } from '../lib/cheer/map';
import type { CheerData } from '../lib/cheer/types';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수라, 서버 액션으로 만들면 클라이언트가
// 호출할 수 있는 공개 엔드포인트가 된다.

/** 한마디 첫 페이지 크기. 스펙 `size` 는 1~50 이다. */
export const CHEER_PAGE_SIZE = 20;

const optionsFor = (token: string | null) =>
  token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };

/**
 * 이번 주 응원 요약. **히어로("이번 주 응원 N")와 응원 탭이 같은 요청을 쓴다** — 토큰이 있으면 `no-store` 라
 * Next 의 fetch 메모이제이션이 합치지 못하므로, `React.cache` 로 한 렌더(요청) 안에서 한 번만 부르고 두 곳이
 * 같은 값을 본다(한 화면의 두 곳이 서로 다른 숫자를 보이지 않게).
 */
export const loadCheerSummary = cache((playerId: number, token: string | null) =>
  fetchPlayerCheers(playerId, optionsFor(token)),
);

/** 응원 탭 데이터. 요약이 실패하면 null(탭이 실패 안내를 그린다) — 한마디만 실패하면 빈 목록으로 그린다. */
export async function loadCheerData(playerId: number, token: string | null): Promise<CheerData | null> {
  const [summary, messages] = await Promise.all([
    loadCheerSummary(playerId, token),
    fetchPlayerCheerMessages(playerId, { size: CHEER_PAGE_SIZE }, optionsFor(token)),
  ]);
  if (!summary.ok) return null;
  return toCheerData(summary.value, messages.ok ? messages.value : null, API_HOST);
}
