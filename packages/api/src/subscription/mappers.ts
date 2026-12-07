import { boolOr, isObject, numOr, strOr } from '../json';
import type {
  PlayerSubscription,
  PlayerSubscriptionPage,
  TeamSubscription,
} from './types';

export function toPlayerSubscription(json: unknown): PlayerSubscription {
  if (!isObject(json)) throw new TypeError('선수 구독: 객체가 아니다');
  return {
    playerId: numOr(json.playerId, 0),
    playerName: strOr(json.playerName, ''),
    playerImageUrl: strOr(json.playerImageUrl, ''),
    role: strOr(json.role, ''),
    teamId: numOr(json.teamId, 0),
    teamCode: strOr(json.teamCode, ''),
    teamName: strOr(json.teamName, ''),
    teamImageUrl: strOr(json.teamImageUrl, ''),
    subscribed: boolOr(json.subscribed, false),
    startEnabled: boolOr(json.startEnabled, true),
    endEnabled: boolOr(json.endEnabled, true),
  };
}

export function toPlayerSubscriptions(json: unknown): PlayerSubscription[] {
  if (!Array.isArray(json)) throw new TypeError('선수 구독 목록: 배열이 아니다');
  return json.map(toPlayerSubscription);
}

export function toPlayerSubscriptionPage(json: unknown): PlayerSubscriptionPage {
  if (!isObject(json)) throw new TypeError('선수 목록: 객체가 아니다');
  const content = Array.isArray(json.content) ? json.content.map(toPlayerSubscription) : [];
  return {
    content,
    page: numOr(json.page, 0),
    size: numOr(json.size, content.length),
    totalElements: numOr(json.totalElements, content.length),
    totalPages: numOr(json.totalPages, 1),
  };
}

export const hasMorePlayers = (p: PlayerSubscriptionPage): boolean =>
  p.page + 1 < p.totalPages;

export function toTeamSubscription(json: unknown): TeamSubscription {
  if (!isObject(json)) throw new TypeError('팀 구독: 객체가 아니다');
  return {
    teamId: numOr(json.teamId, 0),
    teamCode: strOr(json.teamCode, ''),
    teamName: strOr(json.teamName, ''),
    teamImageUrl: strOr(json.teamImageUrl, ''),
    favoriteTeam: boolOr(json.favoriteTeam, false),
    subscribed: boolOr(json.subscribed, false),
    setStartEnabled: boolOr(json.setStartEnabled, false),
    setEndEnabled: boolOr(json.setEndEnabled, false),
    liveEventEnabled: boolOr(json.liveEventEnabled, false),
    killEnabled: boolOr(json.killEnabled, true),
    baronEnabled: boolOr(json.baronEnabled, true),
    dragonEnabled: boolOr(json.dragonEnabled, true),
    towerEnabled: boolOr(json.towerEnabled, true),
    inhibitorEnabled: boolOr(json.inhibitorEnabled, true),
  };
}

export function toTeamSubscriptions(json: unknown): TeamSubscription[] {
  if (!Array.isArray(json)) throw new TypeError('팀 구독 목록: 배열이 아니다');
  return json.map(toTeamSubscription);
}

const ROLE_ORDER = ['top', 'jungle', 'mid', 'adc', 'support'];

/** 포지션순(기본) / 이름순. Dart `SubscriptionSettingsViewModel` 정렬과 같다. 알 수 없는 포지션은 뒤. */
export function sortPlayers(
  players: readonly PlayerSubscription[],
  by: 'position' | 'name',
): PlayerSubscription[] {
  const rank = (r: string) => {
    const i = ROLE_ORDER.indexOf(r.toLowerCase());
    return i < 0 ? ROLE_ORDER.length : i;
  };
  const byName = (a: PlayerSubscription, b: PlayerSubscription) => {
    const x = a.playerName.toLowerCase();
    const y = b.playerName.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  };
  return [...players].sort((a, b) =>
    by === 'name' ? byName(a, b) : rank(a.role) - rank(b.role) || byName(a, b),
  );
}
