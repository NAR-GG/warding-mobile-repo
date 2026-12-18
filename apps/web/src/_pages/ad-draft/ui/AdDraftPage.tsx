import './ad-draft.css';

import { AdDraftFlow } from './AdDraftFlow';
import { AdDraftHeader } from './AdDraftHeader';

export function AdDraftPage() {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
      />
      <AdDraftHeader />
      <div className="ad-draft">
        <AdDraftFlow />
      </div>
    </>
  );
}
