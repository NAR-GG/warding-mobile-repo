import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { uploadToCloudinary, type CloudinarySignature } from './uploadImage';

const sig: CloudinarySignature = {
  uploadUrl: 'https://upload.example.test/v1/image/upload',
  apiKey: 'key-1',
  timestamp: 1700000000,
  publicId: 'posts/abc',
  overwrite: true,
  signature: 'sig-1',
};

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; init: RequestInit }>;
let respond: () => Response;

beforeEach(() => {
  calls = [];
  respond = () => Response.json({ secure_url: 'https://cdn.example.test/a.jpg' });
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return respond();
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('uploadToCloudinary', () => {
  it('서명 필드를 폼으로 POST 하고 secure_url 을 돌려준다', async () => {
    const url = await uploadToCloudinary(sig, new Blob(['abc'], { type: 'image/jpeg' }));
    assert.equal(url, 'https://cdn.example.test/a.jpg');
    assert.equal(calls.length, 1);
    assert.equal(calls[0]!.url, sig.uploadUrl);
    assert.equal(calls[0]!.init.method, 'POST');
    const form = calls[0]!.init.body as FormData;
    assert.equal(form.get('api_key'), 'key-1');
    assert.equal(form.get('timestamp'), '1700000000');
    assert.equal(form.get('public_id'), 'posts/abc');
    assert.equal(form.get('overwrite'), 'true');
    assert.equal(form.get('signature'), 'sig-1');
  });

  it('파일은 기본 이름 image.jpg 로 실린다', async () => {
    await uploadToCloudinary(sig, new Blob(['abc']));
    const file = (calls[0]!.init.body as FormData).get('file') as File;
    assert.equal(file.name, 'image.jpg');
    assert.equal(await file.text(), 'abc');
  });

  it('파일 이름을 지정할 수 있다', async () => {
    await uploadToCloudinary(sig, new Blob(['x']), 'pic.png');
    const file = (calls[0]!.init.body as FormData).get('file') as File;
    assert.equal(file.name, 'pic.png');
  });

  it('overwrite false 는 문자열 false 로 간다', async () => {
    await uploadToCloudinary({ ...sig, overwrite: false }, new Blob(['x']));
    assert.equal((calls[0]!.init.body as FormData).get('overwrite'), 'false');
  });

  it('HTTP 오류는 상태 코드를 담아 던진다', async () => {
    respond = () => new Response('no', { status: 401 });
    await assert.rejects(() => uploadToCloudinary(sig, new Blob(['x'])), {
      message: 'Cloudinary 업로드 실패 (401)',
    });
  });

  it('secure_url 이 없거나 문자열이 아니거나 비어 있으면 던진다', async () => {
    for (const body of [{}, { secure_url: 123 }, { secure_url: '' }, { secure_url: null }, null, 'text', []]) {
      respond = () => Response.json(body);
      await assert.rejects(
        () => uploadToCloudinary(sig, new Blob(['x'])),
        { message: 'Cloudinary 응답에 secure_url 이 없다' },
        JSON.stringify(body),
      );
    }
  });

  it('응답이 JSON 이 아니면 그대로 던진다', async () => {
    respond = () => new Response('not json', { status: 200 });
    await assert.rejects(() => uploadToCloudinary(sig, new Blob(['x'])));
  });

  it('네트워크 오류는 그대로 전파한다', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('offline');
    }) as typeof fetch;
    await assert.rejects(() => uploadToCloudinary(sig, new Blob(['x'])), { message: 'offline' });
  });
});
