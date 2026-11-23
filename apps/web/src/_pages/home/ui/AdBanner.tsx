import type { Ad } from 'warding-api';

import { WebLink } from '@/shared/ui';

import { RecruitCard, RegisteredAd } from './AdCards';

/**
 * 홈 광고 자리 — Flutter `CheerAdBanner(placement: 'home')`. 백오피스 광고가 있으면 그 이미지,
 * 없으면 '우리 선수 응원 광고' 모집 배너(누르면 `/cheer-ad`).
 *
 * 광고는 서버에서 받아 와서 첫 그림부터 완성돼 있다(네이티브는 이미지 해석까지 기다렸다 한 번에
 * 바꾼다). 광고 목록 조회가 실패하면 모집 배너로 둔다 — 광고는 앱 기능이 아니라 에러를 올리지 않는다.
 */
export function AdBanner({ ad }: { ad: Ad | null }) {
  return (
    <div className="hm-ad">
      {ad !== null ? (
        <RegisteredAd ad={ad} slot="banner" />
      ) : (
        <WebLink className="hm-ad__link" href="/cheer-ad">
          <RecruitCard slot="banner" />
        </WebLink>
      )}
    </div>
  );
}
