import { registerHooks } from 'node:module';

type Impl = Record<string, (...args: unknown[]) => unknown>;
type Call = { name: string; args: unknown[] };
type State = {
  cookies: Record<string, string>;
  revalidated: string[];
  calls: Call[];
  impl: Impl;
};

const holder = globalThis as unknown as { __serverHarness?: State };
const state: State = (holder.__serverHarness ??= { cookies: {}, revalidated: [], calls: [], impl: {} });

export const harness = state;

export function installServerHarness(apiNames: string[]): void {
  const stubs: Record<string, string> = {
    'server-only': 'export {};',
    'next/headers':
      'export const cookies = async () => ({ get: (n) => { const v = globalThis.__serverHarness.cookies[n]; return v === undefined ? undefined : { name: n, value: v }; } }); export const headers = async () => new Headers();',
    'next/cache': 'export const revalidatePath = (p) => { globalThis.__serverHarness.revalidated.push(p); };',
    'warding-api/server': apiNames
      .map(
        (n) =>
          `export const ${n} = async (...a) => { const h = globalThis.__serverHarness; h.calls.push({ name: ${JSON.stringify(n)}, args: a }); const f = h.impl[${JSON.stringify(n)}]; if (!f) throw new Error('impl 없음: ${n}'); return f(...a); };`,
      )
      .join('\n'),
  };
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const source = stubs[specifier];
      if (source !== undefined) {
        return { url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
}

export function resetHarness(token: string | null = 'tok'): void {
  state.cookies = token === null ? {} : { warding_jwt: token };
  state.revalidated = [];
  state.calls = [];
  state.impl = {};
}

export const okOf = <T>(value: T) => ({ ok: true as const, value });
export const failOf = (kind: string, statusCode?: number) => ({
  ok: false as const,
  failure: statusCode === undefined ? { kind } : { kind, statusCode },
});
