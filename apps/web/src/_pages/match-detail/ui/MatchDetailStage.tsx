'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MatchGame, ScheduleMatch } from 'warding-api';
import { isLiveMatchStatus } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { cloudinaryScaled } from '@/shared/lib';
import { useMatchAlarm } from '@/widgets/match-alarm';

import { loadSetAction, pollSetAction, refreshMatchAction, type SetData } from '../api/actions';
import { POLL_MS, isCompletedStatus, shortDate, sideTeams, stageOf, setLabel } from '../lib/derive';

import { MatchDetailHeader } from './MatchDetailHeader';
import { EventsPanel, PickPanel, RatingPanel } from './Panels';

export type Initial = { match: ScheduleMatch; games: MatchGame[]; set: number; tab: number; data: SetData };

const TAB_KEYS = ['tabPick', 'tabEvents', 'tabRating'] as const;
const EMPTY: SetData = { pick: null, events: null, ratings: null };

/**
 * 경기 상세의 클라이언트 경계 — 세트 전환·탭·5초 폴링·경기 알림.
 *
 * 폴링은 **LIVE 세트가 선택돼 있고 화면이 보일 때만** 돈다(Dart 는 백그라운드에서 멈춘다).
 * 세트마다 받은 데이터를 캐시해 두고 되돌아올 때 다시 받지 않는다. 오래된 응답이
 * 늦게 도착해 다른 세트 화면을 덮지 않도록 요청마다 번호를 매긴다.
 */
export function MatchDetailStage({ initial, loggedIn }: { initial: Initial; loggedIn: boolean }) {
  const t = useTranslations('matchDetail');
  const [match, setMatch] = useState(initial.match);
  const [games, setGames] = useState(initial.games);
  const [set, setSet] = useState(initial.set);
  const [tab, setTab] = useState(initial.tab);
  const [cache, setCache] = useState<Record<number, SetData>>({ [initial.set]: initial.data });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const seq = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const game = games.find((g) => g.gameOrder === set);
  const data = cache[set] ?? EMPTY;
  const live = game?.status === 'LIVE';
  const locked = !loading && game !== undefined && game.status === 'SCHEDULED';

  const showToast = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const select = useCallback(
    async (next: number) => {
      setSet(next);
      const g = games.find((x) => x.gameOrder === next);
      if (g === undefined || g.status === 'SCHEDULED' || cache[next] !== undefined) return;
      const mine = ++seq.current;
      setLoading(true);
      const d = await loadSetAction(g.gameId);
      if (mine !== seq.current) return;
      setCache((c) => ({ ...c, [next]: d }));
      setLoading(false);
    },
    [games, cache],
  );

  const refresh = useCallback(async () => {
    const r = await refreshMatchAction(match.matchId);
    if (r.match) setMatch(r.match);
    if (r.games) setGames(r.games);
    const g = (r.games ?? games).find((x) => x.gameOrder === set);
    if (g && g.status !== 'SCHEDULED') {
      const d = await loadSetAction(g.gameId);
      setCache((c) => ({ ...c, [set]: d }));
    }
  }, [match.matchId, games, set]);

  // 5초 폴링 — LIVE 세트가 선택돼 있을 때만.
  useEffect(() => {
    if (!live || game === undefined) return;
    const gameId = game.gameId;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const target = set;
      void pollSetAction(gameId).then((d) => {
        if (d.pick === null && d.events === null) return;
        setCache((c) => ({
          ...c,
          [target]: { ...(c[target] ?? EMPTY), pick: d.pick ?? c[target]?.pick ?? null, events: d.events ?? c[target]?.events ?? null },
        }));
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [live, game, set]);

  const label = (t: { teamCode: string; teamName: string }) => (t.teamCode !== '' ? t.teamCode : t.teamName);
  const alarm = useMatchAlarm({
    matchId: match.matchId,
    loggedIn,
    homeName: label(match.teamA),
    awayName: label(match.teamB),
    onLogin: () => requestNavigate('login'),
    onToast: showToast,
  });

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

  return (
    <>
      <MatchDetailHeader
        bell={
          <>
          {games.length > 0 ? (
            <label className="md-set">
              <span className="md-sr">{t('selectSet')}</span>
              <select value={set} onChange={(e) => void select(Number(e.target.value))}>
                {games.map((g) => (
                  <option key={g.gameId} value={g.gameOrder}>
                    SET {g.gameOrder}{g.status === 'LIVE' ? ' · LIVE' : ''}
                  </option>
                ))}
              </select>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </label>
          ) : null}
          <button type="button" className={`md-bell${alarm.on ? ' md-bell--on' : ''}`} aria-label={t('alarm')} onClick={alarm.onTap}>
            <svg viewBox="0 0 24 24" fill={alarm.on ? 'currentColor' : 'none'} aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          </>
        }
      />

      <section className="md-score">
        <div className="md-score__meta">
          <span>{[match.leagueInfo, stage].filter(Boolean).join(' ')}{shortDate(match.date) ? ` · ${shortDate(match.date)}` : ''}</span>
          {isLive ? <span className="md-live">LIVE</span> : match.scheduledTime ? <span>{match.scheduledTime}</span> : null}
        </div>
        <div className="md-score__row">
          <Team side="BLUE" team={side.blue} />
          <strong className="md-score__num">{side.blue.score} : {side.red.score}</strong>
          <Team side="RED" team={side.red} />
        </div>
        {game !== undefined && setLabel(match, game, set, setText) ? <p className="md-score__set">{setLabel(match, game, set, setText)}</p> : null}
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
      </section>

      <div className="md-tabs" role="tablist">
        {TAB_KEYS.map((k, i) => (
          <button key={k} type="button" role="tab" aria-selected={tab === i} className={`md-tab${tab === i ? ' md-tab--on' : ''}`} onClick={() => setTab(i)}>
            {t(k)}
          </button>
        ))}
        <button type="button" className="md-refresh" onClick={() => void refresh()}>{t('refresh')}</button>
      </div>

      {tab === 0 ? <PickPanel data={data.pick} locked={locked} loading={loading} match={match} side={side} /> : null}
      {tab === 1 ? <EventsPanel data={data.events} locked={locked} loading={loading} /> : null}
      {tab === 2 ? <RatingPanel data={data.ratings} gameId={game?.gameId ?? ''} locked={locked} loading={loading} /> : null}

      {alarm.sheet}
      {toast !== null ? <p className="md-toast" role="status">{toast}</p> : null}
    </>
  );
}

function Team({ side, team }: { side: string; team: ScheduleMatch['teamA'] }) {
  return (
    <span className="md-team">
      <span className="md-team__side">{side}</span>
      {team.teamImageUrl ? <img className="md-team__logo" src={cloudinaryScaled(team.teamImageUrl, 56)} alt="" /> : <span className="md-team__logo" />}
      <span className="md-team__name">{team.teamCode || team.teamName}</span>
    </span>
  );
}
