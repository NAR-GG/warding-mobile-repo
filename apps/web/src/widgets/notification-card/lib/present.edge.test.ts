// 뮤테이션 테스트에서 살아남은 분기 — 아이콘 표·받침 판정 경계·솔랭 종료 문구.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createTranslator } from 'next-intl';
import { toMemberNotification } from 'warding-api';

import ko from '../../../shared/i18n/messages/ko.json';
import type { Translate } from '../../../shared/lib/time/timeAgo';
import { particleEuro, toView } from './present';

/** KST 벽시계 시각 → 순간. 테스트가 실행 기기 시간대에 흔들리지 않게 한다(기본 오프셋이 KST). */
const kst = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(Date.UTC(y, m - 1, d, h - 9, mi));

const T = createTranslator({ locale: 'ko', messages: ko }) as unknown as Translate;
const NOW = kst(2026, 11, 23, 17, 0);
const mk = (type: string, data: Record<string, string> = {}) =>
  toMemberNotification({ id: 1, type, title: 'T', body: 'B', createdAt: kst(2026, 11, 23, 16, 6).toISOString(), data });
const view = (type: string, data?: Record<string, string>) => toView(mk(type, data), NOW, T);

test('종류별 아이콘 경로와 크기', () => {
  const rows: [string, string, number][] = [
    ['SET_START', '/icons/play.svg', 44],
    ['SET_END', '/icons/closing.svg', 44],
    ['LIVE_EVENT', '/icons/pause.svg', 44],
    ['COMMUNITY_LIKE', '/icons/empty-heart.svg', 22],
    ['COMMUNITY_COMMENT', '/icons/message-circle-heart.svg', 26],
    ['COMMUNITY_REPLY', '/icons/message-circle-heart.svg', 26],
    ['COMMUNITY_REPORT_RESULT', '/icons/bell.svg', 26],
    ['COMMUNITY_RESTRICTION', '/icons/bell.svg', 26],
  ];
  for (const [type, icon, size] of rows) {
    const v = view(type);
    assert.equal(v.icon, icon, type);
    assert.equal(v.iconSize, size, type);
    assert.equal(v.title, 'T');
    assert.equal(v.body, 'B');
  }
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', { playerName: 'A' }).icon, '/icons/headset.svg');
});

test('particleEuro: 빈 문자열·비한글·한글 범위 경계(가 / 힣)', () => {
  assert.equal(particleEuro(''), '으로');
  assert.equal(particleEuro('A'), '으로');
  assert.equal(particleEuro('ㄱ'), '으로'); // 자모(0x3131)는 음절이 아니다
  assert.equal(particleEuro('꯿'), '으로'); // 0xac00 바로 아래
  assert.equal(particleEuro('가'), '로'); // 0xac00 = 첫 음절, 받침 없음
  assert.equal(particleEuro('힣'), '으로'); // 0xd7a3 = 마지막 음절(ㅎ 받침)
  assert.equal(particleEuro('힤'), '으로'); // 0xd7a3 바로 위
  assert.equal(particleEuro('갈'), '로'); // ㄹ 받침(8)
  assert.equal(particleEuro('각'), '으로');
  assert.equal(particleEuro('Ahri아칼리'), '로');
});

test('솔랭 종료: 1분 미만은 시간을 생략하고, 정확히 1분부터 붙인다', () => {
  const base = { eventType: 'END', playerName: 'D', championName: '자야', win: 'true', kda: '1/2/3' };
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', { ...base, gameDurationSeconds: '59' }).body, '자야로 승리 · 1/2/3');
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', { ...base, gameDurationSeconds: '60' }).body, '자야로 승리 · 1/2/3 · 1분');
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', base).body, '자야로 승리 · 1/2/3');
});

test('솔랭 종료: KDA 가 없거나 빈 값이면 ` · ` 를 붙이지 않는다', () => {
  const base = { eventType: 'END', playerName: 'D', championName: '자야', win: 'false', gameDurationSeconds: '120' };
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', base).body, '자야로 패배 · 2분');
  assert.equal(view('PLAYER_SOLO_RANK_STARTED', { ...base, kda: '' }).body, '자야로 패배 · 2분');
});

test('솔랭 시작: 한국어는 조사(로/으로)를 붙인다, 영어는 붙이지 않는다', () => {
  const data = { eventType: 'START', playerName: 'D', championName: '아칼리', queueType: '솔로랭크' };
  const ko1 = view('PLAYER_SOLO_RANK_STARTED', data).body;
  assert.ok(ko1.includes('아칼리로'), ko1);
  const en = toView(mk('PLAYER_SOLO_RANK_STARTED', data), NOW, T, 'en').body;
  assert.ok(en.startsWith('Akali '), en); // 챔피언 이름이 영어로, 조사 없이
  assert.ok(!en.includes('Akali로') && !en.includes('Akali으로'), en);
});
