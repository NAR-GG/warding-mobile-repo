import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_LOCALE, LANG_COOKIE, LOCALES, parseLocale } from './locale';

describe('locale', () => {
  it('상수 값', () => {
    assert.deepEqual([...LOCALES], ['ko', 'en', 'vi']);
    assert.equal(DEFAULT_LOCALE, 'ko');
    assert.equal(LANG_COOKIE, 'warding_lang');
  });

  it('지원 로케일은 그대로 돌려준다', () => {
    assert.equal(parseLocale('ko'), 'ko');
    assert.equal(parseLocale('en'), 'en');
  });

  it('null·undefined·빈 문자열·모르는 값은 기본 로케일이다', () => {
    assert.equal(parseLocale(null), 'ko');
    assert.equal(parseLocale(undefined), 'ko');
    assert.equal(parseLocale(''), 'ko');
    assert.equal(parseLocale('fr'), 'ko');
  });

  it('대소문자·공백·지역 코드는 정확 일치가 아니라 기본값이다', () => {
    assert.equal(parseLocale('EN'), 'ko');
    assert.equal(parseLocale('en-US'), 'ko');
    assert.equal(parseLocale(' en'), 'ko');
  });
});
