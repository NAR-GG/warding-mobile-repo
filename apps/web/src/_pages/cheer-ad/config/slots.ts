/**
 * 응원 광고 상품 3종과 오픈 할인 — `CheerAdPage` 와 `CheerAdSkeleton` 이 같이 쓴다.
 * 정가·할인율은 Dart `cheer_ad_screen.dart` 의 상수와 같다 — 한쪽을 고치면 다른 쪽도 본다.
 * 스켈레톤이 가격을 따로 적어 두면 한쪽만 고쳤을 때 로딩과 본 화면의 금액이 어긋나므로 한 곳에 둔다.
 */
export const OPEN_DISCOUNT = 0.5;

export const SLOTS = [
  { nameKey: 'slotSplash', image: '/images/cheer-ad/splash.png', price: 60000 },
  { nameKey: 'slotPopup', image: '/images/cheer-ad/popup.png', price: 40000 },
  { nameKey: 'slotBanner', image: '/images/cheer-ad/banner.png', price: 20000 },
] as const;

/** 오픈 할인가(원 단위로 반올림). */
export const discountedPrice = (price: number) => Math.round(price * (1 - OPEN_DISCOUNT));
