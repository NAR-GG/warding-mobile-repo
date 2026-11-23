'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { PlayerDetail } from 'warding-api';

import { goBack, requestNavigate } from '@/shared/bridge';

import {
  matchAlarmOnAction,
  matchAlarmStatusAction,
  refreshDetailAction,
  removeMatchAlarmAction,
  saveMatchAlarmAction,
  sendCheerAction,
  setPlayerAlarmsAction,
  setSubscribedAction,
} from '../api/actions';
import {
  CHEER_DEBOUNCE_MS,
  CHEER_MAX_WAIT_MS,
  DEFAULT_MATCH_ALARM,
  LIVE_POLL_MS,
  type MatchAlarmDraft,
  mergeCheer,
  nextCheerBatch,
} from '../lib/live';
import { HeroCard, NextMatchCard, StatsRow } from './HeroCards';
import { MatchAlarmSheet, type MatchAlarmDecision } from './MatchAlarmSheet';
import { PlayerHeader } from './PlayerHeader';
import { SubscribeSheet } from './SubscribeSheet';

/** 안내 문구가 떠 있는 시간. */
const TOAST_MS = 2500;

/**
 * 선수 페이지의 **상태를 쥐는 곳** — 헤더·카드·응원·알림·실시간 갱신.
 * Dart `PlayerViewModel` + `SoloCheerController` 의 웹 구현이다. 서버가 그린 탭
 * 패널은 `children` 으로 받아 그대로 아래에 둔다(탭은 폴링 대상이 아니다).
 *
 * **규칙은 네이티브와 같다.**
 * - 5초마다 상세를 다시 받는다(`refreshLive`). 탭이 숨겨지면 멈추고 돌아오면
 *   바로 한 번 받는다. 겹치는 요청은 동기 ref 로 막는다.
 * - 구독·알림 토글은 낙관적으로 바꾸고 실패하면 되돌린다. **저장 중에는 폴링
 *   응답을 버린다** — 서버가 아직 옛 값을 줄 수 있어 방금 바꾼 토글이 되돌아간다.
 * - 응원은 로컬 숫자를 먼저 올리고 1초 디바운스·최대 3초 대기로 한 번에 30개까지
 *   묶어 보낸다. 서버 합계는 **올리기만** 한다.
 * - 로그인이 필요한 동작은 `navigate('login')` 으로 네이티브에 맡긴다. 돌아오면
 *   네이티브가 쿠키를 다시 심고 웹을 새로 받는다.
 *
 * **네이티브와 다른 점:** 비로그인이 응원 버튼을 누르면 숫자를 올리지 않고 바로
 * 로그인으로 보낸다(네이티브는 올린 채 전송이 막혀 쌓인다). 경기 알림을 등록할
 * 때 하던 양 팀 로고 미리 저장(라이브 액티비티용)은 웹이 못 한다.
 */
export function PlayerStage({
  initial,
  initialNow,
  host,
  loggedIn,
  children,
}: {
  initial: PlayerDetail;
  /** 서버가 그린 시각. 클라이언트 첫 렌더가 같은 값을 써야 하이드레이션이 어긋나지 않는다. */
  initialNow: Date;
  host: string;
  loggedIn: boolean;
  children: ReactNode;
}) {
  const playerId = initial.playerId;
  const [detail, setDetail] = useState<PlayerDetail>(initial);
  const [now, setNow] = useState(initialNow);
  const [cheer, setCheer] = useState({
    total: initial.live?.cheerTotal ?? 0,
    mine: initial.live?.cheerMine ?? 0,
  });
  const [subOpen, setSubOpen] = useState(false);
  const [matchAlarmOn, setMatchAlarmOn] = useState(false);
  const [alarmSheet, setAlarmSheet] = useState<{ key: number; initial: MatchAlarmDraft } | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);

  const cheerRef = useRef(cheer);
  const pending = useRef(0);
  const flushing = useRef(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxWait = useRef<ReturnType<typeof setTimeout> | null>(null);
  const polling = useRef(false);
  const saving = useRef(0);
  // 변경(구독·알림) 버전. 폴링이 시작된 뒤 변경이 일어났으면 그 응답은 옛 값이다.
  const mutSeq = useRef(0);
  // 변경을 한 줄로 세운다 — 겹치면 먼저 실패한 쪽의 되돌리기가 나중 값을 덮는다.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const detailRef = useRef(detail);
  const inflight = useRef<Promise<void> | null>(null);
  const sheetSeq = useRef(0);

  const login = useCallback(() => requestNavigate('login'), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), TOAST_MS);
  }, []);

  /** 상태와 ref 를 함께 갱신한다 — 낙관적 변경이 최신 값을 읽을 수 있게. */
  const apply = useCallback((fn: (d: PlayerDetail) => PlayerDetail) => {
    detailRef.current = fn(detailRef.current);
    setDetail(detailRef.current);
  }, []);

  const updateCheer = useCallback((fn: (c: { total: number; mine: number }) => { total: number; mine: number }) => {
    cheerRef.current = fn(cheerRef.current);
    setCheer(cheerRef.current);
  }, []);

  // ── 응원 ────────────────────────────────────────────────

  const flushCheers = useCallback((): Promise<void> => {
    // 이미 보내는 중이면 그 약속을 돌려준다 — 뒤로가기가 끝나길 기다릴 수 있게.
    if (inflight.current !== null) return inflight.current;
    if (pending.current === 0) return Promise.resolve();
    if (debounce.current !== null) clearTimeout(debounce.current);
    if (maxWait.current !== null) clearTimeout(maxWait.current);
    debounce.current = null;
    maxWait.current = null;

    flushing.current = true;
    const run = (async () => {
      try {
        while (pending.current > 0) {
          const count = nextCheerBatch(pending.current);
          const r = await sendCheerAction(playerId, count);
          if (r.kind === 'ok') {
            pending.current -= count;
            updateCheer((c) => mergeCheer(c, { total: r.total, mine: r.mine }));
          } else if (r.kind === 'rejected') {
            // 솔랭이 이미 끝났거나 범위 밖 — 다시 보내도 소용없어 버린다.
            pending.current = 0;
          } else if (r.kind === 'unauthorized') {
            pending.current = 0;
            login();
          } else {
            // 숫자는 되돌리지 않는다. 미결을 남겨 다음 flush 에 다시 보낸다.
            break;
          }
        }
      } finally {
        flushing.current = false;
        inflight.current = null;
      }
    })();
    inflight.current = run;
    return run;
  }, [login, playerId, updateCheer]);

  /**
   * 뒤로가기 — **응원 전송을 먼저 기다린다.** 네이티브가 웹뷰를 닫으면 진행 중인
   * 서버 액션 요청이 끊겨 쌓인 응원이 사라진다. 서버가 느려도 뒤로가기가 막히지
   * 않게 2초까지만 기다리고, 그래도 남았으면 한 번만 막아 알린다.
   */
  const backWarned = useRef(false);
  const back = useCallback(async () => {
    await Promise.race([flushCheers(), new Promise<void>((r) => setTimeout(r, 2000))]);
    // 못 보낸 응원이 남았으면 **한 번은** 막고 알린다. 한 번 더 누르면 나간다 —
    // 서버가 계속 안 되는데 화면에 갇히면 안 된다.
    if (pending.current > 0 && !backWarned.current) {
      backWarned.current = true;
      showToast('응원을 아직 보내지 못했어요. 한 번 더 누르면 나가요');
      return;
    }
    goBack();
  }, [flushCheers, showToast]);

  const tapCheer = useCallback(() => {
    if (!loggedIn) {
      login();
      return;
    }
    pending.current += 1;
    updateCheer((c) => ({ total: c.total + 1, mine: c.mine + 1 }));
    if (debounce.current !== null) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => void flushCheers(), CHEER_DEBOUNCE_MS);
    maxWait.current ??= setTimeout(() => {
      maxWait.current = null;
      void flushCheers();
    }, CHEER_MAX_WAIT_MS);
  }, [flushCheers, loggedIn, login, updateCheer]);

  // ── 실시간 갱신 ─────────────────────────────────────────

  const refresh = useCallback(async () => {
    if (polling.current) return;
    polling.current = true;
    const seq = mutSeq.current;
    try {
      const d = await refreshDetailAction(playerId);
      // 저장 중이거나 **요청을 보낸 뒤 변경이 있었으면** 버린다 — 서버가 옛 구독
      // 상태를 줄 수 있다(변경이 끝난 뒤에 도착해도 마찬가지다).
      if (d === null || saving.current > 0 || mutSeq.current !== seq) return;
      apply(() => d);
      if (d.live !== null) {
        const live = d.live;
        updateCheer((c) => mergeCheer(c, { total: live.cheerTotal, mine: live.cheerMine }));
      }
    } finally {
      polling.current = false;
    }
  }, [apply, playerId, updateCheer]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      timer ??= setInterval(() => void refresh(), LIVE_POLL_MS);
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
        void flushCheers();
      } else {
        start();
        void refresh();
      }
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onVisibility);
      void flushCheers();
      if (debounce.current !== null) clearTimeout(debounce.current);
      if (maxWait.current !== null) clearTimeout(maxWait.current);
    };
  }, [flushCheers, refresh]);

  // 경과 시간 — 솔랭 중일 때만 매초 다시 그린다(Dart `_tick`).
  const isLive = detail.live !== null;
  useEffect(() => {
    if (!isLive) return;
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, [isLive]);

  // ── 구독·알림(선수) ─────────────────────────────────────

  /**
   * 낙관적으로 바꾸고 서버에 보낸다. 변경은 **한 줄로 세워** 차례로 보낸다.
   * 실패하면 **바뀐 필드 중 지금도 내 값인 것만** 되돌린다 — 그 사이 다른 토글이
   * 바꾼 값을 덮지 않는다. 구독은 됐는데 알림 토글만 실패한 경우(`partial`)는
   * 구독 상태를 남기고 토글만 되돌린다.
   */
  const mutate = useCallback(
    (
      patch: Partial<Pick<PlayerDetail, 'subscribed' | 'startEnabled' | 'endEnabled'>>,
      send: () => Promise<
        | { kind: 'ok' | 'unauthorized' | 'failed' }
        | { kind: 'partial'; unauthorized: boolean }
      >,
    ) => {
      const keys = Object.keys(patch) as (keyof typeof patch)[];
      const before: Partial<typeof patch> = {};
      for (const k of keys) Object.assign(before, { [k]: detailRef.current[k] });

      mutSeq.current += 1;
      saving.current += 1;
      apply((d) => ({ ...d, ...patch }));

      const run = async () => {
        try {
          // 전송이 던져도(네트워크 단절 등) 실패로 본다 — 되돌리지 않으면 화면만 바뀐 채
          // 남고, 큐가 거부 상태가 되어 뒤의 변경이 막힌다.
          const r = await send().catch((): { kind: 'failed' } => ({ kind: 'failed' }));
          if (r.kind === 'ok') return;
          const revert = keys.filter((k) => !(r.kind === 'partial' && k === 'subscribed'));
          apply((d) => {
            const next = { ...d };
            for (const k of revert) {
              if (d[k] === patch[k]) Object.assign(next, { [k]: before[k] });
            }
            return next;
          });
          if (r.kind === 'unauthorized' || (r.kind === 'partial' && r.unauthorized)) login();
        } finally {
          saving.current -= 1;
          mutSeq.current += 1;
        }
      };
      queue.current = queue.current.then(run, run);
      return queue.current;
    },
    [apply, login],
  );

  function onToggleSubscribe(next: boolean, start: boolean, end: boolean) {
    if (!loggedIn) {
      login();
      return;
    }
    void mutate({ subscribed: next, startEnabled: start, endEnabled: end }, () =>
      setSubscribedAction(playerId, next, start, end),
    );
  }

  function onAlarms(start: boolean, end: boolean) {
    void mutate({ startEnabled: start, endEnabled: end }, () =>
      setPlayerAlarmsAction(playerId, start, end),
    );
  }

  // ── 경기 알림 ───────────────────────────────────────────

  const matchId = detail.nextMatch?.matchId ?? '';
  useEffect(() => {
    // 로그인했을 때만 읽는다. 조회 실패는 미구독으로 둔다(Dart `_loadMatchAlarm`).
    if (!loggedIn || matchId === '') return;
    let alive = true;
    void matchAlarmOnAction(matchId).then((on) => {
      if (alive && on !== null) setMatchAlarmOn(on);
    });
    return () => {
      alive = false;
    };
  }, [loggedIn, matchId]);

  async function onMatchAlarm() {
    if (!loggedIn) {
      login();
      return;
    }
    let initialDraft: MatchAlarmDraft = DEFAULT_MATCH_ALARM;
    if (matchAlarmOn) {
      // 현재 설정을 못 읽어도 끄기는 할 수 있어야 한다 — 기본값으로 연다.
      const st = await matchAlarmStatusAction(matchId);
      if (st !== null) initialDraft = st;
    }
    sheetSeq.current += 1;
    setAlarmSheet({ key: sheetSeq.current, initial: initialDraft });
  }

  async function onDecide(d: MatchAlarmDecision) {
    setAlarmSheet(null);
    if (d.kind === 'off') {
      const r = await removeMatchAlarmAction(matchId);
      if (r.kind === 'ok') {
        setMatchAlarmOn(false);
        showToast('경기 알림이 해제되었어요');
      } else {
        if (r.kind === 'unauthorized') login();
        showToast('알림 해제에 실패했어요. 다시 시도해주세요');
      }
      return;
    }
    const wasOn = matchAlarmOn;
    const r = await saveMatchAlarmAction(matchId, wasOn, d.draft);
    if (r.kind === 'unauthorized') {
      login();
      return;
    }
    if (wasOn) {
      // 수정이 실패해도 알림은 여전히 켜져 있다.
      showToast(
        r.kind === 'ok'
          ? '경기 알림 설정을 바꿨어요'
          : '알림 설정 변경에 실패했어요. 다시 시도해주세요',
      );
    } else if (r.kind === 'ok') {
      setMatchAlarmOn(true);
      showToast('경기 알림이 등록되었어요');
    } else {
      showToast('알림 등록에 실패했어요. 다시 시도해주세요');
    }
  }

  const next = detail.nextMatch;
  const label = (t: { teamCode: string; teamName: string }) => (t.teamCode !== '' ? t.teamCode : t.teamName);

  return (
    <>
      <PlayerHeader
        title={detail.playerName}
        subscribed={detail.subscribed}
        onBell={() => setSubOpen(true)}
        onBack={() => void back()}
      />
      <div className="pl-body">
        <HeroCard
          detail={detail}
          host={host}
          now={now}
          cheer={detail.live ? { total: cheer.total, mine: cheer.mine, onTap: tapCheer } : undefined}
        />
        {next !== null ? (
          <NextMatchCard
            match={next}
            host={host}
            now={now}
            alarm={{ on: matchAlarmOn, onTap: () => void onMatchAlarm() }}
          />
        ) : null}
        <StatsRow stats={detail.stats} />
        {children}
      </div>

      <SubscribeSheet
        open={subOpen}
        detail={detail}
        host={host}
        onClose={() => setSubOpen(false)}
        onToggleSubscribe={onToggleSubscribe}
        onAlarms={onAlarms}
      />
      {alarmSheet !== null && next !== null ? (
        <MatchAlarmSheet
          key={alarmSheet.key}
          open
          initial={alarmSheet.initial}
          subscribed={matchAlarmOn}
          homeName={label(next.team)}
          awayName={label(next.opponent)}
          onClose={() => setAlarmSheet(null)}
          onDecide={(d) => void onDecide(d)}
        />
      ) : null}
      {toast !== null ? (
        <p className="pl-toast" role="status">
          {toast}
        </p>
      ) : null}
    </>
  );
}
