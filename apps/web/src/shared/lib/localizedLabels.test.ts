import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { positionLabel, timeAgoLocalized } from './localizedLabels';

const t = (key: string, values?: Record<string, string | number>): string =>
  values === undefined ? key : `${key}:${JSON.stringify(values)}`;

const now = new Date('2026-11-19T12:00:00Z');
const ago = (ms: number) => new Date(now.getTime() - ms);
const SEC = 1_000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('timeAgoLocalized', () => {
  it('null 이면 빈 문자열', () => {
    assert.equal(timeAgoLocalized(null, t, now), '');
  });

  it('1분 미만은 방금(미래 시각도 방금)', () => {
    assert.equal(timeAgoLocalized(ago(0), t, now), 'timeJustNow');
    assert.equal(timeAgoLocalized(ago(59 * SEC + 999), t, now), 'timeJustNow');
    assert.equal(timeAgoLocalized(ago(-5 * MIN), t, now), 'timeJustNow');
  });

  it('분 단위 경계', () => {
    assert.equal(timeAgoLocalized(ago(MIN), t, now), 'timeMinutes:{"count":1}');
    assert.equal(timeAgoLocalized(ago(59 * MIN + 59 * SEC), t, now), 'timeMinutes:{"count":59}');
  });

  it('시간 단위 경계', () => {
    assert.equal(timeAgoLocalized(ago(HOUR), t, now), 'timeHours:{"count":1}');
    assert.equal(timeAgoLocalized(ago(23 * HOUR + 59 * MIN), t, now), 'timeHours:{"count":23}');
  });

  it('일 단위 경계', () => {
    assert.equal(timeAgoLocalized(ago(DAY), t, now), 'timeDays:{"count":1}');
    assert.equal(timeAgoLocalized(ago(6 * DAY + 23 * HOUR), t, now), 'timeDays:{"count":6}');
  });

  it('7일부터는 날짜 표기이고 기본 오프셋은 KST 다', () => {
    const time = new Date('2026-11-11T16:00:00Z');
    assert.equal(timeAgoLocalized(time, t, now), '2026.11.12');
  });

  it('날짜 표기는 주어진 오프셋을 따른다', () => {
    const time = new Date('2026-11-11T16:00:00Z');
    assert.equal(timeAgoLocalized(time, t, now, 0), '2026.11.11');
  });

  it('정확히 7일 전이면 날짜 표기다', () => {
    assert.equal(timeAgoLocalized(ago(7 * DAY), t, now, 0), '2026.11.12');
  });

  it('now 를 생략해도 동작한다(방금)', () => {
    assert.equal(timeAgoLocalized(new Date(), t), 'timeJustNow');
  });
});

describe('positionLabel', () => {
  it('역할 코드를 번역 키로 바꾼다', () => {
    const cases: Array<[string, string]> = [
      ['TOP', 'posTop'],
      ['JUNGLE', 'posJungle'],
      ['MID', 'posMid'],
      ['MIDDLE', 'posMid'],
      ['BOTTOM', 'posBot'],
      ['BOT', 'posBot'],
      ['ADC', 'posBot'],
      ['SUPPORT', 'posSupport'],
      ['UTILITY', 'posSupport'],
    ];
    for (const [role, key] of cases) assert.equal(positionLabel(role, t), key, role);
  });

  it('소문자 입력도 같다', () => {
    assert.equal(positionLabel('jungle', t), 'posJungle');
  });

  it('모르는 값은 입력 그대로', () => {
    assert.equal(positionLabel('Flex', t), 'Flex');
    assert.equal(positionLabel('', t), '');
  });
});
