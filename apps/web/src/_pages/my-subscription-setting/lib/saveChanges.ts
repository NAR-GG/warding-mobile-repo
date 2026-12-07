export type Change<T> = { before: T; after: T };

export type SaveKind = 'ok' | 'unauthorized' | 'failed';

export type SaveSummary = {
  teamFailed: boolean;
  playerFailed: boolean;
  unauthorized: boolean;
};

export async function saveChanges<TTeam, TPlayer>({
  teamChanges,
  playerChanges,
  saveTeam,
  savePlayer,
  onTeam,
  onPlayer,
}: {
  teamChanges: readonly Change<TTeam>[];
  playerChanges: readonly Change<TPlayer>[];
  saveTeam: (after: TTeam) => Promise<{ kind: SaveKind }>;
  savePlayer: (after: TPlayer) => Promise<{ kind: SaveKind }>;
  onTeam: (change: Change<TTeam>, saved: boolean) => void;
  onPlayer: (change: Change<TPlayer>, saved: boolean) => void;
}): Promise<SaveSummary> {
  const summary: SaveSummary = { teamFailed: false, playerFailed: false, unauthorized: false };
  for (const change of teamChanges) {
    const r = await saveTeam(change.after);
    if (r.kind === 'ok') {
      onTeam(change, true);
    } else {
      summary.teamFailed = true;
      summary.unauthorized ||= r.kind === 'unauthorized';
      onTeam(change, false);
    }
  }
  for (const change of playerChanges) {
    const r = await savePlayer(change.after);
    if (r.kind === 'ok') {
      onPlayer(change, true);
    } else {
      summary.playerFailed = true;
      summary.unauthorized ||= r.kind === 'unauthorized';
      onPlayer(change, false);
    }
  }
  return summary;
}
