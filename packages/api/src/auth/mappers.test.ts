// 프로필·팀 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// **fixture 가 실제 응답이 아니다.** `/api/auth/me` 는 로그인이 필요해 토큰
// 없이 실측하지 못했다. Dart `UserProfile.fromJson` 의 필드명·널 판단을 따른
// 합성 입력이다 — 토큰이 있을 때 실제 응답으로 바꿔 둔다. 팀 목록은 인증이
// 필요 없어 실측해 둘 수 있다.

import test from 'node:test';
import assert from 'node:assert/strict';

import { toTeams, toUserProfile } from './mappers';

test('프로필 필드를 옮긴다', () => {
  const p = toUserProfile({
    id: 7,
    nickname: '짱아깨비#KR2',
    name: '짱아깨비',
    tag: 'KR2',
    email: 'a@b.c',
    favoriteTeamId: 3,
    profileImageUrl: 'https://x/y.jpg',
    favoriteTeamChangeAvailableFrom: '2026-12-01T00:00:00Z',
  });
  assert.equal(p.nickname, '짱아깨비#KR2');
  assert.equal(p.name, '짱아깨비');
  assert.equal(p.tag, 'KR2');
  assert.equal(p.favoriteTeamId, 3);
  assert.equal(p.favoriteTeamChangeAvailableFrom?.toISOString(), '2026-12-01T00:00:00.000Z');
});

test('name·tag 가 없으면 nickname 에서 분리한다 (Dart 방어와 같다)', () => {
  const p = toUserProfile({ nickname: '짱아깨비#KR2' });
  assert.equal(p.name, '짱아깨비');
  assert.equal(p.tag, 'KR2');
  const q = toUserProfile({ nickname: '태그없음' });
  assert.equal(q.name, '태그없음');
  assert.equal(q.tag, '');
});

test('이메일·팀·사진이 없으면 null 이다', () => {
  const p = toUserProfile({ id: 1, nickname: 'x#ab' });
  assert.equal(p.email, null);
  assert.equal(p.favoriteTeamId, null);
  assert.equal(p.profileImageUrl, null);
  assert.equal(p.favoriteTeamChangeAvailableFrom, null);
});

test('쿨다운 시각이 깨진 문자열이면 null 이다 (바꿀 수 있는 쪽으로 본다)', () => {
  assert.equal(toUserProfile({ favoriteTeamChangeAvailableFrom: 'nope' }).favoriteTeamChangeAvailableFrom, null);
});

test('필드가 비어도 터지지 않는다', () => {
  const p = toUserProfile({});
  assert.equal(p.id, 0);
  assert.equal(p.nickname, '');
  assert.equal(p.email, null);
});

test('팀 목록은 배열이어야 한다', () => {
  assert.deepEqual(toTeams([{ id: 1, name: 'T1', code: 'T1', imageUrl: 'u' }, { id: 2 }]), [
    { id: 1, name: 'T1', code: 'T1', imageUrl: 'u' },
    { id: 2, name: '', code: '', imageUrl: '' },
  ]);
  assert.throws(() => toTeams({}), TypeError);
});
