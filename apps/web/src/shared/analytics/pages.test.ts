import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import { ANALYTICS_PAGE } from '../bridge/analyticsNames';
import { PAGE_ROUTES, pageOfPath } from './pages';

const MOBILE = fileURLToPath(new URL('../../../../mobile/lib/', import.meta.url));
const dartEvents = `${MOBILE}core/util/analytics_events.dart`;
const dartRoutes = `${MOBILE}app/navigation/webview_routes.dart`;
const dartAvailable = existsSync(dartEvents) && existsSync(dartRoutes);

const dartPageValues = (): Set<string> => {
  const src = readFileSync(dartEvents, 'utf8');
  const block = /class AnalyticsPage \{([\s\S]*?)\n\}/.exec(src)?.[1] ?? '';
  return new Set([...block.matchAll(/static const String \w+ = '([a-z_]+)';/g)].map((m) => m[1]!));
};

const dartWebPaths = (): string[] => {
  const src = readFileSync(dartRoutes, 'utf8');
  return [...src.matchAll(/WebRoute\(\s*path:\s*'([^']+)'/g)].map((m) => m[1]!.split('?')[0]!);
};

test('경로 패턴: 동적 구간과 끝 슬래시', () => {
  assert.equal(pageOfPath('/'), 'home');
  assert.equal(pageOfPath('/home'), 'home');
  assert.equal(pageOfPath('/community'), 'community');
  assert.equal(pageOfPath('/community/'), 'community');
  assert.equal(pageOfPath('/community/post/194'), 'post_detail');
  assert.equal(pageOfPath('/community/search'), 'community_search');
  assert.equal(pageOfPath('/community/write'), 'post_write');
  assert.equal(pageOfPath('/match/113990000000000001'), 'match_detail');
  assert.equal(pageOfPath('/my-activity/posts'), 'my_community_activity');
  assert.equal(pageOfPath('/rating/12/3'), 'player_rating');
  assert.equal(pageOfPath('/player/7'), 'player_detail');
  assert.equal(pageOfPath('/my-player'), 'my_player');
  assert.equal(pageOfPath('/my-players'), 'my_players');
  assert.equal(pageOfPath('/subscription-feed'), 'subscription');
});

test('매핑이 없거나 모양이 다른 경로는 null', () => {
  assert.equal(pageOfPath('/unknown'), null);
  assert.equal(pageOfPath('/community/post'), null);
  assert.equal(pageOfPath('/community/post/1/2'), null);
  assert.equal(pageOfPath('/rating/1'), null);
  assert.equal(pageOfPath('/player'), null);
  assert.equal(pageOfPath(''), null);
});

test('패턴 중복이 없고, 모든 값이 브리지 이름 목록에 있다', () => {
  const patterns = PAGE_ROUTES.map(([p]) => p);
  assert.equal(new Set(patterns).size, patterns.length);
  const known = new Set<string>(Object.values(ANALYTICS_PAGE));
  for (const [, page] of PAGE_ROUTES) assert.ok(known.has(page), page);
});

test('Dart AnalyticsPage 와 짝: 웹 매핑 값은 전부 Dart 에 있다', { skip: !dartAvailable }, () => {
  const dart = dartPageValues();
  for (const [, page] of PAGE_ROUTES) assert.ok(dart.has(page), `Dart AnalyticsPage 에 없음: ${page}`);
  for (const name of Object.values(ANALYTICS_PAGE)) assert.ok(dart.has(name), `Dart AnalyticsPage 에 없음: ${name}`);
});

test('Dart webview_routes.dart 의 모든 WebRoute 경로가 매핑된다', { skip: !dartAvailable }, () => {
  const paths = dartWebPaths();
  assert.ok(paths.length >= 25, `WebRoute 를 읽지 못했다: ${paths.length}`);
  for (const path of paths) {
    const concrete = path.replace(/:[A-Za-z]+/g, '1');
    assert.notEqual(pageOfPath(concrete), null, `매핑 없음: ${path}`);
  }
});
