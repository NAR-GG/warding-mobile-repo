export const STYLE_OPTIONS = [
  { value: 'y2k', kind: 'birthday', label: 'Y2K 펄 콜라주', thumb: 'y2k.jpg', bg: ['#ffc8dd', '#bfe0ff'], fill: '#E94E8F' },
  { value: 'celestial', kind: 'birthday', label: '달빛 별밤 오벌', thumb: 'celestial.jpg', bg: ['#eef0ff', '#dfe4ff'], fill: '#1F3A8A' },
  { value: 'bubble', kind: 'birthday', label: '몽글 스티커', thumb: 'bubble.jpg', bg: ['#b9e0ff', '#eaf5ff'], fill: '#4A90E2' },
  { value: 'comic', kind: 'birthday', label: '팝 코믹 D-DAY', thumb: 'comic.jpg', bg: ['#ffd4e4', '#ffffff'], fill: '#111111' },
] as const;

export const PRODUCT_OPTIONS = [
  { value: 'popup', label: '팝업', size: '1080×1440', width: 1080, height: 1440 },
  { value: 'splash', label: '스플래시', size: '1080×720', width: 1080, height: 720 },
  { value: 'banner', label: '배너', size: '960×300', width: 960, height: 300 },
] as const;

export type Style = (typeof STYLE_OPTIONS)[number]['value'];
export type Product = (typeof PRODUCT_OPTIONS)[number]['value'];

export const AI_API_URL = process.env.NEXT_PUBLIC_AI_API_URL ?? '';
