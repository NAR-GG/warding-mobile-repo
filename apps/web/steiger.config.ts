import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // `_app`·`_pages` 는 Next 라우터 폴더와의 충돌을 피하려고 공식이 정한
    // 레이어명이다. 기본 린터는 오타로 보므로 끈다.
    files: ['./src/_app/**', './src/_pages/**'],
    // 화면 하나가 슬라이스 하나다. 웹앱 전환이 끝나면 화면이 30개를 넘으므로
    // 개수 상한(20)은 의미가 없다 — 그룹으로 묶는 것은 화면이 의미상 묶일 때만 한다.
    rules: { 'fsd/typo-in-layer-name': 'off', 'fsd/excessive-slicing': 'off' },
  },
  {
    // 번역 테스트는 메시지 JSON(`shared/i18n/messages/*.json`)을 직접 읽어 한국어
    // 기대값이 그대로 나오는지 지킨다. 메시지를 공개 API(index.ts)로 내보내면 클라이언트
    // 번들이 모든 화면의 번역을 끌어오므로, 테스트에서만 경로를 열어 둔다.
    files: ['./src/**/*.test.ts'],
    rules: { 'fsd/no-public-api-sidestep': 'off' },
  },
]);
