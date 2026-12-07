// 회귀·경계 — 뮤테이션 테스트와 전수 점검에서 나온 케이스.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerSubscription } from 'warding-api';

import { classify, filterEntries, formatElapsed, liveElapsedSeconds, quietView, QUIET_VISIBLE_CAP } from './classify';

const p = (name: string, team: string): PlayerSubscription => ({
  playerId: 1, playerName: name, playerImageUrl: '', role: '', teamId: 0, teamCode: team, teamName: '',
  teamImageUrl: `/${team}.png`, subscribed: true, startEnabled: true, endEnabled: true,
});

test('팀 코드가 Object 프로토타입 키와 같아도 빠지지 않는다 (회귀: `in` 연산자)', () => {
  const c = classify([p('a', 'constructor'), p('b', 'toString'), p('c', 'T1')], null);
  assert.deepEqual(c.teamCodes, ['constructor', 'toString', 'T1']);
  assert.equal(c.teamLogos['constructor'], '/constructor.png');
});

test('팀 코드가 __proto__ 여도 일반 키로 저장돼 한 번만 센다 (회귀: 프로토타입 setter)', () => {
  const c = classify([p('a', '__proto__'), p('b', '__proto__'), p('c', 'T1')], null);
  assert.deepEqual(c.teamCodes, ['__proto__', 'T1']);
  assert.equal(Object.getOwnPropertyDescriptor(c.teamLogos, '__proto__')?.value, '/__proto__.png');
});

test('formatElapsed: 음수·소수는 0 이상 정수로 접는다 (회귀)', () => {
  assert.equal(formatElapsed(-5), '0:00');
  assert.equal(formatElapsed(59.9), '0:59');
  assert.equal(formatElapsed(3600.5), '1:00:00');
});

test('liveElapsedSeconds: 시작 시각이 없으면 스냅샷, 있으면 둘 중 큰 값', () => {
  const now = new Date('2026-12-07T00:10:00Z');
  assert.equal(liveElapsedSeconds(30, null, now), 30);
  assert.equal(liveElapsedSeconds(30, new Date('2026-12-07T00:09:00Z'), now), 60);
  assert.equal(liveElapsedSeconds(300, new Date('2026-12-07T00:09:00Z'), now), 300);
  assert.equal(liveElapsedSeconds(60, new Date('2026-12-07T00:09:00Z'), now), 60);
});

test('quietView: 상한 정확히에서는 접히지 않고, 하나 넘으면 접힌다', () => {
  const mk = (n: number) => Array.from({ length: n }, (_, i) => ({ player: p(`n${i}`, 'T1'), status: 'quiet' as const }));
  assert.deepEqual(
    (({ visible, hidden, collapsible }) => ({ v: visible.length, hidden, collapsible }))(quietView(mk(QUIET_VISIBLE_CAP), false)),
    { v: QUIET_VISIBLE_CAP, hidden: 0, collapsible: false },
  );
  const six = quietView(mk(QUIET_VISIBLE_CAP + 1), false);
  assert.equal(six.visible.length, QUIET_VISIBLE_CAP);
  assert.equal(six.hidden, 1);
  assert.equal(six.collapsible, true);
  const open = quietView(mk(QUIET_VISIBLE_CAP + 1), true);
  assert.equal(open.visible.length, QUIET_VISIBLE_CAP + 1);
  assert.equal(open.hidden, 0);
});

test('filterEntries: 공백 검색어는 전체, 팀+검색은 AND, 대소문자 무시', () => {
  const list = [
    { player: p('Faker', 'T1'), status: 'quiet' as const },
    { player: p('Chovy', 'GEN'), status: 'quiet' as const },
  ];
  assert.equal(filterEntries(list, { query: '   ', teamCode: null }), list);
  assert.equal(filterEntries(list, { query: 'FAK', teamCode: null }).length, 1);
  assert.equal(filterEntries(list, { query: 'fak', teamCode: 'GEN' }).length, 0);
  assert.equal(filterEntries(list, { query: '', teamCode: 'GEN' })[0]?.player.playerName, 'Chovy');
});
