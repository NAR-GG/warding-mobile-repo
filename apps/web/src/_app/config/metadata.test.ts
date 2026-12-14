import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import colors from 'warding-design-tokens/build/colors.json';

import { metadata, viewport } from './metadata';

describe('metadata', () => {
  it('웹뷰 화면은 기본이 noindex 이고 공개 URL 의 기준 도메인을 갖는다', () => {
    assert.deepEqual(metadata.robots, { index: false, follow: false });
    assert.equal(String(metadata.metadataBase), 'https://warding.kr/');
  });
});

describe('viewport', () => {
  it('확대를 막고 노치 영역까지 쓴다', () => {
    assert.equal(viewport.width, 'device-width');
    assert.equal(viewport.initialScale, 1);
    assert.equal(viewport.maximumScale, 1);
    assert.equal(viewport.userScalable, false);
    assert.equal(viewport.viewportFit, 'cover');
  });

  it('테마 색은 디자인 토큰의 어두운 배경이다', () => {
    assert.equal(viewport.themeColor, colors.narDark800);
    assert.match(String(viewport.themeColor), /^#[0-9a-fA-F]{6}$/);
  });
});
