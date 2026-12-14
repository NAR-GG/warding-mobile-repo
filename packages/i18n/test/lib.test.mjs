import assert from 'node:assert/strict';
import { test } from 'node:test';

import { arbKeyFromPath, toArb, toWeb, validate } from '../lib.mjs';

const items = [
  { scope: 'shared', arbKey: 'weekdayMon', webPaths: ['schedule.weekMon', 'feed.weekMon'], ko: '월', en: 'Mon', vi: 'Mon' },
  {
    scope: 'native',
    arbKey: 'setLabel',
    ko: '세트 {order}',
    en: 'Set {order}', vi: 'Set {order}',
    placeholders: { order: { type: 'int' } },
  },
  {
    scope: 'native',
    arbKey: 'rankBody',
    ko: '{champion}{particle} 플레이 중',
    en: 'Playing {champion}', vi: 'Playing {champion}',
    description: '설명',
    placeholders: { champion: { type: 'String' }, particle: { type: 'String' } },
  },
  {
    scope: 'native',
    arbKey: 'count',
    ko: '{count}명',
    en: '{count}', vi: '{count}',
    placeholders: { count: { type: 'int', format: 'decimalPattern' } },
  },
  { scope: 'web', webPaths: ['mypage.title'], ko: '마이 페이지', en: 'My Page', vi: 'My Page' },
];

test('shared 항목은 ARB 와 웹 양쪽에 나간다', () => {
  for (const locale of ['ko', 'en', 'vi']) {
    const arb = JSON.parse(toArb(items, locale));
    const web = JSON.parse(toWeb(items, locale));
    const mon = locale === 'ko' ? '월' : 'Mon';
    assert.equal(arb.weekdayMon, mon);
    assert.equal(web.schedule.weekMon, mon);
    assert.equal(web.feed.weekMon, mon);
  }
});

test('native 항목은 ARB 에만, web 항목은 웹에만 나간다', () => {
  const arb = JSON.parse(toArb(items, 'ko'));
  const web = JSON.parse(toWeb(items, 'ko'));
  assert.ok('setLabel' in arb);
  assert.equal(JSON.stringify(web).includes('세트'), false);
  assert.equal(web.mypage.title, '마이 페이지');
  assert.equal(JSON.stringify(arb).includes('마이 페이지'), false);
});

test('ARB 는 @@locale 이 맨 앞이고 항목 순서를 지킨다', () => {
  const keys = Object.keys(JSON.parse(toArb(items, 'ko'))).filter((k) => !k.startsWith('@') || k === '@@locale');
  assert.deepEqual(keys, ['@@locale', 'weekdayMon', 'setLabel', 'rankBody', 'count']);
});

test('플레이스홀더 타입·format 이 @키 메타로 나간다', () => {
  const arb = JSON.parse(toArb(items, 'ko'));
  assert.deepEqual(arb['@setLabel'], { placeholders: { order: { type: 'int' } } });
  assert.deepEqual(arb['@count'].placeholders.count, { type: 'int', format: 'decimalPattern' });
  assert.equal('@weekdayMon' in arb, false);
});

test('description 은 ko ARB 에만 붙고, en 메타는 값에 쓰인 플레이스홀더만 가진다', () => {
  const ko = JSON.parse(toArb(items, 'ko'));
  const en = JSON.parse(toArb(items, 'en'));
  assert.equal(ko['@rankBody'].description, '설명');
  assert.deepEqual(Object.keys(ko['@rankBody'].placeholders), ['champion', 'particle']);
  assert.equal(en['@rankBody'].description, undefined);
  assert.deepEqual(Object.keys(en['@rankBody'].placeholders), ['champion']);
});

test('웹 경로는 점으로 중첩된다', () => {
  const web = JSON.parse(toWeb([{ scope: 'web', webPaths: ['a.b.c'], ko: '값', en: 'v', vi: 'v' }], 'ko'));
  assert.deepEqual(web, { a: { b: { c: '값' } } });
});

test('올바른 소스는 오류가 없다', () => {
  assert.deepEqual(validate(items), []);
});

test('잘못된 소스를 잡는다', () => {
  const bad = (item) => validate([...items, item]);
  assert.match(bad({ scope: 'x', ko: 'a', en: 'a', vi: 'a' })[0], /scope/);
  assert.match(bad({ scope: 'native', arbKey: 'weekdayMon', ko: 'a', en: 'a', vi: 'a' })[0], /arbKey 가 중복/);
  assert.match(bad({ scope: 'web', webPaths: ['schedule.weekMon'], ko: 'a', en: 'a', vi: 'a' })[0], /중복/);
  assert.match(bad({ scope: 'web', webPaths: ['schedule.weekMon.x'], ko: 'a', en: 'a', vi: 'a' })[0], /하위 경로/);
  assert.match(bad({ scope: 'native', arbKey: 'x1', ko: '{a}', en: '{a}', vi: '{a}' })[0], /선언되지 않았다/);
  assert.match(bad({ scope: 'native', arbKey: 'x2', ko: 'a', en: 'a', vi: 'a', placeholders: { a: { type: 'int' } } })[0], /ko 값에 없다/);
  assert.match(bad({ scope: 'shared', arbKey: 'x3', ko: 'a', en: 'a', vi: 'a' })[0], /webPaths/);
  assert.match(bad({ scope: 'native', arbKey: 'x4', webPaths: ['p.q'], ko: 'a', en: 'a', vi: 'a' })[0], /webPaths 를 쓰지 않는다/);
  assert.match(bad({ scope: 'web', webPaths: ['p.q'], arbKey: 'x5', ko: 'a', en: 'a', vi: 'a' })[0], /arbKey 를 쓰지 않는다/);
  assert.match(bad({ scope: 'web', webPaths: ['p.q'], ko: '', en: 'a', vi: 'a' })[0], /ko 값이 비어/);
});

test('shared 항목의 ARB 키는 webPaths[0] 에서 정해진다', () => {
  assert.equal(arbKeyFromPath('home.shortsAll'), 'homeShortsAll');
  const shared = [{ scope: 'shared', webPaths: ['matchAlarm.setStart', 'feed.setStart'], ko: '시작', en: 'Start', vi: 'Start' }];
  assert.deepEqual(validate(shared), []);
  assert.equal(JSON.parse(toArb(shared, 'ko')).matchAlarmSetStart, '시작');
});

test('shared 의 arbKey 는 규칙과 다를 때만 쓴다', () => {
  const same = [{ scope: 'shared', arbKey: 'homeAll', webPaths: ['home.all'], ko: '전체', en: 'All', vi: 'All' }];
  assert.ok(validate(same).some((error) => error.includes('생략한다')));
  const other = [{ scope: 'shared', arbKey: 'allLabel', webPaths: ['home.all'], ko: '전체', en: 'All', vi: 'All' }];
  assert.deepEqual(validate(other), []);
});
