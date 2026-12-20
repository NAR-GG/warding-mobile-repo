import assert from 'node:assert/strict';
import test from 'node:test';

import {
  adDraftGeneratePayload,
  adDraftReviseDonePayload,
  adDraftRevisePayload,
  adDraftSavePayload,
  adMakeClickPayload,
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

test('AI 광고 만들기: 버튼·생성·수정·저장 이벤트의 이름과 속성', () => {
  assert.deepEqual(adMakeClickPayload('ad_guide'), { event: 'ad_make_click', props: { location_page: 'ad_guide' } });
  assert.deepEqual(adMakeClickPayload('cheer_ad'), { event: 'ad_make_click', props: { location_page: 'cheer_ad' } });
  assert.deepEqual(adDraftGeneratePayload('y2k', 'popup', true, false), {
    event: 'ad_draft_generate',
    props: { location_page: 'ad_draft', ad_style: 'y2k', ad_product: 'popup', has_date: true, has_note: false },
  });
  assert.deepEqual(adDraftRevisePayload('y2k', 'popup', 2, '제목을 더 크게'), {
    event: 'ad_draft_revise',
    props: { location_page: 'ad_draft', ad_style: 'y2k', ad_product: 'popup', revision_no: 2, instruction: '제목을 더 크게' },
  });
  assert.deepEqual(adDraftReviseDonePayload('y2k', 'popup', 2, 'cancel').props, {
    location_page: 'ad_draft',
    ad_style: 'y2k',
    ad_product: 'popup',
    revision_no: 2,
    result: 'cancel',
  });
  assert.deepEqual(adDraftSavePayload('y2k', 'popup', 3).props.revision_count, 3);
});
