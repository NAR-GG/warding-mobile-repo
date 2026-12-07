'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Ad, MatchGame, ScheduleMatch } from 'warding-api';
import { isLiveMatchStatus } from 'warding-api';

import { cloudinaryScaled } from '@/shared/lib';
import { Sheet, usePullToRefresh } from '@/shared/ui';

import { RefreshPill } from './RefreshPill';
import { AdBanner } from '@/widgets/cheer-ad-banner';

import { loadSetAction, pollSetAction, refreshMatchAction, type SetData } from '../api/actions';
import { POLL_MS, deepLinkSet, isCompletedStatus, isSetLive, reselectSet, withNexusEvent, withoutSet, shortDate, sideTeams, stageOf, setLabel } from '../lib/derive';

import { MatchDetailHeader } from './MatchDetailHeader';
import { MatchToc } from './MatchToc';
import { EventsPanel, PickPanel, RatingPanel } from './Panels';
import { ScrollTop } from './ScrollTop';
import { TwoLineName } from './TwoLineName';

export type Initial = { match: ScheduleMatch; games: MatchGame[]; set: number; tab: number; data: SetData; ddragonVersion: string; ad: Ad | null; link: { tab: number | null; set: number | null } };

const TAB_KEYS = ['tabPick', 'tabEvents', 'tabRating'] as const;
const EMPTY: SetData = { pick: null, events: null, ratings: null };

/**
 * 경기 상세의 클라이언트 경계 — 세트 전환·탭·5초 폴링·경기 알림.
 *
 * 폴링은 **LIVE 세트가 선택돼 있고 화면이 보일 때만** 돈다(Dart 는 백그라운드에서 멈춘다).
 * 세트마다 받은 데이터를 캐시해 두고 되돌아올 때 다시 받지 않는다. 오래된 응답이
 * 늦게 도착해 다른 세트 화면을 덮지 않도록 요청마다 번호를 매긴다.
 */
export function MatchDetailStage({ initial }: { initial: Initial; loggedIn?: boolean }) {
  const t = useTranslations('matchDetail');
  const [match, setMatch] = useState(initial.match);
  const [games, setGames] = useState(initial.games);
  const [set, setSet] = useState(initial.set);
  const [tab, setTab] = useState(initial.tab);
  // 탭 전환 슬라이드 — 나가는 탭을 잠깐 더 그린다(네이티브 `AnimatedSwitcher` 250ms easeOut).
  const [leaving, setLeaving] = useState<{ tab: number; fromRight: boolean } | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cache, setCache] = useState<Record<number, SetData>>({ [initial.set]: initial.data });
  const [loading, setLoading] = useState(false);
  const [refreshDone, setRefreshDone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [setSheet, setSetSheet] = useState(false);
  const seq = useRef(0);
  const refreshSeq = useRef(0);
  const pollSeq = useRef(0);
  const polling = useRef(false);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const game = games.find((g) => g.gameOrder === set);
  const data = cache[set] ?? EMPTY;
  const live = isSetLive(games, set);
  const locked = !loading && game !== undefined && game.status === 'SCHEDULED';

  useEffect(() => () => {
    if (doneTimer.current) clearTimeout(doneTimer.current);
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
  }, []);

  /** 탭 전환 공통 경로(탭바 탭·스와이프). 방향을 기억해 슬라이드에 쓴다. */
  const changeTab = useCallback(
    (next: number) => {
      if (next === tab || next < 0 || next > 2) return;
      setLeaving({ tab, fromRight: next > tab });
      setTab(next);
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      leaveTimer.current = setTimeout(() => setLeaving(null), 250);
    },
    [tab],
  );

  // 좌우 스와이프로 탭 전환 — 네이티브는 `onHorizontalDragEnd`(속도 200 미만은 스침으로 무시).
  // 안쪽에 가로로 움직이는 영역(`data-no-tab-swipe`: Player Builds)이 있으면 그쪽이 이긴다.
  const swipe = useRef({ tab, changeTab });
  swipe.current = { tab, changeTab };
  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let samples: { x: number; t: number }[] = [];
    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      const blocked = (e.target as Element | null)?.closest('[data-no-tab-swipe], select, input, textarea, .mdb-guide__barrier, .md-toc__strip');
      start = e.touches.length === 1 && p && !blocked ? { x: p.clientX, y: p.clientY } : null;
      samples = p ? [{ x: p.clientX, t: performance.now() }] : [];
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!start || !p) return;
      samples.push({ x: p.clientX, t: performance.now() });
      if (samples.length > 12) samples.shift();
    };
    const end = (e: TouchEvent) => {
      const s = start;
      start = null;
      const p = e.changedTouches[0];
      if (!s || !p) return;
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < 18 || Math.abs(dx) < Math.abs(dy)) return;
      const now = performance.now();
      const last = samples[samples.length - 1];
      const from = samples.find((q) => now - q.t <= 100) ?? samples[0];
      if (!last || !from) return;
      const dt = (last.t - from.t) / 1000;
      const v = dt > 0 ? (last.x - from.x) / dt : 0;
      if (Math.abs(v) < 200) return;
      swipe.current.changeTab(swipe.current.tab + (v < 0 ? 1 : -1));
    };
    document.addEventListener('touchstart', down, { passive: true });
    document.addEventListener('touchmove', move, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    return () => {
      document.removeEventListener('touchstart', down);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
    };
  }, []);

  const select = useCallback(
    async (next: number, list: MatchGame[] = games) => {
      setSet(next);
      setCache((c) => withoutSet(c, next));
      const g = list.find((x) => x.gameOrder === next);
      if (g === undefined || g.status === 'SCHEDULED') return;
      const mine = ++seq.current;
      setLoading(true);
      const d = await loadSetAction(g.gameId, g.status === 'ENDED');
      if (mine !== seq.current) return;
      setCache((c) => ({ ...c, [next]: d }));
      setLoading(false);
    },
    [games],
  );

  const refresh = useCallback(async () => {
    const mine = ++refreshSeq.current;
    pollSeq.current += 1; // 이미 나간 폴링 응답이 새로고침 결과를 덮지 않게 한다
    const r = await refreshMatchAction(match.matchId);
    if (mine !== refreshSeq.current) return;
    if (r.match) setMatch(r.match);
    if (r.games) setGames(r.games);
    const list = r.games ?? games;
    const kept = reselectSet(list, set);
    if (kept !== set) setSet(kept);
    const g = list.find((x) => x.gameOrder === kept);
    if (g && g.status !== 'SCHEDULED') {
      const d = await loadSetAction(g.gameId, g.status === 'ENDED');
      if (mine !== refreshSeq.current) return;
      setCache((c) => ({ ...c, [kept]: d }));
    }
    // 네이티브 새로고침 캡슐처럼 2초간 완료 문구를 보여 준다.
    setRefreshDone(true);
    if (doneTimer.current) clearTimeout(doneTimer.current);
    doneTimer.current = setTimeout(() => setRefreshDone(false), 2000);
  }, [match.matchId, games, set]);

  const linkKey = `${initial.link.tab ?? 0}|${initial.link.set ?? ''}`;
  const lastLink = useRef(linkKey);
  const applyLink = useRef<() => Promise<void>>(async () => {});
  applyLink.current = async () => {
    const r = await refreshMatchAction(match.matchId);
    if (r.match) setMatch(r.match);
    if (r.games) setGames(r.games);
    const list = r.games ?? games;
    changeTab(initial.link.tab ?? 0);
    const target = deepLinkSet(list, set, initial.link.set);
    if (target !== set) await select(target, list);
  };
  useEffect(() => {
    if (lastLink.current === linkKey) return;
    lastLink.current = linkKey;
    void applyLink.current();
  }, [linkKey]);

  /** 캡슐을 누른 새로고침 — 도는 동안 스피너(네이티브 `_refreshing`), 끝나면 '반영 완료' 2초. */
  const tapRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshDone(false);
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh, refreshing]);

  // 네이티브 `AppRefreshIndicator` — 당겨서 새로고침(하단 '새로고침' 캡슐과 같은 `refresh`).
  const tCommon = useTranslations('common');
  const ptr = usePullToRefresh({ onRefresh: refresh, doneLabel: tCommon('refreshDone') });

  // 5초 폴링 — LIVE 세트가 선택돼 있을 때만.
  useEffect(() => {
    if (!live || game === undefined) return;
    const gameId = game.gameId;
    const timer = setInterval(() => {
      if (document.hidden || polling.current) return; // 앞 요청이 안 끝났으면 건너뛴다
      const target = set;
      const mine = ++pollSeq.current;
      polling.current = true;
      void pollSetAction(gameId).then((d) => {
        polling.current = false;
        if (mine !== pollSeq.current) return;
        if (d.pick === null && d.events === null) return;
        setCache((c) => ({
          ...c,
          [target]: { ...(c[target] ?? EMPTY), pick: d.pick ?? c[target]?.pick ?? null, events: d.events ?? c[target]?.events ?? null },
        }));
      }).catch(() => {
        polling.current = false;
      });
    }, POLL_MS);
    return () => {
      clearInterval(timer);
      polling.current = false;
    };
  }, [live, game, set]);

  const setText = {
    inProgress: (n: number) => t('setInProgress', { set: n }),
    winner: (n: number, code: string) => t('setWinner', { set: n, team: code }),
  };
  const side = sideTeams(match, data.pick);
  const status = match.matchStatus;
  const isLive = isLiveMatchStatus(status);
  const stage = stageOf(match.matchTitle);
  const links = match.streamLinks.length > 0
    ? match.streamLinks
    : match.liveStreamUrl ? [{ provider: 'default', label: t('watch'), description: '', url: match.liveStreamUrl }] : [];
  const vod = game?.vodUrl ?? null;

  let action: { label: string; href: string | null };
  if (isLive) action = { label: t('watch'), href: links.length === 1 ? links[0]!.url : null };
  else if (isCompletedStatus(status)) action = { label: vod ? t('replay') : t('ended'), href: vod };
  else action = { label: t('preparing'), href: null };

  const setName = (n: number) => t('setLabel', { order: n });
  const setTextLabel = game !== undefined ? setLabel(match, game, set, setText) : null;
  // 승자 점수는 빨강, 패자·동점은 회색(네이티브 `_ScoreColumn._colorFor`).
  const blueCls = side.blue.score > side.red.score ? 'md-score__num--win' : '';
  const redCls = side.red.score > side.blue.score ? 'md-score__num--win' : '';
  const date = shortDate(match.date);

  const panel = (i: number) =>
    i === 0 ? (
      <PickPanel data={data.pick} locked={locked} loading={loading} match={match} side={side} winnerCode={game?.winnerTeamCode ?? null} version={initial.ddragonVersion} ad={initial.ad} />
    ) : i === 1 ? (
      <EventsPanel data={withNexusEvent(data.events, games, set, match)} locked={locked} loading={loading} status={game?.status} onReload={() => void refresh()} version={initial.ddragonVersion} />
    ) : (
      <RatingPanel data={data.ratings} gameId={game?.gameId ?? ''} matchId={match.matchId} locked={locked || (game !== undefined && game.status !== 'ENDED')} loading={loading} set={set} blueName={side.blue.teamName} redName={side.red.teamName} />
    );

  return (
    <>
      {ptr.node}
      <MatchDetailHeader
        bell={
          games.length > 0 ? (
            // 네이티브 `_showSetSheet` 처럼 바텀시트로 고른다(브라우저 기본 select 휠이 아니라).
            // 보이는 라벨은 '세트 N' 한 가지고, LIVE 표식은 시트 안에서만 붙는다.
            <button type="button" className="md-set" aria-label={t('selectSet')} onClick={() => setSetSheet(true)}>
              <span className="md-set__label" aria-hidden="true">{setName(set)}</span>
              <img className="md-set__chev" src="/icons/chevron-down.svg" alt="" aria-hidden="true" />
            </button>
          ) : undefined
        }
      />

      <section className="md-score">
        <div className="md-score__meta">
          <span className="md-score__league">{[match.leagueInfo, stage].filter(Boolean).join(' ')}</span>
          {date ? <><i className="md-score__dot" aria-hidden="true" /><span className="md-score__date">{date}</span></> : null}
          <span className="md-score__fill" />
          {isLive ? (
            <span className="md-badge md-badge--live"><i aria-hidden="true" />LIVE</span>
          ) : match.scheduledTime ? (
            <span className="md-badge">{match.scheduledTime}</span>
          ) : null}
        </div>
        <div className="md-score__row">
          <Team side="BLUE" team={side.blue} />
          <div className="md-score__mid">
            <div className="md-score__nums">
              <strong className={`md-score__num ${blueCls}`}>{side.blue.score}</strong>
              <strong className="md-score__num md-score__colon">:</strong>
              <strong className={`md-score__num ${redCls}`}>{side.red.score}</strong>
            </div>
            {setTextLabel ? <p className="md-score__set">{setTextLabel}</p> : null}
          </div>
          <Team side="RED" team={side.red} />
        </div>
      </section>

      <div className="md-actionrow">
        {action.href ? (
          <a className="md-action" href={action.href} target="_blank" rel="noreferrer noopener">{action.label}</a>
        ) : links.length > 1 && isLive ? (
          <div className="md-streams">
            {links.map((l) => (
              <a key={l.url} className="md-action" href={l.url} target="_blank" rel="noreferrer noopener">{l.label || l.provider}</a>
            ))}
          </div>
        ) : (
          <span className="md-action md-action--off">{action.label}</span>
        )}
      </div>

      <div className="md-tabs" role="tablist">
        {TAB_KEYS.map((k, i) => (
          <button key={k} type="button" role="tab" aria-selected={tab === i} className={`md-tab${tab === i ? ' md-tab--on' : ''}`} onClick={() => changeTab(i)}>
            <span className="md-tab__in">
              <span className="md-tab__text">{t(k)}</span>
              <span className="md-tab__bar" />
            </span>
          </button>
        ))}
      </div>

      <div className="md-slide">
        {leaving !== null ? (
          <div key={`out-${leaving.tab}`} className={`md-slide__pane md-slide__out-${leaving.fromRight ? 'left' : 'right'}`} aria-hidden="true">
            {panel(leaving.tab)}
          </div>
        ) : null}
        <div key={`in-${tab}`} className={`md-slide__pane${leaving !== null ? ` md-slide__in-${leaving.fromRight ? 'right' : 'left'}` : ''}`}>
          {panel(tab)}
        </div>
      </div>

      {tab !== 0 || locked || data.pick === null ? (
        <div className="md-tail"><AdBanner ad={initial.ad} variant="tail" /></div>
      ) : null}

      <MatchToc active={tab === 0 && leaving === null && !locked && data.pick !== null} />
      <ScrollTop />
      <Sheet open={setSheet} onClose={() => setSetSheet(false)} label={t('selectSet')}>
        <div className="md-setsheet">
          {games.map((g) => (
            <button
              key={g.gameId}
              type="button"
              className={`md-setsheet__row${g.gameOrder === set ? ' md-setsheet__row--on' : ''}`}
              onClick={() => {
                setSetSheet(false);
                if (g.gameOrder !== set) void select(g.gameOrder);
              }}
            >
              <span>{setName(g.gameOrder)}</span>
              {g.status === 'LIVE' ? <em>LIVE</em> : null}
            </button>
          ))}
        </div>
      </Sheet>

      <RefreshPill
        label={refreshDone ? t('refreshDone') : t('refresh')}
        refreshing={refreshing}
        onTap={() => void tapRefresh()}
      />
    </>
  );
}

function Team({ side, team }: { side: 'BLUE' | 'RED'; team: ScheduleMatch['teamA'] }) {
  const blue = side === 'BLUE';
  return (
    <span className="md-team">
      <span className={`md-team__side ${blue ? 'md-team__side--blue' : 'md-team__side--red'}`}>{side}</span>
      <span className="md-team__box">
        {team.teamImageUrl ? <img className="md-team__logo" src={cloudinaryScaled(team.teamImageUrl, 120)} alt="" /> : null}
      </span>
      <TwoLineName className="md-team__name" text={team.teamName || team.teamCode} />
    </span>
  );
}
