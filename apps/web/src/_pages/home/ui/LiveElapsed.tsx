'use client';

import { useEffect, useState } from 'react';

import { formatElapsed, liveElapsedSeconds } from '../lib/rules';

/**
 * 진행 중 카드의 경과 시간 — 매초 카운트업한다. Dart `SoloHeroCard` 의 `tick` 이 이
 * 텍스트 하나만 다시 그리던 것과 같다(섹션 전체를 리렌더하지 않는다).
 *
 * **서버 렌더 시각(`initialNow`)으로 첫 그림을 만든다** — 브라우저 `Date.now()` 로 시작하면
 * 서버 HTML 과 달라 하이드레이션이 어긋난다.
 *
 * 홈 솔랭의 5초 폴링은 옮기지 않았다(웹뷰는 서버 렌더 + 갱신 시 새로고침). 그래서 이
 * 숫자는 기기 시계로만 올라가고, 진행 중 선수가 새로 생기거나 끝나는 것은 다시 열 때
 * 반영된다 — 실시간 갱신은 선수 페이지(`/player/:id`)가 한다.
 */
export function LiveElapsed({
  startedAt,
  snapshot,
  initialNow,
}: {
  startedAt: Date | null;
  snapshot: number;
  initialNow: Date;
}) {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return <>{formatElapsed(liveElapsedSeconds(startedAt, snapshot, now))}</>;
}
