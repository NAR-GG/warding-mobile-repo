import { useTranslations } from 'next-intl';

import { Lines } from '@/shared/i18n';
import { WebLink } from '@/shared/ui';

import { CheerAdHeader } from './CheerAdHeader';

/** 정가·할인율은 Dart `cheer_ad_screen.dart` 의 상수와 같다 — 한쪽을 고치면 다른 쪽도 본다. */
const OPEN_DISCOUNT = 0.5;

const SLOTS = [
  { nameKey: 'slotSplash', image: '/images/cheer-ad/splash.png', price: 60000 },
  { nameKey: 'slotPopup', image: '/images/cheer-ad/popup.png', price: 40000 },
  { nameKey: 'slotBanner', image: '/images/cheer-ad/banner.png', price: 20000 },
] as const;

/**
 * 응원 광고 신청 안내 — 열일곱 번째 웹뷰 전환 화면.
 *
 * **API 도 브리지도 없는 정적 화면이다.** 광고 상품 3종과 오픈 할인가를 보여
 * 주고, '상세 보기' 가 같은 웹의 광고 안내(`/ad-guide`)로 이어진다(`WebLink` —
 * 웹 안 이동이라 깊이를 기록해 뒤로가기가 웹뷰를 닫지 않게 한다). 진입은
 * 네이티브 응원 광고 팝업·배너가 연다.
 */
export function CheerAdPage() {
  const t = useTranslations('cheerAd');
  // 금액 자릿수 표기는 두 언어가 같다(`60,000`) — 단위만 `cheerAdPrice` 가 갈라 준다.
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt="" className="cheer-ad__img" />
              </div>
              <p className="cheer-ad__name">{t(s.nameKey)}</p>
              <p className="cheer-ad__was">{won(s.price)}</p>
              <p className="cheer-ad__now">
                <span className="cheer-ad__off">{Math.round(OPEN_DISCOUNT * 100)}%</span>
                {won(Math.round(s.price * (1 - OPEN_DISCOUNT)))}
              </p>
              <span className="cheer-ad__badge">{t('openBadge')}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bottom-action">
        <WebLink
          href="/ad-guide"
          className="wd-cbtn wd-cbtn--light bottom-action__button"
        >
          {t('viewDetail')}
        </WebLink>
      </div>
    </>
  );
}
