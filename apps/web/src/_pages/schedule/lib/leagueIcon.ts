/**
 * 리그 이름 → 아이콘 경로. 네이티브 `leagueIconAsset` 과 같은 에셋이다(`public/icons/leagues`).
 * 모르는 리그는 null — 헤더가 아이콘 자리를 비운다.
 */
const ICONS: Record<string, string> = {
  lck: '/icons/leagues/lck.svg',
  lcp: '/icons/leagues/lcp.svg',
  lec: '/icons/leagues/lec.svg',
  lpl: '/icons/leagues/lpl.svg',
  cblol: '/icons/leagues/cblol.svg',
  lcs: '/icons/leagues/lcs.png',
  worlds: '/icons/leagues/worlds.png',
};

export const leagueIconSrc = (name: string): string | null => ICONS[name.trim().toLowerCase()] ?? null;
