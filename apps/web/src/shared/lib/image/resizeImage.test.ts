import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { resizeImage } from './resizeImage';

type Bitmap = { width: number; height: number; closed: number; close: () => void };

const g = globalThis as unknown as Record<string, unknown>;
const saved: Record<string, unknown> = {};
const KEYS = ['createImageBitmap', 'document', 'URL', 'Image'];

let bitmaps: Bitmap[];
let canvasLog: { width: number; height: number; draws: unknown[][]; toBlobArgs: unknown[] };
let ctxAvailable: boolean;
let blobResult: Blob | null;
let bitmapFails: boolean;
let imageFails: boolean;
let revoked: string[];
let src: { w: number; h: number };

const makeBitmap = (w: number, h: number): Bitmap => {
  const b: Bitmap = {
    width: w,
    height: h,
    closed: 0,
    close() {
      b.closed += 1;
    },
  };
  bitmaps.push(b);
  return b;
};

beforeEach(() => {
  for (const k of KEYS) saved[k] = g[k];
  bitmaps = [];
  ctxAvailable = true;
  blobResult = new Blob(['jpeg'], { type: 'image/jpeg' });
  bitmapFails = false;
  imageFails = false;
  revoked = [];
  src = { w: 4000, h: 3000 };
  canvasLog = { width: 0, height: 0, draws: [], toBlobArgs: [] };

  g.createImageBitmap = async (input: unknown) => {
    if (bitmapFails && !(typeof input === 'object' && input !== null && 'fromImage' in input)) {
      throw new Error('unsupported');
    }
    return makeBitmap(src.w, src.h);
  };
  g.document = {
    createElement: () => {
      const canvas = {
        get width() {
          return canvasLog.width;
        },
        set width(v: number) {
          canvasLog.width = v;
        },
        get height() {
          return canvasLog.height;
        },
        set height(v: number) {
          canvasLog.height = v;
        },
        getContext: () =>
          ctxAvailable
            ? {
                drawImage: (...args: unknown[]) => {
                  canvasLog.draws.push(args);
                },
              }
            : null,
        toBlob: (cb: (b: Blob | null) => void, type: string, quality: number) => {
          canvasLog.toBlobArgs = [type, quality];
          cb(blobResult);
        },
      };
      return canvas;
    },
  };
  g.URL = Object.assign(class {}, {
    createObjectURL: () => 'blob:fake',
    revokeObjectURL: (u: string) => revoked.push(u),
  });
  g.Image = class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    fromImage = true;
    set src(_: string) {
      queueMicrotask(() => (imageFails ? this.onerror?.() : this.onload?.()));
    }
  };
});

afterEach(() => {
  for (const k of KEYS) g[k] = saved[k];
});

const file = new Blob(['x']) as unknown as File;

describe('resizeImage 크기 계산', () => {
  it('긴 변을 1600 으로 줄이고 비율을 유지한다', async () => {
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [1600, 1200]);
    assert.deepEqual([canvasLog.width, canvasLog.height], [1600, 1200]);
  });

  it('세로 사진도 긴 변 기준이다', async () => {
    src = { w: 3000, h: 4000 };
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [1200, 1600]);
  });

  it('이미 작으면 키우지 않는다', async () => {
    src = { w: 800, h: 600 };
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [800, 600]);
  });

  it('긴 변이 정확히 1600 이면 그대로다', async () => {
    src = { w: 1600, h: 900 };
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [1600, 900]);
  });

  it('maxEdge 인자를 따른다', async () => {
    const r = await resizeImage(file, 400);
    assert.deepEqual([r.width, r.height], [400, 300]);
  });

  it('극단적 종횡비에서도 최소 1px 이다', async () => {
    src = { w: 10000, h: 1 };
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [1600, 1]);
  });

  it('maxEdge 가 커도 면적이 4096² 를 넘지 않게 줄인다', async () => {
    src = { w: 8000, h: 8000 };
    const r = await resizeImage(file, 8000);
    assert.ok(r.width * r.height <= 4096 * 4096 + 4096 * 2);
    assert.ok(r.width <= 4096 && r.height <= 4096);
    assert.equal(r.width, 4096);
    assert.equal(r.height, 4096);
  });

  it('면적이 한도 이하면 줄이지 않는다', async () => {
    src = { w: 4096, h: 4096 };
    const r = await resizeImage(file, 4096);
    assert.deepEqual([r.width, r.height], [4096, 4096]);
  });
});

describe('resizeImage 그리기·인코딩', () => {
  it('비트맵을 축소 크기로 그리고 JPEG 0.85 로 인코딩한다', async () => {
    const r = await resizeImage(file);
    assert.deepEqual(canvasLog.draws[0]!.slice(1), [0, 0, 1600, 1200]);
    assert.deepEqual(canvasLog.toBlobArgs, ['image/jpeg', 0.85]);
    assert.equal(r.blob, blobResult);
  });

  it('성공 시 비트맵을 한 번 닫는다', async () => {
    await resizeImage(file);
    assert.equal(bitmaps.length, 1);
    assert.equal(bitmaps[0]!.closed, 1);
  });

  it('2d 컨텍스트를 못 얻으면 던지고 비트맵은 닫는다', async () => {
    ctxAvailable = false;
    await assert.rejects(() => resizeImage(file), { message: 'canvas 2d 컨텍스트를 못 얻었다' });
    assert.equal(bitmaps[0]!.closed, 1);
  });

  it('toBlob 이 null 이면 던지고 비트맵은 닫는다', async () => {
    blobResult = null;
    await assert.rejects(() => resizeImage(file), { message: '이미지를 변환하지 못했다' });
    assert.equal(bitmaps[0]!.closed, 1);
  });
});

describe('resizeImage 디코딩 폴백', () => {
  it('createImageBitmap 이 실패하면 Image 요소 경로로 읽고 URL 을 해제한다', async () => {
    bitmapFails = true;
    const r = await resizeImage(file);
    assert.deepEqual([r.width, r.height], [1600, 1200]);
    assert.deepEqual(revoked, ['blob:fake']);
  });

  it('createImageBitmap 이 아예 없어도 Image 경로가 시도되며 실패하면 던진다', async () => {
    delete g.createImageBitmap;
    await assert.rejects(() => resizeImage(file));
    assert.deepEqual(revoked, ['blob:fake']);
  });

  it('Image 로드 실패는 메시지를 담아 던지고 URL 을 해제한다', async () => {
    bitmapFails = true;
    imageFails = true;
    await assert.rejects(() => resizeImage(file), { message: '이미지를 읽지 못했다' });
    assert.deepEqual(revoked, ['blob:fake']);
  });
});
