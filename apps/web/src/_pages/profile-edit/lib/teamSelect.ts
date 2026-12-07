export type TeamSelect =
  | { kind: 'same' }
  | { kind: 'locked' }
  | { kind: 'changed'; teamId: number };

export function selectTeam({
  id,
  currentId,
  originalId,
  locked,
}: {
  id: number;
  currentId: number | null;
  originalId: number | null;
  locked: boolean;
}): TeamSelect {
  if (id === currentId) return { kind: 'same' };
  if (locked && id !== originalId) return { kind: 'locked' };
  return { kind: 'changed', teamId: id };
}
