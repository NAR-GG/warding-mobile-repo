import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { langCookie, suggestedLocale } from './langSuggestion';

describe('suggestedLocale', () => {
  it('쿠키가 없고 한국어 화면에서 브라우저 첫 언어가 베트남어·영어면 그 언어를 제안한다', () => {
    assert.equal(suggestedLocale(['vi-VN', 'en'], '', 'ko'), 'vi');
    assert.equal(suggestedLocale(['en-US'], 'a=b', 'ko'), 'en');
  });

  it('브라우저 언어 목록에서 한국어가 먼저면 제안하지 않는다', () => {
    assert.equal(suggestedLocale(['ko-KR', 'en-US'], '', 'ko'), null);
  });

  it('지원하지 않는 언어는 건너뛰고 다음 지원 언어를 본다', () => {
    assert.equal(suggestedLocale(['ja-JP', 'vi'], '', 'ko'), 'vi');
    assert.equal(suggestedLocale(['ja-JP', 'fr'], '', 'ko'), null);
  });

  it('언어 쿠키가 이미 있으면 제안하지 않는다(선택·닫기 기록 포함)', () => {
    assert.equal(suggestedLocale(['vi'], 'x=1; warding_lang=ko', 'ko'), null);
    assert.equal(suggestedLocale(['vi'], 'warding_lang=vi', 'ko'), null);
  });

  it('이미 영어·베트남어 화면이면 제안하지 않는다', () => {
    assert.equal(suggestedLocale(['vi'], '', 'en'), null);
    assert.equal(suggestedLocale(['en'], '', 'vi'), null);
  });

  it('쿠키 문자열은 1년짜리 경로 전체 쿠키다', () => {
    assert.equal(langCookie('ko'), 'warding_lang=ko; path=/; max-age=31536000');
  });
});
