/**
 * 선수 히어로를 좌우로 밀 때 갈 이웃 선수 — 위 "내 선수" 줄의 순서를 따른다. 왼쪽으로 밀면 다음, 오른쪽이면 이전.
 * 양 끝은 null(되감지 않는다). 지금 선수가 줄에 없으면(구독 안 한 선수를 홈에서 연 경우) 양쪽 다 null 이다.
 * 경로는 줄의 링크와 같다 — 탭 루트는 `/my-player?id=`, 단독 화면은 `/player/{id}`.
 */
export function neighborHrefs(
  ids: readonly number[],
  current: number,
  tabRoot: boolean,
): { prev: string | null; next: string | null } {
  const i = ids.indexOf(current);
  const href = (id: number | undefined) =>
    id === undefined ? null : tabRoot ? `/my-player?id=${id}` : `/player/${id}`;
  if (i < 0) return { prev: null, next: null };
  return { prev: href(ids[i - 1]), next: href(ids[i + 1]) };
}
