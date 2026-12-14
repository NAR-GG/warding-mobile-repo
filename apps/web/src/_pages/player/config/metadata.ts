import type { Metadata } from 'next';
import { fetchPlayerDetail } from 'warding-api/server';

import { isClientFetch } from '@/shared/lib/index.server';

export async function generatePlayerMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  const playerId = Number(id);
  if (!Number.isSafeInteger(playerId) || playerId <= 0) return {};
  const detail = await fetchPlayerDetail(playerId, { revalidate: 300 });
  if (!detail.ok) return {};
  const { playerName, teamName, playerImageUrl } = detail.value;
  const title = `${playerName} (${teamName}) 선수 정보`;
  const description = `${teamName} ${playerName} 선수의 경기 일정, 솔랭 기록, 팬 응원을 와딩에서 확인하세요.`;
  const url = `/player/${playerId}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'profile', ...(playerImageUrl ? { images: [{ url: playerImageUrl }] } : {}) },
  };
}
