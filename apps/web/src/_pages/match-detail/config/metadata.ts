import type { Metadata } from 'next';
import { fetchMatchInfo } from 'warding-api/server';

import { isClientFetch } from '@/shared/lib/index.server';

export async function generateMatchMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  if (!/^[0-9]{1,20}$/.test(id)) return {};
  const info = await fetchMatchInfo(id, { revalidate: 60 });
  if (!info.ok) return {};
  const { teamA, teamB, leagueInfo, date } = info.value;
  const title = `${teamA.teamName} vs ${teamB.teamName}`;
  const description = [leagueInfo, date, `${title} 경기 정보와 세트별 기록을 와딩에서 확인하세요.`].filter(Boolean).join(' · ');
  const url = `/match/${id}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: 'website' } };
}
