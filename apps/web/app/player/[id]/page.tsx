import { notFound } from 'next/navigation';

import { PlayerPage, parseTab } from '@/_pages/player';

/**
 * 선수 페이지 라우트. 조립은 `_pages` 가 맡고 여기서는 id 를 숫자로, `?tab=` 을 탭으로 바꿔 넘긴다.
 * 십진 숫자가 아니면 404 — 서버에 이상한 경로를 보내지 않는다. 모르는 탭 값은 피드로 본다.
 */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  // `Number('1e2')`·`Number('0x10')` 도 양의 정수라 통과해 버린다 — 십진 숫자만 받는다.
  if (!/^[0-9]+$/.test(id)) notFound();
  const playerId = Number(id);
  if (!Number.isSafeInteger(playerId) || playerId <= 0) notFound();
  return <PlayerPage playerId={playerId} tab={parseTab(tab)} />;
}
