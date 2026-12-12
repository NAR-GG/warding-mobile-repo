/** 앱 스토어 주소와 스마트 링크(`/download`)의 기기 판별. 랜딩의 스토어 버튼도 같은 상수를 쓴다. */
export const IOS_URL = 'https://apps.apple.com/app/id6786755741';
export const ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.warding.app';

/**
 * User-Agent 로 보낼 스토어를 고른다. 모바일이 아니면 null(→ 랜딩으로 보낸다).
 *
 * 한계: iPadOS 의 "데스크톱 사이트 요청"(기본값)은 UA 가 Mac 과 같아 서버가 구분하지 못한다 — 랜딩으로 간다.
 */
export function pickStoreUrl(userAgent: string | null): string | null {
  const ua = userAgent ?? '';
  if (/Android/i.test(ua)) return ANDROID_URL;
  if (/iPhone|iPad|iPod/i.test(ua)) return IOS_URL;
  return null;
}
