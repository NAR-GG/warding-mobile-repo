import { getTranslations } from 'next-intl/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { loadCheerData } from '../../api/cheerLoad';
import { CheerView } from '../cheer/CheerView';

/**
 * 선수 페이지 응원 탭 — 서버 컴포넌트. 이번 주 응원·랭킹·응원 한마디를 **실제 API**
 * (`GET /api/mobile/players/{id}/cheers`·`cheer-messages`)로 받아 클라이언트 경계(`CheerView`)에 넘긴다.
 * 이번 주 응원 요약은 히어로와 같은 요청(`loadCheerSummary`, `React.cache`)이라 두 곳의 숫자가 같다.
 * 요약이 실패하면 실패 안내만 그린다(한마디만 실패하면 빈 목록으로 그린다).
 * `now` 는 서버가 한 번 정해 넘긴다 — 상대 시간("10분 전")이 서버·브라우저에서 같은 글자가 되게.
 */
export async function CheerTab({
  playerId,
  playerName,
  loggedIn,
}: {
  playerId: number;
  playerName: string;
  loggedIn: boolean;
}) {
  const now = new Date();
  const token = await readAuthToken();
  const data = await loadCheerData(playerId, token);
  if (data === null) {
    const t = await getTranslations('playerCheer');
    return <p className="activity-empty">{t('loadFailed')}</p>;
  }
  return (
    <CheerView playerId={playerId} data={data} playerName={playerName} loggedIn={loggedIn} nowIso={now.toISOString()} />
  );
}
