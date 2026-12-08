import 'server-only';

import { cache } from 'react';
import { fetchPlayerRatings } from 'warding-api/server';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수다.

/**
 * 선수 전체 평점(리그·시즌 구분 없음). 비회원도 부를 수 있다. 한줄평 수·목록은 내가 차단한 회원 글을 빼고 세므로
 * 토큰이 있으면 `no-store`, 없으면 짧게 캐시한다. 한 렌더 안에서 같은 호출이 겹치지 않게 `React.cache` 로 감싼다.
 */
export const loadRatings = cache((playerId: number, token: string | null) =>
  fetchPlayerRatings(playerId, token === null ? { revalidate: 15 } : { token, cache: 'no-store' }),
);
