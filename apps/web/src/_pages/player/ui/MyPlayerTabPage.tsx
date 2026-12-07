import { getTranslations } from 'next-intl/server';

import { AuthRecover } from '@/shared/auth';
import { readAuthToken } from '@/shared/auth/index.server';

import { loadStoryResult } from '../api/load';
import type { PlayerTab } from '../lib/tabs';
import { MyPlayerEmpty } from './MyPlayerEmpty';
import { PlayerHeader } from './PlayerHeader';
import { PlayerLock } from './PlayerLock';
import { PlayerPage } from './PlayerPage';
import { PlayerSkeleton } from './PlayerSkeleton';

/**
 * 하단 네비 "내 선수" 탭의 본문(`/my-player`).
 *
 * 구독한 선수 중 **`?id=` 가 가리키는 선수, 없으면 목록의 첫 선수**의 선수 페이지를 그린다 —
 * 화면 자체는 `PlayerPage` 를 그대로 재사용하고(`tabRoot`: 뒤로가기 없음, 칩은 같은 탭 안에서
 * 선수만 바꾼다), 이 컴포넌트는 "어느 선수를 보여 줄지" 만 정한다.
 *
 * - 인증이 유효하면 `?id=` 는 구독 목록에 없어도 그린다 — 시트에서 방금 구독을 해제한 선수가 화면에서 사라지면
 *   안 된다. 숫자가 아니면 무시하고 첫 선수로 간다.
 * - 구독 목록이 비었거나(로그인) 비회원이면 빈 상태, 서버가 토큰을 거절하면 `AuthRecover` 가
 *   인증 복구를 시도한다(마이페이지와 같은 패턴). 그 밖의 조회 실패는 실패 문구만 그린다.
 *
 * 선수 페이지가 쓰는 줄 데이터를 여기서 먼저 받아 `PlayerPage` 에 넘긴다(구독 목록을 두 번 받지 않는다).
 * 사용자마다 달라 캐시하지 않는다.
 */
export async function MyPlayerTabPage({
  playerId,
  tab,
}: {
  /** `?id=` 로 받은 선수. 없거나 잘못됐으면 null. */
  playerId: number | null;
  tab: PlayerTab;
}) {
  const t = await getTranslations('player');
  const token = await readAuthToken();
  const { players, status } = await loadStoryResult(token, new Date());

  // 인증 상태가 선택 선수보다 먼저다 — 이 탭은 "내" 선수라 비회원·거절된 토큰이 `?id=` 로 우회하면 안 된다.
  if (status === 'guest' || status === 'unauthorized') {
    return (
      <>
        <PlayerHeader title={t('myPlayers')} hideBack />
        <div className="mpg-body--guest" aria-hidden="true">
          <PlayerSkeleton tabRoot bare />
        </div>
        <AuthRecover reason={status === 'guest' ? 'missing' : 'rejected'}>
          <PlayerLock />
        </AuthRecover>
      </>
    );
  }

  const target = playerId ?? players[0]?.playerId ?? null;
  if (target !== null) {
    return <PlayerPage playerId={target} tab={tab} tabRoot stories={players} />;
  }
  if (status === 'failed') {
    return (
      <>
        <PlayerHeader title={t('myPlayers')} hideBack />
        <p className="activity-empty">{t('loadFailed')}</p>
      </>
    );
  }
  return (
    <>
      <PlayerHeader title={t('myPlayers')} hideBack />
      <MyPlayerEmpty />
    </>
  );
}
