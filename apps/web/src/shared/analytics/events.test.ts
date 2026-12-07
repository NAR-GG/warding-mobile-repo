import assert from 'node:assert/strict';
import test from 'node:test';

import {
  playerSubscribePayload,
  postCardClickPayload,
  reviewSubmitPayload,
  settingsSubscribePayload,
} from './events';

test('post_card_click: 커뮤니티 위치, 글 id, 위치', () => {
  assert.deepEqual(postCardClickPayload(194, 3), {
    event: 'post_card_click',
    props: { location_page: 'community', post_id: 194, position: 3 },
  });
});

test('선수 페이지 구독: 구독할 때만 alarm_start·alarm_end 를 싣는다', () => {
  assert.deepEqual(playerSubscribePayload(7, true, true, false), {
    event: 'subscribe_button_click',
    props: {
      location_page: 'player_detail',
      target_type: 'player',
      player_id: 7,
      is_on: true,
      alarm_start: true,
      alarm_end: false,
    },
  });
  const off = playerSubscribePayload(7, false, true, true).props;
  assert.deepEqual(off, { location_page: 'player_detail', target_type: 'player', player_id: 7, is_on: false });
  assert.equal('alarm_start' in off, false);
});

test('구독 설정: 선수는 player_id, 팀은 team_id, is_on 은 토글 후 값', () => {
  assert.deepEqual(settingsSubscribePayload({ type: 'player', playerId: 5 }, true), {
    event: 'subscribe_button_click',
    props: {
      location_page: 'subscription_settings',
      location_section: 'all_list',
      target_type: 'player',
      player_id: 5,
      is_on: true,
    },
  });
  const team = settingsSubscribePayload({ type: 'team', teamId: 9 }, false).props;
  assert.deepEqual(team, {
    location_page: 'subscription_settings',
    location_section: 'all_list',
    target_type: 'team',
    team_id: 9,
    is_on: false,
  });
  assert.equal('player_id' in team, false);
});

test('평점 저장: 별점은 반올림, 빈 코멘트는 comment_length 키를 뺀다', () => {
  assert.deepEqual(reviewSubmitPayload(7, 3.5, 2, '굿').props, {
    location_page: 'player_rating',
    player_id: 7,
    rating_score: 4,
    set_no: 2,
    comment_length: 1,
  });
  const empty = reviewSubmitPayload(7, 2, 1, '').props;
  assert.equal('comment_length' in empty, false);
  assert.equal(empty.rating_score, 2);
});

test('세트를 모르면 set_no 를 보내지 않는다', () => {
  assert.equal('set_no' in reviewSubmitPayload(7, 5, null, '').props, false);
});
