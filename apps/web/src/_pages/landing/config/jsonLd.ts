const ORIGIN = 'https://warding.kr';

export const LANDING_JSON_LD = JSON.stringify([
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: '와딩',
    alternateName: 'Warding',
    url: `${ORIGIN}/`,
    inLanguage: 'ko-KR',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: '와딩',
    alternateName: 'Warding',
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/icon.png`,
    sameAs: ['https://x.com/warding_lol', 'https://www.instagram.com/warding.official2026/'],
  },
]).replace(/</g, '\\u003c');
