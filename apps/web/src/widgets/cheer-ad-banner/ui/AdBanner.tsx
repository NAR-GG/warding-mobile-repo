import type { Ad } from 'warding-api';

import { WebLink } from '@/shared/web-link';

import { RecruitCard, RegisteredAd } from './AdCards';

/**
 * 광고 자리 — Flutter `CheerAdBanner`. 백오피스 광고가 있으면 그 이미지,
 * 없으면 '우리 선수 응원 광고' 모집 배너(누르면 `/cheer-ad`).
 *
 * 광고는 서버에서 받아 와서 첫 그림부터 완성돼 있다(네이티브는 이미지 해석까지 기다렸다 한 번에
 * 바꾼다). 광고 목록 조회가 실패하면 모집 배너로 둔다 — 광고는 앱 기능이 아니라 에러를 올리지 않는다.
 *
 * `variant` — `home`(위 16·좌우 20), `match`(위아래 16·좌우 8, 경기 데이터 탭 가운데),
 * `tail`(위 24·좌우 8, 그 밖의 탭 맨 아래).
 */
export function AdBanner({ ad, variant = 'home' }: { ad: Ad | null; variant?: 'home' | 'match' | 'tail' }) {
  return (
    <div className={`hm-ad${variant === 'home' ? '' : ` hm-ad--${variant}`}`}>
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
