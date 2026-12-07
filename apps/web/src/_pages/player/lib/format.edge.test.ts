// 뮤테이션 테스트에서 살아남은 경계값 — 라벨 전환점·포지션 별칭·티어 문장·0 채움.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestTx } from '../../../shared/i18n/index.testing';

import {
  agoLabel,
  formatClock,
  formatCount,
  formatMonthDay,
  positionFromRole,
  stakeParts,
  tierCrest,
  winLossParts,
} from './format';

const t = createTestTx('ko', 'player');

test('formatCount: 천 단위 쉼표(로케일과 무관하게 en-US)', () => {
  assert.equal(formatCount(1234567), '1,234,567');
  assert.equal(formatCount(0), '0');
});

test('winLossParts: 둘 다 0 이면 null, 아니면 승 부분만 가른다(공백이 없으면 rest 는 빈 문자열)', () => {
  assert.equal(winLossParts(0, 0, t), null);
  assert.notEqual(winLossParts(0, 1, t), null);
  assert.notEqual(winLossParts(1, 0, t), null);
  assert.deepEqual(winLossParts(3, 2, t), { win: '3승', rest: ' 2패' });
  const noSpace = (() => 'ABC') as unknown as typeof t;
  assert.deepEqual(winLossParts(1, 1, noSpace), { win: 'ABC', rest: '' });
  const leadingSpace = (() => ' ABC') as unknown as typeof t;
  assert.deepEqual(winLossParts(1, 1, leadingSpace), { win: '', rest: ' ABC' });
});

test('positionFromRole: 별칭과 대소문자, 모르는 값은 그대로', () => {
  const p = (r: string) => positionFromRole(r, t);
  assert.equal(p('top'), t('laneTop'));
  assert.equal(p('JUNGLE'), t('laneJungle'));
  assert.equal(p('jungle'), t('laneJungle'));
  assert.equal(p('MID'), t('laneMid'));
  assert.equal(p('Middle'), t('laneMid'));
  for (const r of ['BOTTOM', 'bot', 'ADC']) assert.equal(p(r), t('laneBot'), r);
  for (const r of ['SUPPORT', 'utility']) assert.equal(p(r), t('laneSupport'), r);
  assert.equal(p('Coach'), 'Coach');
  assert.equal(p(''), '');
  // 서로 다른 라벨이어야 별칭이 엉뚱한 레인으로 가지 않는다
  assert.equal(new Set([p('TOP'), p('JUNGLE'), p('MID'), p('BOT'), p('SUPPORT')]).size, 5);
});

test('시각은 KST 로, 한 자리 시·분은 0 을 채운다', () => {
  assert.equal(formatClock(new Date('2026-12-07T15:05:00Z')), '00:05'); // KST 00:05
  assert.equal(formatClock(new Date('2026-12-07T00:00:00Z')), '09:00');
  assert.equal(formatClock(new Date('2026-12-07T14:59:00Z')), '23:59');
  assert.equal(formatMonthDay(new Date('2026-12-07T15:00:00Z')), '12월 8일');
  assert.equal(formatMonthDay(new Date('2026-12-07T15:00:00Z'), 'en'), 'Dec 8');
});

const NOW = new Date('2026-12-20T00:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;

test('agoLabel: 분·시간·일 경계에서 정확히 다음 단위로 넘어간다', () => {
  assert.equal(agoLabel(at(59_999), NOW, t), t('justNow'));
  assert.equal(agoLabel(at(MIN), NOW, t), t('minutesAgo', { minutes: 1 }));
  assert.equal(agoLabel(at(59 * MIN), NOW, t), t('minutesAgo', { minutes: 59 }));
  assert.equal(agoLabel(at(60 * MIN), NOW, t), t('hoursAgo', { hours: 1 }));
  assert.equal(agoLabel(at(23 * 60 * MIN + 59 * MIN), NOW, t), t('hoursAgo', { hours: 23 }));
  assert.equal(agoLabel(at(24 * 60 * MIN), NOW, t), t('daysAgo', { days: 1 }));
  assert.equal(agoLabel(at(6 * 24 * 60 * MIN + 23 * 60 * MIN), NOW, t), t('daysAgo', { days: 6 }));
  assert.equal(agoLabel(at(7 * 24 * 60 * MIN), NOW, t), '2026.12.13');
  assert.equal(agoLabel(null, NOW, t), '');
  assert.equal(agoLabel(new Date(NOW.getTime() + 5 * MIN), NOW, t), t('justNow'));
});

test('agoLabel: 날짜 표기는 KST 이고 월·일에 0 을 채운다', () => {
  const now = new Date('2026-12-20T00:00:00Z');
  assert.equal(agoLabel(new Date('2026-01-04T15:30:00Z'), now, t), '2026.01.05'); // KST 01-05 00:30
  assert.equal(agoLabel(new Date('2026-03-09T00:00:00Z'), now, t), '2026.03.09');
});

test('stakeParts: 첫 공백 뒤만 굵게, 공백이 없으면 전부 head', () => {
  assert.deepEqual(stakeParts('우승 트로피'), { head: '우승 ', bold: '트로피' });
  assert.deepEqual(stakeParts('트로피'), { head: '트로피', bold: '' });
  assert.deepEqual(stakeParts(' 앞공백'), { head: ' ', bold: '앞공백' });
});

test('tierCrest: 모든 티어·별칭과 약어, 공백 정리, 모르면 null', () => {
  const cases: [string, string, string][] = [
    ['Iron 10LP', 'iron', 'I'],
    ['bronze', 'bronze', 'B'],
    ['SILVER 1', 'silver', 'S'],
    ['Gold 5LP', 'gold', 'G'],
    ['Platinum', 'platinum', 'P'],
    ['Emerald', 'emerald', 'E'],
    ['Diamond 2', 'diamond', 'D'],
    ['Master 75LP', 'master', 'M'],
    ['Grandmaster 300LP', 'grandmaster', 'GM'],
    ['GM 300LP', 'grandmaster', 'GM'],
    ['Challenger 900LP', 'challenger', 'C'],
    ['ch 900LP', 'challenger', 'C'],
  ];
  for (const [input, asset, short] of cases) {
    const r = tierCrest(input);
    assert.equal(r?.asset, asset, input);
    assert.equal(r?.label.split(' ')[0], short, input);
  }
  assert.deepEqual(tierCrest('  Master   75LP  '), { asset: 'master', label: 'M 75LP' });
  assert.deepEqual(tierCrest('Master\t75LP'), { asset: 'master', label: 'M 75LP' });
  assert.deepEqual(tierCrest('Master'), { asset: 'master', label: 'M' });
  assert.equal(tierCrest('Unranked'), null);
  assert.equal(tierCrest(''), null);
  assert.equal(tierCrest(null), null);
});
