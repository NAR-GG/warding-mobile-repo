import type { Tx } from '@/shared/i18n';

/**
 * 포지션 라벨 — `shared/lib` 의 `positionFromRole` 은 한국어 고정이라, 번역이 필요한 이 화면은
 * `myPlayers` 네임스페이스의 `lane*` 키로 같은 매핑을 한다. 모르는 값은 그대로 돌려준다.
 */
export function positionLabel(role: string, t: Tx): string {
  switch (role.toUpperCase()) {
    case 'TOP':
      return t('laneTop');
    case 'JUNGLE':
      return t('laneJungle');
    case 'MID':
    case 'MIDDLE':
      return t('laneMid');
    case 'BOTTOM':
    case 'BOT':
    case 'ADC':
      return t('laneBot');
    case 'SUPPORT':
    case 'UTILITY':
      return t('laneSupport');
    default:
      return role;
  }
}
