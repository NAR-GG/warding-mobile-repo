import assert from 'node:assert/strict';
import test from 'node:test';

import { INFO_FIELDS } from './types';

test('잠금 필드는 본명·생년월일·국적·출신지·소속 순서', () => {
  assert.deepEqual([...INFO_FIELDS], ['realName', 'birth', 'nationality', 'hometown', 'team']);
});

test('잠금 필드 이름은 중복이 없다', () => {
  assert.equal(new Set(INFO_FIELDS).size, INFO_FIELDS.length);
});
