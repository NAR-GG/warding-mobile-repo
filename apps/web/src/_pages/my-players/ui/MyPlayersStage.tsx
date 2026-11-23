'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { DetailHeader } from 'warding-ui';
import type { PlayerSubscription, SoloRankSnapshot, WorldsTodayRecord } from 'warding-api';

import { goBack, requestNavigate } from '@/shared/bridge';

import { setPlayerAlarmAction, setPlayerSubscribedAction } from '../api/actions';
import {
  classify,
  filterEntries,
  leagueCodesOf,
  patchPlayer,
  quietView,
  visibleTeamCodes,
  type MyPlayerEntry,
} from '../lib/classify';
import { resolveImageUrl } from '@/shared/lib';
import { PlayerRow } from './PlayerRow';
import { TeamBadge } from './parts';
import { WorldsPlayerSheet } from './WorldsPlayerSheet';

/** 리그·팀 칩의 "전체" 값. 리그·팀 코드와 겹치지 않는 내부 키(Dart `_allTeams`). */
const ALL = '__all__';

type Confirmed = Pick<PlayerSubscription, 'subscribed' | 'startEnabled' | 'endEnabled'>;

const pick = (p: PlayerSubscription): Confirmed => ({
  subscribed: p.subscribed,
  startEnabled: p.startEnabled,
  endEnabled: p.endEnabled,
});

/** 리그 아이콘 파일(`public/icons/leagues`). 모르는 리그는 아이콘 없이 글자만. */
const LEAGUE_ICON: Readonly<Record<string, string>> = {
  LCK: '/icons/leagues/lck.svg',
  LPL: '/icons/leagues/lpl.svg',
  LEC: '/icons/leagues/lec.svg',
  LCS: '/icons/leagues/lcs.png',
  LCP: '/icons/leagues/lcp.svg',
  CBLOL: '/icons/leagues/cblol.svg',
};

/**
 * 내 선수·월즈 솔랭 화면의 **상태를 쥐는 곳** — Dart `MyPlayersViewModel` +
 * `MyPlayersScreen` 의 웹 구현이다. 서버가 받아 온 값(구독 명단·솔랭 스냅샷)을
 * 초기값으로 받고, 검색·필터·접기·구독 시트는 전부 여기서 클라이언트로 돈다.
 *
 * **네이티브처럼 한 번 받고 끝이다**(5초 폴링 없음 — 선수 페이지와 다르다). 선수
 * 페이지에서 돌아오면 이 화면이 다시 마운트되며 서버가 새로 받아 온다.
 *
 * 구독 변경은 **낙관적**이다 — 화면을 먼저 바꾸고 실패하면 되돌린다. 같은 선수의
 * 요청은 순서대로 보낸다(앞 요청이 늦게 끝나 뒤 요청을 덮는 일이 없다). 되돌리는 값은
 * 마지막으로 **서버가 확인한** 상태다 — 요청 둘이 겹쳐 실패해도 화면이 서버와 같아진다.
 */
export function MyPlayersStage({
  worlds,
  initialPlayers,
  solo,
  today,
  host,
  initialNow,
  loggedIn,
}: {
  worlds: boolean;
  initialPlayers: PlayerSubscription[];
  solo: SoloRankSnapshot | null;
  today: Record<number, WorldsTodayRecord>;
  host: string;
  initialNow: Date;
  loggedIn: boolean;
}) {
  const t = useTranslations('myPlayers');
  const [players, setPlayers] = useState(initialPlayers);
  const [query, setQuery] = useState('');
  const [teamCode, setTeamCode] = useState<string | null>(null);
  const [leagueCode, setLeagueCode] = useState<string | null>(null);
  const [subscribedOnly, setSubscribedOnly] = useState(false);
  const [quietExpanded, setQuietExpanded] = useState(false);
  const [sheetId, setSheetId] = useState<number | null>(null);

  const all = useMemo(() => classify(players, solo), [players, solo]);
  const filter = { query, teamCode, leagueCode, subscribedOnly };
  const live = filterEntries(all.live, filter);
  const played = filterEntries(all.played, filter);
  const quiet = filterEntries(all.quiet, filter);
  const { visible: quietVisible, hidden, collapsible } = quietView(quiet, quietExpanded);

  const leagueCodes = leagueCodesOf(all.teamCodes);
  const teamCodes = visibleTeamCodes(all.teamCodes, leagueCode);
  const subscribedInRoster = players.filter((p) => p.subscribed).length;

  // ── 구독 변경(낙관적 + 선수별 직렬화) ───────────────────
  const playersRef = useRef(players);
  playersRef.current = players;
  const confirmed = useRef(new Map<number, Confirmed>());
  const chain = useRef(new Map<number, Promise<void>>());
  const inflight = useRef(new Map<number, number>());

  const mutate = useCallback(
    (
      playerId: number,
      target: Confirmed,
      run: () => ReturnType<typeof setPlayerSubscribedAction>,
    ) => {
      const current = playersRef.current.find((p) => p.playerId === playerId);
      if (current === undefined) return;
      if (!confirmed.current.has(playerId)) confirmed.current.set(playerId, pick(current));

      setPlayers((ps) => patchPlayer(ps, playerId, target));
      inflight.current.set(playerId, (inflight.current.get(playerId) ?? 0) + 1);

      const settle = (ok: boolean, serverState: Confirmed | null, unauthorized: boolean) => {
        const left = (inflight.current.get(playerId) ?? 1) - 1;
        inflight.current.set(playerId, left);
        if (ok) confirmed.current.set(playerId, target);
        else if (serverState !== null) confirmed.current.set(playerId, serverState);
        if (unauthorized) requestNavigate('login');
        // 뒤에 대기 중인 요청이 있으면 그쪽 낙관값을 유지한다(깜빡임 방지).
        if (!ok && left === 0) {
          setPlayers((ps) => patchPlayer(ps, playerId, confirmed.current.get(playerId)!));
        }
      };

      const prev = chain.current.get(playerId) ?? Promise.resolve();
      const next = prev
        .then(run)
        .then((r) => {
          if (r.kind === 'ok') return settle(true, null, false);
          if (r.kind === 'partial') {
            // 구독은 됐고 알림 토글만 못 맞췄다 — 서버는 기본값(시작 켜짐·종료 꺼짐)이다.
            return settle(false, { subscribed: true, startEnabled: true, endEnabled: false }, r.unauthorized);
          }
          return settle(false, null, r.kind === 'unauthorized');
        })
        .catch(() => settle(false, null, false));
      chain.current.set(playerId, next);
    },
    [],
  );

  const setSubscribed = (playerId: number, next: boolean, start: boolean, end: boolean) =>
    mutate(playerId, { subscribed: next, startEnabled: start, endEnabled: end }, () =>
      setPlayerSubscribedAction(playerId, next, start, end),
    );

  const setAlarms = (playerId: number, start: boolean, end: boolean) =>
    mutate(playerId, { subscribed: true, startEnabled: start, endEnabled: end }, () =>
      setPlayerAlarmAction(playerId, start, end),
    );

  // ── 렌더 ─────────────────────────────────────────────────
  const sheetEntry: MyPlayerEntry | undefined =
    sheetId === null
      ? undefined
      : [...all.live, ...all.played, ...all.quiet].find((e) => e.player.playerId === sheetId);

  const emptyMessage =
    players.length === 0
      ? worlds
        ? t('emptyRoster')
        : t('empty')
      : worlds && subscribedOnly && subscribedInRoster === 0
        ? t('empty')
        : live.length === 0 && played.length === 0 && quiet.length === 0
          ? t('noResult')
          : null;

  const rows = (list: readonly MyPlayerEntry[]) => (
    <ul className="mp-list">
      {list.map((e) => (
        <PlayerRow
          key={e.player.playerId}
          entry={e}
          host={host}
          initialNow={initialNow}
          worlds={worlds}
          onBell={setSheetId}
        />
      ))}
    </ul>
  );

  const group = (title: string, count: number, list: readonly MyPlayerEntry[]) => (
    <section>
      <h2 className="mp-group">
        <span>{title}</span>
        <span className="mp-group__count">{t('groupCount', { count })}</span>
      </h2>
      {rows(list)}
    </section>
  );

  return (
    <>
      <DetailHeader
        title={worlds ? t('worldsTitle') : t('title')}
        align="start"
        onBack={goBack}
        titleLeading={
          worlds ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="mp-title-icon" src="/icons/leagues/worlds.png" alt="" />
          ) : undefined
        }
      />

      {worlds ? (
        <div className="mp-tabs" role="tablist">
          {[
            { label: `${t('tabAll')} ${players.length}`, only: false },
            { label: `${t('tabSubscribed')} ${subscribedInRoster}`, only: true },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={subscribedOnly === tab.only}
              className={`mp-tab${subscribedOnly === tab.only ? ' mp-tab--on' : ''}`}
              onClick={() => setSubscribedOnly(tab.only)}
            >
              <span className="mp-tab__label">{tab.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className={`mp-search${worlds ? ' mp-search--worlds' : ''}`}>
        <svg className="mp-search__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          className="mp-search__input"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          placeholder={t('searchHint')}
          aria-label={t('searchHint')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {worlds && leagueCodes.length > 1 ? (
        <div className="mp-chips mp-chips--tight" role="group" aria-label={t('leagueAria')}>
          {[ALL, ...leagueCodes].map((v) => {
            const on = (leagueCode ?? ALL) === v;
            const icon = v === ALL ? undefined : LEAGUE_ICON[v];
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                className={`mp-chip${on ? ' mp-chip--on' : ''}`}
                onClick={() => {
                  const next = v === ALL ? null : v;
                  if (next === leagueCode) return;
                  setLeagueCode(next);
                  // 리그를 바꾸면 팀 필터는 풀린다 — 다른 리그 팀이 걸린 채 빈 목록이 되지 않게.
                  setTeamCode(null);
                }}
              >
                {icon !== undefined ? (
                  <span
                    className="mp-chip__icon"
                    style={{ maskImage: `url(${icon})`, WebkitMaskImage: `url(${icon})` }}
                    aria-hidden="true"
                  />
                ) : null}
                {v === ALL ? t('filterAll') : v}
              </button>
            );
          })}
        </div>
      ) : null}

      {teamCodes.length > 0 ? (
        <div className={`mp-chips${worlds ? ' mp-chips--tight' : ''}`} role="group" aria-label={t('teamAria')}>
          {[ALL, ...teamCodes].map((v) => {
            const on = (teamCode ?? ALL) === v;
            const logo = v === ALL ? null : resolveImageUrl(all.teamLogos[v] ?? '', host);
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                className={`mp-chip${on ? ' mp-chip--on' : ''}`}
                onClick={() => setTeamCode(v === ALL ? null : v)}
              >
                {worlds && v !== ALL ? <TeamBadge code={v} url={logo} size={16} /> : null}
                {v === ALL ? (worlds ? t('allTeams') : t('filterAll')) : v}
              </button>
            );
          })}
        </div>
      ) : null}

      {emptyMessage !== null ? (
        <p className="mp-message">{emptyMessage}</p>
      ) : (
        <>
          {live.length > 0 ? group(t('groupLive'), live.length, live) : null}
          {played.length > 0 ? group(t('groupPlayed'), played.length, played) : null}
          {quiet.length > 0 ? (
            <>
              {group(t('groupQuiet'), quiet.length, quietVisible)}
              {collapsible ? (
                <button
                  type="button"
                  className="mp-more"
                  aria-expanded={quietExpanded}
                  onClick={() => setQuietExpanded((v) => !v)}
                >
                  {quietExpanded ? t('showLess') : t('showMore', { count: hidden })}
                  <svg
                    className={`mp-more__chev${quietExpanded ? ' mp-more__chev--up' : ''}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 9l6 6 6-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              ) : null}
            </>
          ) : null}
          <div className="mp-bottom" />
        </>
      )}

      {sheetEntry !== undefined ? (
        <WorldsPlayerSheet
          key={sheetEntry.player.playerId}
          entry={sheetEntry}
          record={today[sheetEntry.player.playerId] ?? null}
          host={host}
          initialNow={initialNow}
          onClose={() => setSheetId(null)}
          onToggleSubscribe={(next, start, end) => {
            // 비회원이면 구독 대신 로그인으로 보낸다(기존 `navigate('login')` — 새 메시지 없음).
            if (!loggedIn) {
              requestNavigate('login');
              return;
            }
            setSubscribed(sheetEntry.player.playerId, next, start, end);
          }}
          onAlarms={(start, end) => setAlarms(sheetEntry.player.playerId, start, end)}
        />
      ) : null}
    </>
  );
}
