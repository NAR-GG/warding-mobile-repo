import 'server-only';

import { cache } from 'react';
import { fetchPlayerWorlds } from 'warding-api/server';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수다.

/**
 * 월즈 응답(전적·세트 기록·팬 평점). **기록 탭과 피드 탭(팬 평점)이 같은 요청을 쓴다** — 토큰이 있으면
 * `no-store` 라 Next 의 fetch 메모이제이션이 합치지 못하므로 `React.cache` 로 한 렌더 안에서 한 번만 부른다.
 */
export const loadWorlds = cache((playerId: number, token: string | null) =>
  fetchPlayerWorlds(playerId, token === null ? { revalidate: 15 } : { token, cache: 'no-store' }),
);
