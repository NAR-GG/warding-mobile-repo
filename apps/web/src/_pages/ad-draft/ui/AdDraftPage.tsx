import './ad-draft.css';

import { readAuthToken } from '@/shared/auth/index.server';

import { AdDraftFlow } from './AdDraftFlow';
import { AdDraftHeader } from './AdDraftHeader';
import { AdDraftLoginRequired } from './AdDraftLoginRequired';

/** 하단 네비는 숨긴다(`data-hide-nav`) — 입력이 많고 바닥 버튼이 주인공이다.
 *
 * 로그인한 사용자만 쓴다 — 쿠키(`warding_jwt`)가 없으면 안내만 그린다. 쿠키를 읽으므로 캐시되지 않는다. */
export async function AdDraftPage() {
  const token = await readAuthToken();
  return (
    <>
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
      />
      <AdDraftHeader />
      <div className="ad-draft" data-hide-nav>
        {token === null ? <AdDraftLoginRequired reason="missing" /> : <AdDraftFlow />}
      </div>
    </>
  );
}
