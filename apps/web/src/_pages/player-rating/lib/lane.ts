/**
 * 포지션 표기 → 라인 아이콘 경로. Dart `core/util/lane_asset.dart` 의 `laneAssetPath` 와 같은 정규화다
 * (서버·디자인의 포지션 표기가 한글·영문·약어로 제각각이다). 맞는 라인이 없으면 null.
 */
export function laneIconPath(position: string): string | null {
  switch (position.trim().toLowerCase()) {
    case '탑':
    case 'top':
      return '/icons/lane-top.svg';
    case '정글':
    case 'jungle':
    case 'jug':
    case 'jng':
      return '/icons/lane-jug.svg';
    case '미드':
    case 'mid':
    case 'middle':
      return '/icons/lane-mid.svg';
    case '원딜':
    case '바텀':
    case 'bot':
    case 'bottom':
    case 'adc':
    case 'ad':
      return '/icons/lane-bot.svg';
    case '서폿':
    case '서포터':
    case 'sup':
    case 'support':
    case 'supporter':
      return '/icons/lane-sup.svg';
    default:
      return null;
  }
}
