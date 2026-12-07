import { isSameTime, type QuietHours } from 'warding-api';

export type QuietSaveResult =
  | { kind: 'ok'; value: QuietHours }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

export function guardQuietSave(saving: boolean, next: QuietHours): 'skip' | 'sameTime' | 'go' {
  if (saving) return 'skip';
  if (next.enabled && isSameTime(next)) return 'sameTime';
  return 'go';
}

export function settleQuietSave(
  previous: QuietHours | null,
  result: QuietSaveResult,
): { settings: QuietHours | null; login: boolean; failed: boolean } {
  if (result.kind === 'ok') return { settings: result.value, login: false, failed: false };
  return { settings: previous, login: result.kind === 'unauthorized', failed: result.kind !== 'unauthorized' };
}

export async function attemptQuietSave(
  save: (next: QuietHours) => Promise<QuietSaveResult>,
  next: QuietHours,
): Promise<QuietSaveResult> {
  try {
    return await save(next);
  } catch {
    return { kind: 'failed' };
  }
}
