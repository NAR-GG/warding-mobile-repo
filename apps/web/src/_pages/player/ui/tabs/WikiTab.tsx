import { getTranslations } from 'next-intl/server';
import { fetchPlayerDetail } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { positionFromRole } from '../../lib/format';
import { mockWikiSource } from '../../lib/wiki';
import { WikiPanel } from '../wiki/WikiPanel';

/**
 * 선수 페이지 위키 탭 — 서버 컴포넌트. 첫 화면(기본 정보·팬 위키)을 SSR 로 그린다.
 *
 * 기본 정보 중 **소속만 실데이터**(`GET /api/mobile/players/{id}` 의 팀·포지션)이고 나머지와 위키 서술은
 * 백엔드 설계 전이라 `mockWikiSource` 다. 상세는 `PlayerPage` 가 이미 받은 것과 같은 요청이라 한 번 더
 * 부르지만 같은 렌더 안의 동일 `fetch` 는 Next 가 합친다(실측하지 못했다 — 아래 확인 방법).
 * 상세가 실패하면 소속만 "-" 이고 위키는 그대로 그린다.
 *
 * 상호작용(편집·신청·이력·신고)은 클라이언트 경계 `WikiPanel` 이 맡는다. 계약: `PlayerPage` 가 호출하는
 * `{ playerId, loggedIn }` 시그니처를 유지한다.
 */
export async function WikiTab({ playerId, loggedIn }: { playerId: number; loggedIn: boolean }) {
  const token = await readAuthToken();
  const options = token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };
  const [detail, tp] = await Promise.all([fetchPlayerDetail(playerId, options), getTranslations('player')]);

  const team = detail.ok
    ? [detail.value.teamCode, positionFromRole(detail.value.role, tp)].filter((x) => x !== '').join(' · ')
    : null;
  const data = await mockWikiSource.load(playerId, { team: team === '' ? null : team });

  return <WikiPanel playerId={playerId} loggedIn={loggedIn} initial={data} />;
}
