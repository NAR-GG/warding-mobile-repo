import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { ANALYTICS_EVENT, ANALYTICS_PROP } from './analyticsNames';
import { setCapabilities, track } from './client';

const g = globalThis as unknown as { window?: Record<string, unknown> };

let sent: unknown[];

beforeEach(() => {
  sent = [];
  g.window = { WardingBridge: { postMessage: (m: string) => sent.push(JSON.parse(m)) } };
  setCapabilities(undefined);
});

afterEach(() => {
  delete g.window;
});

describe('track', () => {
  it('능력이 없으면 아무것도 보내지 않고 false 를 돌려준다(구앱 폴백)', () => {
    assert.equal(track(ANALYTICS_EVENT.postCardClick, { [ANALYTICS_PROP.postId]: 1 }), false);
    assert.deepEqual(sent, []);
  });

  it('능력이 있으면 Stage A track 봉투로 보낸다', () => {
    setCapabilities(['track']);
    const ok = track(ANALYTICS_EVENT.postCardClick, {
      [ANALYTICS_PROP.locationPage]: 'community',
      [ANALYTICS_PROP.postId]: 12,
      [ANALYTICS_PROP.position]: 3,
    });
    assert.equal(ok, true);
    assert.deepEqual(sent, [
      {
        stage: 'a',
        type: 'track',
        event: 'post_card_click',
        props: { location_page: 'community', post_id: 12, position: 3 },
      },
    ]);
  });

  it('undefined 프로퍼티는 키째 뺀다(빈 코멘트면 comment_length 생략)', () => {
    setCapabilities(['track']);
    track(ANALYTICS_EVENT.reviewSubmitButtonClick, {
      [ANALYTICS_PROP.ratingScore]: 4,
      [ANALYTICS_PROP.commentLength]: undefined,
    });
    const msg = sent[0] as { props: Record<string, unknown> };
    assert.deepEqual(msg.props, { rating_score: 4 });
  });

  it('브라우저(브리지 없음)에서는 던지지 않는다', () => {
    delete g.window;
    setCapabilities(['track']);
    assert.equal(track(ANALYTICS_EVENT.pageView, {}), false);
  });

  it('props 를 생략하면 빈 객체를 보낸다', () => {
    setCapabilities(['track']);
    track(ANALYTICS_EVENT.pageView);
    assert.deepEqual((sent[0] as { props: unknown }).props, {});
  });
});
