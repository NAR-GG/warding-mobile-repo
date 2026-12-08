import assert from 'node:assert/strict';
import test from 'node:test';

import { groupLabel, parseDismissed, pickBannerNotice, teamShorts } from './rules';
import { shortsFeedRoute } from './shortsRoute';

test('Dart notice_banner_viewmodel_test — 닫지 않은 것 중 첫 공지를 고른다', () => {
  const notices = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(pickBannerNotice(notices, new Set([1])), { id: 2 });
  assert.deepEqual(pickBannerNotice(notices, new Set()), { id: 1 });
});

test('Dart notice_banner_viewmodel_test — 전부 닫았거나 공지가 없으면 배너를 숨긴다', () => {
  assert.equal(pickBannerNotice([{ id: 1 }, { id: 2 }], new Set([1, 2])), null);
  assert.equal(pickBannerNotice([], new Set()), null);
});

test('공지를 닫으면 다음 공지가 이어서 보인다', () => {
  const notices = [{ id: 1 }, { id: 2 }];
  const dismissed = parseDismissed('[1]');
  assert.deepEqual(pickBannerNotice(notices, dismissed), { id: 2 });
});

test('Dart standings_group_label_test — 아는 LCK 코드는 키로 바꾸고 대소문자를 같게 본다', () => {
  assert.deepEqual(groupLabel('LEGEND'), { key: 'legendGroup' });
  assert.deepEqual(groupLabel('RISE'), { key: 'riseGroup' });
  assert.deepEqual(groupLabel('legend'), { key: 'legendGroup' });
});

test('Dart standings_group_label_test — 영숫자 기호 하나면 대문자 기호로 "그룹" 을 붙일 대상이 된다', () => {
  for (const [name, symbol] of [['A', 'A'], ['B', 'B'], ['1', '1'], ['a', 'A']] as const) {
    assert.deepEqual(groupLabel(name), { symbol }, name);
  }
});

test('Dart standings_group_label_test — 짧은 한글·읽을 수 있는 문구·처음 보는 코드는 그대로 둔다', () => {
  for (const name of ['결승', '4강', '그룹 스테이지', '플레이-인', 'CHALLENGE']) {
    assert.deepEqual(groupLabel(name), { text: name }, name);
  }
});

test('Dart standings_group_label_test — 비었거나 공백뿐이면 null, 앞뒤 공백은 뗀다', () => {
  assert.equal(groupLabel(''), null);
  assert.equal(groupLabel('   '), null);
  assert.deepEqual(groupLabel('  RISE  '), { key: 'riseGroup' });
  assert.deepEqual(groupLabel(' A '), { symbol: 'A' });
});

test('Dart shorts_summary_viewmodel_test — 내 팀은 응답의 teamCode 로 다시 거른다(팀 코드 없는 공식 채널 제외)', () => {
  const videos = [
    { id: 'a', teamCode: 'hle' },
    { id: 'b', teamCode: '' },
    { id: 'c', teamCode: 'dk' },
  ];
  assert.deepEqual(teamShorts(videos, 'hle').map((v) => v.id), ['a']);
});

test('Dart shorts_summary_viewmodel_test — 카드 수를 넘으면 자른다', () => {
  const videos = Array.from({ length: 15 }, (_, i) => ({ id: i, teamCode: 'hle' }));
  assert.equal(teamShorts(videos, 'hle').length, 10);
  assert.equal(teamShorts(videos, 'hle', 3).length, 3);
});

test('피드는 전체 10개·내 팀 30개 크기로 이어 받는다(Dart fetchSize)', () => {
  const size = (team: boolean) => new URLSearchParams(shortsFeedRoute({ videos: [], start: 0, team, teamCode: null }).split('?')[1]).get('size');
  assert.equal(size(false), '10');
  assert.equal(size(true), '30');
});
