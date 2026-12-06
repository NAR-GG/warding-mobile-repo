import { fetchPlayerSoloRank } from 'warding-api/server';
import type { PlayerDetail } from 'warding-api';

import { readUtcOffset } from '@/shared/lib/index.server';

import { recordSource } from '../../lib/record/recordSource';
import { SoloPanel } from '../SoloPanel';
import { OfficialGames } from '../record/OfficialGames';
import { RecordChips } from '../record/RecordChips';
import { TierBlock } from '../record/TierBlock';

/**
 * 기록 탭 — 경기/솔랭 칩.
 *
 * **서버 컴포넌트.** 솔랭은 실제 `GET /api/mobile/players/{id}/solo-rank`(기존 `SoloPanel` 을 그대로
 * 쓰고 위에 티어 블록을 얹는다), 경기는 예시 데이터 경계(`lib/record/recordSource`)다. 솔랭 응답은 이
 * 탭을 열 때만 받는다(다른 탭에서는 받지 않는다). 칩 전환은 클라이언트 경계(`RecordChips`)가 보임만
 * 바꾼다. 솔랭이 실패하면 빈 기록으로 그린다(상세는 이미 그려졌다).
 */
export async function RecordTab({
  detail,
  host,
  now,
  options,
}: {
  detail: PlayerDetail;
  host: string;
  now: Date;
  options: { token: string; cache: 'no-store' } | { revalidate: number };
}) {
  const [solo, official] = await Promise.all([
    fetchPlayerSoloRank(detail.playerId, options),
    recordSource.officialGames(detail.playerId),
  ]);
  const s = solo.ok ? solo.value : null;
  const utcOffset = await readUtcOffset();
  return (
    <RecordChips
      game={<OfficialGames sections={official} />}
      solo={
        <>
          <TierBlock solo={s} />
          <SoloPanel detail={detail} solo={s} host={host} now={now} utcOffset={utcOffset} />
        </>
      }
    />
  );
}
