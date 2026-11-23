import test from 'node:test';
import assert from 'node:assert/strict';

import {
  collapsedRest,
  effectiveBracketView,
  formatElapsed,
  groupLabel,
  liveElapsedSeconds,
  liveFirst,
  minutesAgoLabel,
  parseDismissed,
  pickLeague,
  postAgoLabel,
  soloCardState,
  standingsChips,
  todayLabel,
} from './rules';

const live = { name: 'a' } as never;
const done = { name: 'b' } as never;

test('솔랭 카드 상태: 구독 0 → 빈 카드, 끝난 경기만 있어도 active, 둘 다 0 → 조용한 줄', () => {
  assert.equal(soloCardState(0, [live], [done]), 'noSubscription');
  assert.equal(soloCardState(3, [], [done]), 'active');
  assert.equal(soloCardState(3, [live], []), 'active');
  assert.equal(soloCardState(3, [], []), 'noneActive');
});

test('경과 초: 시작 시각이 있으면 기기 시계, 스냅샷보다 줄지 않는다', () => {
  const now = new Date('2026-11-24T12:10:00Z');
  assert.equal(liveElapsedSeconds(null, 90, now), 90);
  assert.equal(liveElapsedSeconds(new Date('2026-11-24T12:00:00Z'), 90, now), 600);
  // 기기 시계가 느려 계산값(10초)이 스냅샷(90)보다 작으면 스냅샷
  assert.equal(liveElapsedSeconds(new Date('2026-11-24T12:09:50Z'), 90, now), 90);
});

test('경과 표기 m:ss / h:mm:ss', () => {
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(65), '1:05');
  assert.equal(formatElapsed(3725), '1:02:05');
  assert.equal(formatElapsed(-3), '0:00');
});

test('N분/N시간/N일 전 경계', () => {
  assert.equal(minutesAgoLabel(0), '0분 전');
  assert.equal(minutesAgoLabel(59), '59분 전');
  assert.equal(minutesAgoLabel(60), '1시간 전');
  assert.equal(minutesAgoLabel(60 * 24 - 1), '23시간 전');
  assert.equal(minutesAgoLabel(60 * 24 * 2), '2일 전');
  assert.equal(minutesAgoLabel(-5), '0분 전');
});

test('커뮤니티 글 시각은 시간 단위로만 자른다', () => {
  const now = new Date('2026-11-24T12:00:00Z');
  assert.equal(postAgoLabel(null, now), '');
  assert.equal(postAgoLabel(new Date('2026-11-24T11:30:00Z'), now), '방금');
  assert.equal(postAgoLabel(new Date('2026-11-24T09:00:00Z'), now), '3시간 전');
  assert.equal(postAgoLabel(new Date('2026-11-22T12:00:00Z'), now), '2일 전');
});

test('오늘 경기: 진행 중을 앞으로, 나머지는 서버 순서 유지', () => {
  const ms = [
    { id: 1, matchStatus: 'upcoming' },
    { id: 2, matchStatus: 'live' },
    { id: 3, matchStatus: 'completed' },
    { id: 4, matchStatus: 'live' },
  ];
  assert.deepEqual(
    liveFirst(ms, (s) => s === 'live').map((m) => m.id),
    [2, 4, 1, 3],
  );
});

test('순위표 칩: ALL 과 standings 정보가 없는 리그는 뺀다', () => {
  const ls = [
    { code: 'ALL', standings: null },
    { code: 'WORLDS', standings: true },
    { code: 'CBLOL', standings: null },
    { code: 'LPL', standings: false },
  ];
  assert.deepEqual(
    standingsChips(ls).map((l) => l.code),
    ['WORLDS', 'LPL'],
  );
});

test('기본 리그: 요청 > 서버 기본 > 첫 번째, 고를 수 없는 리그는 건너뛴다', () => {
  const chips = [
    { code: 'WORLDS', standings: true },
    { code: 'LPL', standings: false },
    { code: 'LCK', standings: true },
  ];
  assert.equal(pickLeague(chips, 'LCK', 'WORLDS'), 'LCK');
  assert.equal(pickLeague(chips, 'LPL', 'WORLDS'), 'WORLDS');
  assert.equal(pickLeague(chips, undefined, 'LPL'), 'WORLDS');
  assert.equal(pickLeague([{ code: 'LPL', standings: false }], undefined, 'LPL'), null);
});

test('접힘: 첫 그룹만 보이고 나머지 팀 수를 센다', () => {
  const groups = [{ rows: [1, 2, 3] }, { rows: [4, 5] }, { rows: [6] }];
  const { rest, restCount } = collapsedRest(groups);
  assert.equal(rest.length, 2);
  assert.equal(restCount, 3);
  assert.equal(collapsedRest([{ rows: [1] }]).restCount, 0);
});

test('그룹 라벨', () => {
  assert.equal(groupLabel('LEGEND'), '레전드 그룹');
  assert.equal(groupLabel('rise'), '라이즈 그룹');
  assert.equal(groupLabel('스위스 스테이지'), null);
});

test('대진 뷰: 한쪽만 있으면 있는 쪽', () => {
  assert.equal(effectiveBracketView(false, true, 'swiss'), 'knockout');
  assert.equal(effectiveBracketView(true, false, 'knockout'), 'swiss');
  assert.equal(effectiveBracketView(true, true, 'knockout'), 'knockout');
});

test('오늘 라벨은 KST 기준', () => {
  // UTC 15:00 = KST 다음 날 00:00
  assert.equal(todayLabel(new Date('2026-11-23T15:00:00Z')), '11월 24일');
  assert.equal(todayLabel(new Date('2026-11-23T14:59:00Z')), '11월 23일');
});

test('닫은 공지: 깨진 저장값은 빈 집합', () => {
  assert.deepEqual([...parseDismissed('[1,2,"x"]')], [1, 2]);
  assert.equal(parseDismissed(null).size, 0);
  assert.equal(parseDismissed('{oops').size, 0);
  assert.equal(parseDismissed('{"a":1}').size, 0);
});
