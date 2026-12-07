import { type Json, boolOr, isObject, str } from '../json';
import { QUIET_HOURS_INITIAL, type QuietHours } from './types';

/** `"HH:mm"`(또는 `"HH:mm:ss"`)만 받는다. 어긋나면 null — Dart `_parse` 와 같다. */
function time(v: unknown): string | null {
  const s = str(v);
  if (s === null) return null;
  const m = /^(\d{2}):(\d{2})/.exec(s);
  if (m === null) return null;
  return Number(m[1]) <= 23 && Number(m[2]) <= 59 ? `${m[1]}:${m[2]}` : null;
}

/** `GET`·`PUT /api/mobile/me/quiet-hours` 응답. */
export function toQuietHours(json: unknown): QuietHours {
  if (!isObject(json)) throw new TypeError('quiet-hours: 객체가 아니다');
  const j: Json = json;
  return {
    enabled: boolOr(j.enabled, false),
    start: time(j.startTime) ?? QUIET_HOURS_INITIAL.start,
    end: time(j.endTime) ?? QUIET_HOURS_INITIAL.end,
  };
}
