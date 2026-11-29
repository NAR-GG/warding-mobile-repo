import { mockCheerSource } from '../../lib/cheer/source';
import { CheerView } from '../cheer/CheerView';

/**
 * 선수 페이지 응원 탭 — 서버 컴포넌트. 이번 주 응원·랭킹·한마디를 모아 클라이언트 경계(`CheerView`)에
 * 넘긴다. 데이터는 **데이터 소스 경계**(`lib/cheer/source`)의 예시 데이터다(API 없음 — 서버 연동 시 그 소스만 교체).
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
  const data = await mockCheerSource.load({ playerId, loggedIn, now });
  return <CheerView data={data} playerName={playerName} loggedIn={loggedIn} nowIso={now.toISOString()} />;
}
