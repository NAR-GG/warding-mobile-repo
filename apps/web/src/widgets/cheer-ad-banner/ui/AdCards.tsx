import { preload } from 'react-dom';
import { useTranslations } from 'next-intl';
import type { Ad } from 'warding-api';

import { FadeImg } from '@/shared/ui';

/** 광고 자리임을 알리는 둥근 'AD' 뱃지 — 스토어 심사 정책상 광고는 알아볼 수 있어야 한다. */
function AdBadge() {
  return <span className="hm-ad__badge">AD</span>;
}

/**
 * 백오피스에 등록된 광고 한 건 — Flutter `RegisteredAdCard`. 이동 주소가 있으면 눌러서 연다
 * (네이티브는 외부 브라우저). 웹뷰에서 새 창이 실제로 열리는지는 확인하지 못했다.
 */
export function RegisteredAd({ ad, slot }: { ad: Ad; slot: 'banner' | 'popup' }) {
  if (slot === 'banner') preload(ad.imageUrl, { as: 'image', fetchPriority: 'high' });
  const img = (
    <span className={`hm-ad__frame hm-ad__frame--${slot} hm-ad__frame--img`}>
      {/* 네이티브 `CachedNetworkImage`(placeholder `narDark500`) — 기본 500ms 페이드인, 뒤는 프레임 배경색. */}
      <FadeImg className="hm-ad__img" ms={500} src={ad.imageUrl} fetchPriority="high" />
      <AdBadge />
    </span>
  );
  return ad.linkUrl !== null ? (
    <a className="hm-ad__link" href={ad.linkUrl} target="_blank" rel="noopener noreferrer">
      {img}
    </a>
  ) : (
    <div className="hm-ad__link">{img}</div>
  );
}

/**
 * '우리 선수 응원 광고' 모집 배너 — Flutter `CheerAdBannerCard`. 문구는 왼쪽, 예시 사진은 오른쪽
 * (팝업은 사진이 위, 문구가 아래). 눌러서 `/cheer-ad` 로 가는 건 부르는 쪽이 감싼다.
 */
export function RecruitCard({ slot }: { slot: 'banner' | 'popup' }) {
  const t = useTranslations('home');
  return (
    <span className={`hm-ad__frame hm-ad__frame--${slot} hm-ad__recruit`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hm-ad__example" src={`/images/cheer-ad/${slot}.png`} alt="" />
      <span className="hm-ad__text">
        <strong>{t('cheerAdTitle')}</strong>
        <span>{t('cheerAdSubtitle')}</span>
      </span>
      <AdBadge />
    </span>
  );
}
