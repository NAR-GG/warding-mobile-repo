import { formatDate } from './formatDate';

/**
 * 번역 함수 모양. next-intl 의 `t` 를 그대로 넘긴다 — 이 파일이 `next-intl` 을
 * import 하지 않게(순수 함수로 남게) 필요한 부분만 적었다.
 */
export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

/**
 * 로케일을 따르는 상대 시간 — `timeAgo` 와 **분기 경계가 같다**(1분·60분·24시간·7일).
 *
 * 호출하는 네임스페이스에 `timeJustNow`·`timeMinutes`·`timeHours`·`timeDays` 네 키가
 * 있어야 한다(분·시간·일은 `{count}` 자리표시자). 7일 이상은 `YYYY.MM.DD` 로 두 언어가
 * 같다 — 네이티브 `DateFormat('yyyy.MM.dd')` 가 로케일과 무관해서다.
 *
 * `timeAgo` 는 한국어 고정이라 건드리지 않았다(다른 화면이 쓴다). 번역을 끝낸 화면부터
 * 이쪽으로 옮기고, 마지막에 하나로 합친다.
 */
export function timeAgoLocalized(time: Date | null, t: Translate, now: Date = new Date()): string {
  if (time === null) return '';

  const ms = now.getTime() - time.getTime();
  const minutes = Math.floor(Math.max(ms, 0) / 60_000);

  if (minutes < 1) return t('timeJustNow');
  if (minutes < 60) return t('timeMinutes', { count: minutes });

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('timeHours', { count: hours });

  const days = Math.floor(hours / 24);
  if (days < 7) return t('timeDays', { count: days });

  return formatDate(time);
}

/**
 * 백엔드 `role` 코드 → 로케일을 따르는 포지션 라벨. `positionFromRole` 과 같은 분기다.
 *
 * 네임스페이스에 `posTop`·`posJungle`·`posMid`·`posBot`·`posSupport` 가 있어야 한다.
 * 모르는 값은 원본을 그대로 돌려준다(새 포지션이 화면에서 사라지지 않게).
 */
export function positionLabel(role: string, t: Translate): string {
  switch (role.toUpperCase()) {
    case 'TOP':
      return t('posTop');
    case 'JUNGLE':
      return t('posJungle');
    case 'MID':
    case 'MIDDLE':
      return t('posMid');
    case 'BOTTOM':
    case 'BOT':
    case 'ADC':
      return t('posBot');
    case 'SUPPORT':
    case 'UTILITY':
      return t('posSupport');
    default:
      return role;
  }
}
