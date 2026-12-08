import { getTranslations } from 'next-intl/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { loadWikiData } from '../../api/wikiLoad';
import { WikiPanel } from '../wiki/WikiPanel';

/**
 * 선수 페이지 위키 탭 — 서버 컴포넌트. 첫 화면(기본 정보·팬 위키·이력 첫 페이지)을 SSR 로 그린다.
 *
 * 전부 실데이터다 — `GET /api/mobile/players/{id}/wiki`(잠긴 기본 정보·본문·`version`·이력 수·편집 차단 여부)와
 * `GET .../wiki/revisions`(이력 첫 페이지). 비회원도 읽는다. 소속 한 줄은 위키 응답의 `teamName`·`role` 이라
 * 선수 상세를 따로 받지 않는다. 본문 요청이 실패하면 안내만 그린다(이력만 실패하면 빈 이력으로 그린다).
 *
 * 상호작용(편집·신청·이력·신고)은 클라이언트 경계 `WikiPanel` 이 맡는다. `now` 는 서버가 한 번 정해 "N분 전"
 * 을 계산한다 — 서버·브라우저가 같은 글자를 그리게. 계약: `PlayerPage` 가 호출하는 `{ playerId, loggedIn }`
 * 시그니처를 유지한다.
 */
export async function WikiTab({ playerId, loggedIn }: { playerId: number; loggedIn: boolean }) {
  const token = await readAuthToken();
  const [load, t] = await Promise.all([loadWikiData(playerId, token, new Date()), getTranslations('playerWiki')]);
  if (!load.ok) {
    return (
      <div className="pw">
        <p className="pw-ws__empty" role="status">
          {t('loadFailed')}
        </p>
      </div>
    );
  }
  return <WikiPanel playerId={playerId} loggedIn={loggedIn} initial={load.data} />;
}
