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
]);
