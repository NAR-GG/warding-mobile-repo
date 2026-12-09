import type { RecentRating } from 'warding-api';

export function ratingHref(
  r: Pick<RecentRating, 'ratingId' | 'matchId' | 'gameOrder'>,
  gameId: string,
  participantId: number,
): string {
  const q = new URLSearchParams();
  if (r.matchId !== null) {
    q.set('match', r.matchId);
    if (r.gameOrder !== null) q.set('set', String(r.gameOrder));
    q.set('from', 'home');
  }
  if (r.ratingId !== null) q.set('highlight', String(r.ratingId));
  const qs = q.toString();
  return `/rating/${encodeURIComponent(gameId)}/${participantId}${qs === '' ? '' : `?${qs}`}`;
}
