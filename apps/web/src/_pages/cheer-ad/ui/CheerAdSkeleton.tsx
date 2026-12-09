import { useTranslations } from 'next-intl';

import { Lines } from 'warding-i18n';
import { WebLink } from '@/shared/web-link';

import { discountedPrice, OPEN_DISCOUNT, SLOTS } from '../config/slots';

import { CheerAdHeader } from './CheerAdHeader';

/**
 * 응원 광고 안내 로딩. 이 화면은 API 가 없는 정적 화면이라 문구·가격·'상세 보기' 는 실제와 똑같이
 * 그리고, 상품 미리보기 이미지 칸만 펄스로 채운다(이미지가 도착하면 그 자리에 들어간다).
 */
export function CheerAdSkeleton() {
  const t = useTranslations('cheerAd');
  const won = (n: number) => t('price', { price: n.toLocaleString('en-US') });
  return (
    <>
      <CheerAdHeader />
      <div className="cheer-ad">
        <h1 className="cheer-ad__headline">
          <Lines text={t('headline')} />
        </h1>
        <p className="cheer-ad__sub">{t('sub')}</p>
        <ul className="cheer-ad__slots">
          {SLOTS.map((s) => (
            <li key={s.nameKey} className="cheer-ad__slot">
              <div className="cheer-ad__thumb">
                <div
                  className="skeleton"
                  aria-hidden="true"
                  style={{ width: '100%', height: '100%', borderRadius: 'calc(8 * var(--scale))' }}
                />
              </div>
              <p className="cheer-ad__name">{t(s.nameKey)}</p>
              <p className="cheer-ad__was">{won(s.price)}</p>
              <p className="cheer-ad__now">
                <span className="cheer-ad__off">{Math.round(OPEN_DISCOUNT * 100)}%</span>
                {won(discountedPrice(s.price))}
              </p>
              <span className="cheer-ad__badge">{t('openBadge')}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bottom-action">
        <WebLink href="/ad-guide" className="wd-cbtn wd-cbtn--light bottom-action__button">
          {t('viewDetail')}
        </WebLink>
      </div>
    </>
  );
}
