/**
 * 선수 페이지 탭 — 탭 5개와 `?tab=` 검색 파라미터 해석.
 *
 * 탭 상태를 **URL 에 둔다**: 그래야 서버가 처음부터 그 탭을 SSR 로 그리고, 새로고침·
 * 공유·뒤로가기에서도 같은 탭이 열린다. 모르는 값은 기본 탭(피드)으로 떨어진다 —
 * 서버에 이상한 값을 보내거나 404 로 만들 이유가 없다.
 */
export const PLAYER_TABS = ['feed', 'schedule', 'wiki', 'record', 'cheer'] as const;

export type PlayerTab = (typeof PLAYER_TABS)[number];

export const DEFAULT_PLAYER_TAB: PlayerTab = 'feed';

/** `searchParams.tab`(문자열·배열·없음)을 탭으로. 배열이면 첫 값을 본다. */
export function parseTab(raw: string | string[] | undefined): PlayerTab {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return (PLAYER_TABS as readonly string[]).includes(v ?? '') ? (v as PlayerTab) : DEFAULT_PLAYER_TAB;
}
