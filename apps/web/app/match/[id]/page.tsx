import { notFound } from 'next/navigation';

import { MatchDetailPage } from '@/_pages/match-detail';

/** 경기 상세 라우트. id 는 십진 숫자 문자열만 받는다(서버 id 는 int64 라 문자열로 둔다). */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; set?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9]{1,20}$/.test(id)) notFound();
  return <MatchDetailPage matchId={id} searchParams={searchParams} />;
}
