'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { FilterTeam } from 'warding-api';

import { Sheet } from '@/shared/ui';

import { loadTeamsAction } from '../api/actions';
import { ALL_LEAGUES, type ScheduleFilter, type Sort } from '../lib/filter';

type League = { code: string; name: string };

/**
 * 일정 필터 시트 — 시즌·리그·팀(다중)·정렬. Dart `ScheduleListFilterSheet` 이다.
 *
 * 고르는 동안은 **초안**만 바꾸고 '조회하기' 를 눌러야 적용한다(네이티브는 즉시 적용하지만, 웹은
 * 적용이 곧 화면 전체 재조회라 한 번에 보낸다). 리그를 바꾸면 그 리그의 팀 목록을 새로 받는다.
 * 초기화는 시즌·리그·팀만 되돌리고 정렬은 건드리지 않는다(필터가 아니라 보기 방식이라서).
 */
export function FilterSheet({
  open,
  onClose,
  filter,
  defaults,
  leagues,
  teams,
  seasonYears,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  filter: ScheduleFilter;
  defaults: ScheduleFilter;
  leagues: readonly League[];
  /** 현재 필터 리그의 팀 목록(서버가 준다). */
  teams: readonly FilterTeam[];
  seasonYears: readonly number[];
  onApply: (next: ScheduleFilter) => void;
}) {
  const t = useTranslations('schedule');
  const [draft, setDraft] = useState(filter);
  const [teamList, setTeamList] = useState<readonly FilterTeam[]>(teams);
  const [teamsFailed, setTeamsFailed] = useState(false);
  const [teamsLoading, setTeamsLoading] = useState(false);
  // 리그를 빠르게 바꿀 때 늦게 온 이전 응답이 덮지 않게 한다.
  const seq = useRef(0);

  // 시트를 열 때마다 현재 필터로 초안을 되돌린다.
  useEffect(() => {
    if (!open) return;
    setDraft(filter);
    setTeamList(teams);
    setTeamsFailed(false);
  }, [open, filter, teams]);

  async function pickLeague(code: string) {
    setDraft((d) => ({ ...d, league: code, teams: [] }));
    setTeamsFailed(false);
    if (code === ALL_LEAGUES) {
      setTeamList([]);
      return;
    }
    const mine = ++seq.current;
    setTeamsLoading(true);
    const r = await loadTeamsAction(code);
    if (mine !== seq.current) return;
    setTeamsLoading(false);
    if (r.ok) setTeamList(r.teams);
    else {
      setTeamList([]);
      setTeamsFailed(true);
    }
  }

  const toggleTeam = (name: string) =>
    setDraft((d) => ({
      ...d,
      teams: d.teams.includes(name) ? d.teams.filter((x) => x !== name) : [...d.teams, name],
    }));

  const years = [...seasonYears].sort((a, b) => b - a);
  const sortLabel: Record<Sort, string> = {
    0: t('sortRecent'),
    1: t('sortOldest'),
    2: t('sortUpcoming'),
  };

  function reset() {
    void pickLeague(ALL_LEAGUES);
    setDraft((d) => ({ ...d, season: defaults.season, league: ALL_LEAGUES, teams: [] }));
  }

  return (
    <Sheet open={open} onClose={onClose} label={t('filter')} aboveNav>
      <div className="sc-fs">
        <div className="sc-fs__head">
          <button type="button" className="sc-fs__btn" onClick={reset} aria-label={t('reset')}>
            ↺
          </button>
          <h2>{t('filter')}</h2>
          <button type="button" className="sc-fs__btn" onClick={onClose} aria-label={t('close')}>
            ×
          </button>
        </div>

        <label className="sc-fs__field">
          <span>{t('season')}</span>
          <select
            value={draft.season}
            onChange={(e) => setDraft((d) => ({ ...d, season: Number(e.target.value) }))}
          >
            {(years.length > 0 ? years : [draft.season]).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <label className="sc-fs__field">
          <span>{t('league')}</span>
          <select value={draft.league} onChange={(e) => void pickLeague(e.target.value)}>
            {leagues.map((l) => (
              <option key={l.code} value={l.code}>
                {l.code === ALL_LEAGUES ? t('all') : l.name || l.code}
              </option>
            ))}
          </select>
        </label>

        {draft.league !== ALL_LEAGUES ? (
          <div className="sc-fs__field" role="group" aria-label={t('team')}>
            <span>{t('team')}</span>
            {teamsLoading ? (
              <p className="sc-fs__note">{t('loading')}</p>
            ) : teamsFailed ? (
              <p className="sc-fs__note">{t('filterLoadFailed')}</p>
            ) : (
              <div className="sc-fs__chips">
                <button
                  type="button"
                  className={`sc-fs__chip${draft.teams.length === 0 ? ' sc-fs__chip--on' : ''}`}
                  aria-pressed={draft.teams.length === 0}
                  onClick={() => setDraft((d) => ({ ...d, teams: [] }))}
                >
                  {t('all')}
                </button>
                {teamList.map((tm) => (
                  <button
                    key={tm.teamId}
                    type="button"
                    className={`sc-fs__chip${draft.teams.includes(tm.teamName) ? ' sc-fs__chip--on' : ''}`}
                    aria-pressed={draft.teams.includes(tm.teamName)}
                    onClick={() => toggleTeam(tm.teamName)}
                  >
                    {tm.teamCode || tm.teamName}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <label className="sc-fs__field">
          <span>{t('sort')}</span>
          <select
            value={draft.sort}
            onChange={(e) => setDraft((d) => ({ ...d, sort: Number(e.target.value) as Sort }))}
          >
            {([0, 1, 2] as const).map((s) => (
              <option key={s} value={s}>
                {sortLabel[s]}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="sc-fs__apply"
          disabled={teamsLoading}
          onClick={() => onApply(draft)}
        >
          {t('apply')}
        </button>
      </div>
    </Sheet>
  );
}
