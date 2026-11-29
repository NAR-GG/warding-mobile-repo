import { MyPlayerTabPage, parseTab } from '@/_pages/player';

/**
 * 하단 네비 "내 선수" 탭의 진입 경로. 어느 선수를 그릴지는 `?id=`(없으면 구독 목록의 첫 선수)로
 * 정하고, 조립은 `_pages/player` 가 맡는다. id 는 십진 숫자만 받는다 — 아니면 무시하고 첫 선수로 간다
 * (탭 루트가 404 로 죽으면 안 된다).
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[]; tab?: string | string[] }>;
}) {
  const { id, tab } = await searchParams;
  const raw = Array.isArray(id) ? id[0] : id;
  const parsed = raw !== undefined && /^[0-9]+$/.test(raw) ? Number(raw) : null;
  const playerId = parsed !== null && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  return <MyPlayerTabPage playerId={playerId} tab={parseTab(tab)} />;
}
