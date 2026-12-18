'use client';

import { AuthRecover } from '@/shared/auth';
import { requestNavigate } from '@/shared/bridge';

/**
 * 비로그인 안내. 앱 안이면 먼저 인증 복구를 시도하고(`AuthRecover`), 안 되면 로그인 버튼을 보인다.
 * 브라우저에서는 `requestNavigate('login')` 이 앱 설치 QR 을 띄운다(`shared/app-only`).
 */
export function AdDraftLoginRequired({ reason }: { reason: 'missing' | 'rejected' }) {
  return (
    <AuthRecover reason={reason}>
      <div className="ad-draft__form">
        <h1 className="ad-draft__title">로그인이 필요해요</h1>
        <p className="ad-draft__sub">AI 광고 만들기는 와딩 앱에서 로그인한 뒤 이용할 수 있어요.</p>
        <div className="bottom-action">
          <button
            type="button"
            className="wd-cbtn wd-cbtn--primary bottom-action__button"
            onClick={() => requestNavigate('login')}
          >
            로그인하기
          </button>
        </div>
      </div>
    </AuthRecover>
  );
}
