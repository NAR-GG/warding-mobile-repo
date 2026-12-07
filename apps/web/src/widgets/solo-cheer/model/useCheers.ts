'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';

import { sendCheerAction } from '../api/actions';
import {
  CHEER_DEBOUNCE_MS,
  CHEER_MAX_WAIT_MS,
  mergeCheer,
  nextCheerBatch,
} from '../lib/cheer';

/** 일반 실패 뒤 재시도 간격. */
const CHEER_RETRY_MS = 5000;

type Cheer = { total: number; mine: number };

/**
 * 여러 선수의 응원을 한 곳에서 묶어 보낸다 — 홈 솔랭 카드용. Dart `SoloCheerController`
 * (`HomeViewModel.cheers`)의 웹 구현이다.
 *
 * - **탭은 즉시 숫자에 반영하고**(낙관적), 선수별로 디바운스 1초·최대 대기 3초 뒤에 한
 *   요청(최대 30)으로 보낸다.
 * - **서버 합계는 줄이지 않는다**(`mergeCheer`) — 폴링 응답이 아직 못 보낸 내 탭을 되돌리면
 *   숫자가 깜빡인다. 그래서 읽을 때마다 서버 값과 합친다(`read`).
 * - 화면을 떠나거나 가려질 때(`pagehide`·`visibilitychange`) 남은 것을 보낸다(best-effort —
 *   네이티브가 웹뷰를 닫으면 진행 중 요청이 끊길 수 있다).
 * - 거절(409·400)은 버린다 — 이미 끝난 솔랭에 다시 보내도 소용없다. 일반 실패는 숫자를
 *   되돌리지 않고 미결로 남겨 다음 전송에 다시 보낸다.
 *
 * 선수 페이지는 자기 상태 안에 같은 규칙을 직접 갖고 있다(`PlayerStage`) — 건드리지 않았다.
 */
export function useCheers({
  loggedIn,
  onLogin,
}: {
  loggedIn: boolean;
  onLogin: () => void;
}): {
  read: (playerId: number, server: Cheer) => Cheer;
  tap: (playerId: number, server: Cheer) => void;
  flushAll: () => Promise<void>;
} {
  const store = useRef(new Map<number, Cheer>());
  const pending = useRef(new Map<number, number>());
  const debounce = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const maxWait = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const inflight = useRef(new Map<number, Promise<void>>());
  const alive = useRef(true);
  const retry = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const [, bump] = useReducer((n: number) => n + 1, 0);

  const loginRef = useRef(onLogin);
  loginRef.current = onLogin;

  const read = useCallback(
    (playerId: number, server: Cheer): Cheer => mergeCheer(store.current.get(playerId) ?? server, server),
    [],
  );

  const clearTimers = useCallback((playerId: number) => {
    const d = debounce.current.get(playerId);
    const m = maxWait.current.get(playerId);
    if (d !== undefined) clearTimeout(d);
    if (m !== undefined) clearTimeout(m);
    debounce.current.delete(playerId);
    maxWait.current.delete(playerId);
  }, []);

  const flush = useCallback(
    function flush(playerId: number): Promise<void> {
      const running = inflight.current.get(playerId);
      if (running !== undefined) return running;
      if ((pending.current.get(playerId) ?? 0) === 0) return Promise.resolve();
      clearTimers(playerId);

      const run = (async () => {
        try {
          while ((pending.current.get(playerId) ?? 0) > 0) {
            const count = nextCheerBatch(pending.current.get(playerId) ?? 0);
            const r = await sendCheerAction(playerId, count);
            if (r.kind === 'ok') {
              pending.current.set(playerId, (pending.current.get(playerId) ?? 0) - count);
              store.current.set(playerId, mergeCheer(store.current.get(playerId) ?? r, r));
              bump();
            } else if (r.kind === 'rejected') {
              pending.current.set(playerId, 0);
            } else if (r.kind === 'unauthorized') {
              pending.current.set(playerId, 0);
              loginRef.current();
            } else {
              // 일반 실패 — 미결로 남기되 재시도를 건다(사용자가 다시 누르지 않아도 나간다).
              if (alive.current && !retry.current.has(playerId)) {
                retry.current.set(
                  playerId,
                  setTimeout(() => {
                    retry.current.delete(playerId);
                    void flush(playerId);
                  }, CHEER_RETRY_MS),
                );
              }
              break;
            }
          }
        } finally {
          inflight.current.delete(playerId);
        }
      })();
      inflight.current.set(playerId, run);
      return run;
    },
    [clearTimers],
  );

  const tap = useCallback(
    (playerId: number, server: Cheer) => {
      if (!loggedIn) {
        loginRef.current();
        return;
      }
      pending.current.set(playerId, (pending.current.get(playerId) ?? 0) + 1);
      const cur = mergeCheer(store.current.get(playerId) ?? server, server);
      store.current.set(playerId, { total: cur.total + 1, mine: cur.mine + 1 });
      bump();

      const d = debounce.current.get(playerId);
      if (d !== undefined) clearTimeout(d);
      debounce.current.set(
        playerId,
        setTimeout(() => void flush(playerId), CHEER_DEBOUNCE_MS),
      );
      if (!maxWait.current.has(playerId)) {
        maxWait.current.set(
          playerId,
          setTimeout(() => {
            maxWait.current.delete(playerId);
            void flush(playerId);
          }, CHEER_MAX_WAIT_MS),
        );
      }
    },
    [flush, loggedIn],
  );

  const flushAll = useCallback(
    async () => {
      await Promise.all([...pending.current.keys()].map((id) => flush(id)));
    },
    [flush],
  );

  useEffect(() => {
    const leave = () => void flushAll();
    const hidden = () => {
      if (document.visibilityState === 'hidden') leave();
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      alive.current = false;
      retry.current.forEach((t) => clearTimeout(t));
      retry.current.clear();
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hidden);
      leave();
    };
  }, [flushAll]);

  return { read, tap, flushAll };
}
