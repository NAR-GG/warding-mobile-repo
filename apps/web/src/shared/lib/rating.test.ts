import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { laneIconPath, positionFromRole, sideFromTeamSide, starFills } from './rating';

describe('sideFromTeamSide', () => {
  it('RED 는 대소문자 무관하게 red 다', () => {
    assert.equal(sideFromTeamSide('RED'), 'red');
    assert.equal(sideFromTeamSide('red'), 'red');
    assert.equal(sideFromTeamSide('Red'), 'red');
  });

  it('RED 가 아니면 blue 다(빈 문자열·모르는 값 포함)', () => {
    assert.equal(sideFromTeamSide('BLUE'), 'blue');
    assert.equal(sideFromTeamSide(''), 'blue');
    assert.equal(sideFromTeamSide('GREEN'), 'blue');
    assert.equal(sideFromTeamSide(' RED'), 'blue');
  });
});

describe('positionFromRole', () => {
  it('역할 코드를 한글 포지션으로 바꾼다', () => {
    const cases: Array<[string, string]> = [
      ['TOP', '탑'],
      ['JUNGLE', '정글'],
      ['MID', '미드'],
      ['MIDDLE', '미드'],
      ['BOTTOM', '원딜'],
      ['BOT', '원딜'],
      ['ADC', '원딜'],
      ['SUPPORT', '서폿'],
      ['UTILITY', '서폿'],
    ];
    for (const [role, expected] of cases) assert.equal(positionFromRole(role), expected, role);
  });

  it('소문자도 같은 결과다', () => {
    assert.equal(positionFromRole('top'), '탑');
    assert.equal(positionFromRole('utility'), '서폿');
    assert.equal(positionFromRole('Jungle'), '정글');
  });

  it('모르는 값은 입력을 그대로 돌려준다(대소문자 유지)', () => {
    assert.equal(positionFromRole('Flex'), 'Flex');
    assert.equal(positionFromRole(''), '');
  });
});

describe('starFills', () => {
  it('항상 5개다', () => {
    assert.equal(starFills(0).length, 5);
    assert.equal(starFills(99).length, 5);
  });

  it('소수 평점은 마지막 별만 부분 채움이다', () => {
    assert.deepEqual(starFills(3.5), [1, 1, 1, 0.5, 0]);
    assert.deepEqual(starFills(0.25), [0.25, 0, 0, 0, 0]);
  });

  it('경계값', () => {
    assert.deepEqual(starFills(0), [0, 0, 0, 0, 0]);
    assert.deepEqual(starFills(5), [1, 1, 1, 1, 1]);
    assert.deepEqual(starFills(1), [1, 0, 0, 0, 0]);
  });

  it('범위 밖은 0~1 로 자른다', () => {
    assert.deepEqual(starFills(-3), [0, 0, 0, 0, 0]);
    assert.deepEqual(starFills(7), [1, 1, 1, 1, 1]);
  });
});

describe('laneIconPath', () => {
  it('한글·영문 별칭을 레인 아이콘으로 매핑한다', () => {
    const cases: Array<[string, string]> = [
      ['탑', '/lanes/top.svg'],
      ['top', '/lanes/top.svg'],
      ['정글', '/lanes/jug.svg'],
      ['jungle', '/lanes/jug.svg'],
      ['jug', '/lanes/jug.svg'],
      ['jng', '/lanes/jug.svg'],
      ['미드', '/lanes/mid.svg'],
      ['mid', '/lanes/mid.svg'],
      ['middle', '/lanes/mid.svg'],
      ['원딜', '/lanes/bot.svg'],
      ['바텀', '/lanes/bot.svg'],
      ['bot', '/lanes/bot.svg'],
      ['bottom', '/lanes/bot.svg'],
      ['adc', '/lanes/bot.svg'],
      ['ad', '/lanes/bot.svg'],
      ['서폿', '/lanes/sup.svg'],
      ['서포터', '/lanes/sup.svg'],
      ['sup', '/lanes/sup.svg'],
      ['support', '/lanes/sup.svg'],
      ['supporter', '/lanes/sup.svg'],
      ['utility', '/lanes/sup.svg'],
    ];
    for (const [pos, expected] of cases) assert.equal(laneIconPath(pos), expected, pos);
  });

  it('공백을 자르고 대소문자를 무시한다', () => {
    assert.equal(laneIconPath('  TOP '), '/lanes/top.svg');
    assert.equal(laneIconPath('ADC'), '/lanes/bot.svg');
  });

  it('모르는 값·빈 값은 null 이다', () => {
    assert.equal(laneIconPath(''), null);
    assert.equal(laneIconPath('   '), null);
    assert.equal(laneIconPath('flex'), null);
  });
});
