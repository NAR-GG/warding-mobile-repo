/** 조회에 실패했을 때 쓸 Data Dragon 버전(Dart `ChampionImage.fallbackDdragonVersion`). */
export const DDRAGON_FALLBACK = '15.13.1';

/** Data Dragon 키가 "공백·아포스트로피 제거" 규칙과 다른 챔피언(Dart `_keyExceptions`). */
const DDRAGON_EXCEPTIONS: Record<string, string> = {
  "Kai'Sa": 'Kaisa',
  "Cho'Gath": 'Chogath',
  "Kha'Zix": 'Khazix',
  "Vel'Koz": 'Velkoz',
  "Bel'Veth": 'Belveth',
  "K'Sante": 'KSante',
  "Rek'Sai": 'RekSai',
  LeBlanc: 'Leblanc',
  Wukong: 'MonkeyKing',
  'Nunu & Willump': 'Nunu',
  'Renata Glasc': 'Renata',
};

/**
 * 챔피언 이미지 URL 보정(Dart `ChampionImage.resolve`) — 서버 URL 이 있으면 그대로, 없으면
 * 영어 챔피언명으로 Data Dragon 아이콘을 만든다. 둘 다 없으면 null.
 */
export function championImage(
  url: string | null | undefined,
  name: string | null | undefined,
  version: string,
): string | null {
  if (url) return url;
  if (!name) return null;
  const key = DDRAGON_EXCEPTIONS[name] ?? name.replace(/[ '’.&]/g, '');
  return key === '' ? null : `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`;
}

/** 포지션 → 라인 아이콘(Dart `laneAssetPath`). 모르면 null. */
export function laneAsset(position: string): string | null {
  switch (position.trim().toUpperCase()) {
    case 'TOP':
      return '/lanes/top.svg';
    case 'JUNGLE':
    case 'JUG':
      return '/lanes/jug.svg';
    case 'MID':
    case 'MIDDLE':
      return '/lanes/mid.svg';
    case 'BOT':
    case 'BOTTOM':
    case 'ADC':
      return '/lanes/bot.svg';
    case 'SUPPORT':
    case 'UTILITY':
    case 'SUP':
      return '/lanes/sup.svg';
    default:
      return null;
  }
}

export type LaneKey = 'laneTop' | 'laneJungle' | 'laneMid' | 'laneBot' | 'laneSupport';

/** 평점 응답의 role → 번역 키(Dart `positionFromRole`). 모르면 null(원문을 그대로 쓴다). */
export function laneKey(role: string): LaneKey | null {
  switch (role.toUpperCase()) {
    case 'TOP':
      return 'laneTop';
    case 'JUNGLE':
      return 'laneJungle';
    case 'MID':
    case 'MIDDLE':
      return 'laneMid';
    case 'BOTTOM':
    case 'BOT':
    case 'ADC':
      return 'laneBot';
    case 'SUPPORT':
    case 'UTILITY':
      return 'laneSupport';
    default:
      return null;
  }
}
