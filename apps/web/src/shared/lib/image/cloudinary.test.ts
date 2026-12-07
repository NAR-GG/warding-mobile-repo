import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { cloudinaryScaled } from './cloudinary';

const BASE = 'https://res.cloudinary.com/demo/image/upload/';
const url = `${BASE}v1700000000/a/b.jpg`;
const scaled = (w: number) => `${BASE}f_webp,q_auto,w_${w},c_limit/v1700000000/a/b.jpg`;

describe('cloudinaryScaled', () => {
  it('목표 폭 이상인 가장 작은 버킷으로 올린다', () => {
    assert.equal(cloudinaryScaled(url, 1), scaled(200));
    assert.equal(cloudinaryScaled(url, 200), scaled(200));
    assert.equal(cloudinaryScaled(url, 201), scaled(400));
    assert.equal(cloudinaryScaled(url, 400), scaled(400));
    assert.equal(cloudinaryScaled(url, 401), scaled(800));
    assert.equal(cloudinaryScaled(url, 800), scaled(800));
    assert.equal(cloudinaryScaled(url, 801), scaled(1200));
    assert.equal(cloudinaryScaled(url, 1200), scaled(1200));
  });

  it('가장 큰 버킷을 넘으면 1200 으로 막는다', () => {
    assert.equal(cloudinaryScaled(url, 1201), scaled(1200));
    assert.equal(cloudinaryScaled(url, 99999), scaled(1200));
  });

  it('0 이하도 가장 작은 버킷이다', () => {
    assert.equal(cloudinaryScaled(url, 0), scaled(200));
    assert.equal(cloudinaryScaled(url, -5), scaled(200));
  });

  it('Cloudinary 가 아닌 호스트는 그대로 돌려준다', () => {
    const other = 'https://example.com/image/upload/v1/a.jpg';
    assert.equal(cloudinaryScaled(other, 400), other);
    const http = 'http://res.cloudinary.com/demo/image/upload/v1/a.jpg';
    assert.equal(cloudinaryScaled(http, 400), http);
  });

  it('/image/upload/ 가 없으면 그대로', () => {
    const raw = 'https://res.cloudinary.com/demo/raw/upload/v1/a.pdf';
    assert.equal(cloudinaryScaled(raw, 400), raw);
  });

  it('버전 세그먼트(v숫자/)가 없으면 이미 변환된 URL 로 보고 그대로', () => {
    const done = `${BASE}f_webp,w_200/v1/a.jpg`;
    assert.equal(cloudinaryScaled(done, 400), done);
    const noVersion = `${BASE}a/b.jpg`;
    assert.equal(cloudinaryScaled(noVersion, 400), noVersion);
    const vText = `${BASE}vabc/b.jpg`;
    assert.equal(cloudinaryScaled(vText, 400), vText);
    const vNoSlash = `${BASE}v123`;
    assert.equal(cloudinaryScaled(vNoSlash, 400), vNoSlash);
  });

  it('쿼리스트링이 있어도 접미 경로를 보존한다', () => {
    assert.equal(
      cloudinaryScaled(`${url}?x=1`, 300),
      `${BASE}f_webp,q_auto,w_400,c_limit/v1700000000/a/b.jpg?x=1`,
    );
  });
});
