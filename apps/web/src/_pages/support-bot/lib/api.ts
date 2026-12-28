export type PlayedWithin = '1h' | 'today' | '3d';

export type PlayerOption = {
  id: number;
  name: string;
  accounts: { riotId: string; platform: string; enabled: boolean }[];
};

export type Diagnosis = { verdict: string; message: string; escalate: boolean };

export type AccountCheck = { status: 'exists_same' | 'exists_other' | 'missing'; playerName?: string };

export type Answer = { found: true; answer: string; sources: string[] } | { found: false };

export type SupportErrorCode = 'unavailable' | 'rate_limited' | 'failed';

export class SupportError extends Error {
  code: SupportErrorCode;

  constructor(code: SupportErrorCode) {
    super(code);
    this.code = code;
  }
}

const TIMEOUT_MS = 25_000;

export function createSupportApi(base: string) {
  async function post<T>(path: string, body: unknown): Promise<T> {
    if (base === '') throw new SupportError('unavailable');
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new SupportError('failed');
    }
    if (response.status === 429) throw new SupportError('rate_limited');
    if (response.status === 503) throw new SupportError('unavailable');
    if (!response.ok) throw new SupportError('failed');
    return (await response.json()) as T;
  }

  return {
    searchPlayers: async (name: string) =>
      (await post<{ players: PlayerOption[] }>('/api/support/players', { name })).players,
    diagnose: (playerId: number, playedWithin: PlayedWithin) =>
      post<Diagnosis>('/api/support/diagnose', { playerId, playedWithin }),
    checkAccount: (playerId: number, riotId: string) =>
      post<AccountCheck>('/api/support/account-check', { playerId, riotId }),
    ask: (question: string) => post<Answer>('/api/support/ask', { question }),
    relay: (session: string, from: 'user' | 'bot', text: string) =>
      post<{ ok: true }>('/api/support/relay', { session, from, text: text.slice(0, 1000) }).then(
        () => undefined,
        () => undefined,
      ),
  };
}
