import { type Json, list, num, numOr, serverDate, str, strOr } from '../json';
import type { Team, UserProfile } from './types';

export function toUserProfile(json: Json): UserProfile {
  const nickname = strOr(json.nickname, '');
  // name·tag 가 응답에 없으면 nickname('name#tag')에서 분리한다(Dart 와 같은 방어).
  const sep = nickname.indexOf('#');
  const fallbackName = sep >= 0 ? nickname.slice(0, sep) : nickname;
  const fallbackTag = sep >= 0 ? nickname.slice(sep + 1) : '';
  return {
    id: numOr(json.id, 0),
    nickname,
    name: strOr(json.name, fallbackName),
    tag: strOr(json.tag, fallbackTag),
    email: str(json.email),
    favoriteTeamId: num(json.favoriteTeamId),
    profileImageUrl: str(json.profileImageUrl),
    favoriteTeamChangeAvailableFrom: serverDate(json.favoriteTeamChangeAvailableFrom),
  };
}

export function toTeam(json: Json): Team {
  return {
    id: numOr(json.id, 0),
    name: strOr(json.name, ''),
    code: strOr(json.code, ''),
    imageUrl: strOr(json.imageUrl, ''),
  };
}

/** `GET /api/auth/onboarding/teams` — 응답이 배열이다. */
export function toTeams(json: unknown): Team[] {
  if (!Array.isArray(json)) throw new TypeError('teams: 배열이 아니다');
  return list(json, toTeam);
}
