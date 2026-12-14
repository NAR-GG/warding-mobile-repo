import { FAQS } from './faq';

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
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  },
]).replace(/</g, '\\u003c');
