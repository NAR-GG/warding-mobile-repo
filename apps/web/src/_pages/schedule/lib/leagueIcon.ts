/**
 * 리그 이름 → 아이콘 경로. 네이티브 `leagueIconAsset` 과 같은 에셋이다(`public/icons/leagues`).
 * 모르는 리그는 null — 헤더·필터 시트가 아이콘 자리를 비운다.
 * 키는 소문자·언더스코어 코드다(네이티브 맵과 같은 13개: `FIRST_STAND`·`ASIAN_GAMES`·`DEMACIA_CUP` 포함).
 */
const ICONS: Record<string, string> = {
  lck: '/icons/leagues/lck.svg',
  lcp: '/icons/leagues/lcp.svg',
  lec: '/icons/leagues/lec.svg',
  lpl: '/icons/leagues/lpl.svg',
  cblol: '/icons/leagues/cblol.svg',
  lcs: '/icons/leagues/lcs.png',
  worlds: '/icons/leagues/worlds.png',
  msi: '/icons/leagues/msi.png',
  ewc: '/icons/leagues/ewc.svg',
  kespa: '/icons/leagues/kespa.svg',
  first_stand: '/icons/leagues/first-stand.svg',
  asian_games: '/icons/leagues/asian-games.svg',
  demacia_cup: '/icons/leagues/demacia-cup.svg',
};

export const leagueIconSrc = (name: string): string | null => ICONS[name.trim().toLowerCase()] ?? null;
