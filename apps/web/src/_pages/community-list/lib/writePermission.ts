import type { BoardViewer } from 'warding-api';

export function canWriteToBoard({
  loggedIn,
  myTeamId,
  boardTeamId,
}: {
  loggedIn: boolean;
  myTeamId: number | null;
  boardTeamId: number | null;
}): boolean {
  if (!loggedIn) return false;
  if (boardTeamId === null) return true;
  return myTeamId !== null && myTeamId === boardTeamId;
}

export function canWrite({
  viewer,
  loggedIn,
  myTeamId,
  boardTeamId,
}: {
  viewer: BoardViewer | null;
  loggedIn: boolean;
  myTeamId: number | null;
  boardTeamId: number | null;
}): boolean {
  if (viewer !== null) return viewer.canWrite;
  return canWriteToBoard({ loggedIn, myTeamId, boardTeamId });
}

export function writeCooldownSeconds(nextWritableAt: Date | null, nowMs: number): number {
  if (nextWritableAt === null) return 0;
  const remaining = Math.trunc((nextWritableAt.getTime() - nowMs) / 1000);
  return remaining > 0 ? remaining + 1 : 0;
}
