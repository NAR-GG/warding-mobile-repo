'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { DetailHeader } from 'warding-ui';
import type { PlayerSubscription, SoloRankSnapshot } from 'warding-api';

import { goBack } from '@/shared/bridge';

import { classify, filterEntries, quietView, type MyPlayerEntry } from '../lib/classify';
import { PlayerRow } from './PlayerRow';

/** 팀 칩의 "전체" 값. 팀 코드와 겹치지 않는 내부 키(Dart `_allTeams`). */
const ALL = '__all__';

/**
 * 내 선수 화면의 **상태를 쥐는 곳** — Dart `MyPlayersViewModel` +
 * `MyPlayersScreen` 의 웹 구현이다. 서버가 받아 온 값(구독 명단·솔랭 스냅샷)을
 * 초기값으로 받고, 검색·필터·접기는 전부 여기서 클라이언트로 돈다.
 *
 * **네이티브처럼 한 번 받고 끝이다**(5초 폴링 없음 — 선수 페이지와 다르다). 선수
 * 페이지에서 돌아오면 이 화면이 다시 마운트되며 서버가 새로 받아 온다.
 */
export function MyPlayersStage({
  initialPlayers,
  solo,
  host,
  initialNow,
}: {
  initialPlayers: PlayerSubscription[];
  solo: SoloRankSnapshot | null;
  host: string;
  initialNow: Date;
}) {
  const t = useTranslations('myPlayers');
  const players = initialPlayers;
  const [query, setQuery] = useState('');
  const [teamCode, setTeamCode] = useState<string | null>(null);
  const [quietExpanded, setQuietExpanded] = useState(false);

  const all = useMemo(() => classify(players, solo), [players, solo]);
  const filter = { query, teamCode };
  const live = filterEntries(all.live, filter);
  const played = filterEntries(all.played, filter);
  const quiet = filterEntries(all.quiet, filter);
  const { visible: quietVisible, hidden, collapsible } = quietView(quiet, quietExpanded);

  const teamCodes = all.teamCodes;

  const emptyMessage =
    players.length === 0
      ? t('empty')
      : live.length === 0 && played.length === 0 && quiet.length === 0
        ? t('noResult')
        : null;

  const rows = (list: readonly MyPlayerEntry[]) => (
    <ul className="mp-list">
      {list.map((e) => (
        <PlayerRow key={e.player.playerId} entry={e} host={host} initialNow={initialNow} />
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
      <DetailHeader title={t('title')} align="start" onBack={goBack} />

      <div className="mp-search">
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

      {teamCodes.length > 0 ? (
        <div className="mp-chips" role="group" aria-label={t('teamAria')}>
          {[ALL, ...teamCodes].map((v) => {
            const on = (teamCode ?? ALL) === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                className={`mp-chip${on ? ' mp-chip--on' : ''}`}
                onClick={() => setTeamCode(v === ALL ? null : v)}
              >
                {v === ALL ? t('filterAll') : v}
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

    </>
  );
}
