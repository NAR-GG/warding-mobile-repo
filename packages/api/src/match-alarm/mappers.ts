import { type Json, boolOr, strOr } from '../json';
import type { MatchAlarmFlags, MatchSubscriptionStatus } from './types';

/** 누락 필드는 켜짐으로 본다 — 서버 기본값이 전부 true 다(Dart `flag`). */
const flag = (j: Json, key: string): boolean => boolOr(j[key], true);

export function toMatchSubscriptionStatus(j: Json): MatchSubscriptionStatus {
  return {
    matchId: strOr(j.matchId, ''),
    subscribed: boolOr(j.subscribed, false),
    setStart: flag(j, 'setStartEnabled'),
    setEnd: flag(j, 'setEndEnabled'),
    liveEvent: flag(j, 'liveEventEnabled'),
    kill: flag(j, 'killEnabled'),
    baron: flag(j, 'baronEnabled'),
    dragon: flag(j, 'dragonEnabled'),
    tower: flag(j, 'towerEnabled'),
    inhibitor: flag(j, 'inhibitorEnabled'),
  };
}

/** 서버 요청 본문. 필드명이 `...Enabled` 로 끝난다. */
export function toMatchAlarmBody(f: MatchAlarmFlags): Record<string, boolean> {
  return {
    setStartEnabled: f.setStart,
    setEndEnabled: f.setEnd,
    liveEventEnabled: f.liveEvent,
    killEnabled: f.kill,
    baronEnabled: f.baron,
    dragonEnabled: f.dragon,
    towerEnabled: f.tower,
    inhibitorEnabled: f.inhibitor,
  };
}

/** `GET /mobile/me/match-subscriptions` — 구독 중인 경기 id 배열(숫자·문자열 어느 쪽이든 문자열로). */
export function toMatchIds(json: unknown): string[] {
  if (!Array.isArray(json)) throw new TypeError('match-subscriptions: 배열이 아니다');
  return json.map((e) => String(e));
}
