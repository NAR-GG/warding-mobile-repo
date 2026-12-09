import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ratingHref } from './ratingHref';

describe('ratingHref', () => {
  it('매치가 있으면 match·set·from 을 싣는다', () => {
    assert.equal(
      ratingHref({ ratingId: 7, matchId: '123', gameOrder: 2 }, 'g1', 9),
      '/rating/g1/9?match=123&set=2&from=home&highlight=7',
    );
  });

  it('매치가 없으면 highlight 만 싣는다', () => {
    assert.equal(ratingHref({ ratingId: 7, matchId: null, gameOrder: null }, 'g1', 9), '/rating/g1/9?highlight=7');
  });

  it('아무것도 없으면 쿼리가 없다', () => {
    assert.equal(ratingHref({ ratingId: null, matchId: null, gameOrder: null }, 'g1', 9), '/rating/g1/9');
  });
});
