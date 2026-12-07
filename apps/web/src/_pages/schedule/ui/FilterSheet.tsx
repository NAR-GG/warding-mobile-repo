'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { FilterTeam } from 'warding-api';
import { CommonButton } from 'warding-ui';

import { Sheet, SelectDropdownField, type SelectOption } from '@/shared/ui';

import { loadTeamsAction } from '../api/actions';
import { ALL_LEAGUES, type ScheduleFilter, type Sort } from '../lib/filter';
import { leagueIconSrc } from '../lib/leagueIcon';

type League = { code: string; name: string };

/** 지금 펼쳐진 드롭다운. 한 번에 하나만 열린다. Dart `_OpenField`. */
type OpenField = 'none' | 'season' | 'league' | 'team' | 'sort';

/** 팀 목록의 '전체' 가상 항목 키 — Dart 는 이름 '전체' 를 센티널로 쓴다. 팀 이름과 겹치지 않게 둔다. */
const ALL_TEAMS = '\u0000all';

/**
 * 일정 필터 시트 — 시즌·리그·팀(다중)·정렬. Dart `ScheduleListFilterSheet`(`NarFilterSheet` +
 * `NarSelectDropdownField` 4개)이다.
 *
 * 네 필드 모두 체크박스 드롭다운이다. 시즌·리그·정렬은 단일 선택이라 고르면 닫히고, 팀만 다중 선택이라
 * 열어 둔 채 토글한다. 리그가 '전체'면 팀 필드를 숨긴다. 팀 목록 맨 앞에 '전체' 항목이 있고, 팀 선택은
 * Dart `updateSelectedTeams` 의 규칙(전부 해제하면 전체로 복귀·전체를 고르면 개별 선택 해제 등)을 따른다.
 *
 * 네이티브는 고르는 즉시 목록을 다시 조회하지만, 웹은 적용이 곧 화면 전체 재조회(URL 이동)라 **초안**만 바꾸고
 * '조회하기' 를 눌러야 적용한다. 초기화는 시즌·리그·팀만 되돌리고 정렬은 건드리지 않는다(필터가 아니라 보기 방식이라서).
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
  const [openField, setOpenField] = useState<OpenField>('none');
  // 리그를 빠르게 바꿀 때 늦게 온 이전 응답이 덮지 않게 한다.
  const seq = useRef(0);

  // 시트를 열 때마다 현재 필터로 초안을 되돌린다.
  useEffect(() => {
    if (!open) return;
    setDraft(filter);
    setTeamList(teams);
    setTeamsFailed(false);
    setTeamsLoading(false);
    setOpenField('none');
  }, [open, filter, teams]);

  const toggleField = (f: OpenField) => setOpenField((cur) => (cur === f ? 'none' : f));

  async function pickLeague(code: string) {
    setDraft((d) => ({ ...d, league: code, teams: [] }));
    setTeamsFailed(false);
    const mine = ++seq.current;
    if (code === ALL_LEAGUES) {
      setTeamsLoading(false);
      setTeamList([]);
      return;
    }
    setTeamList([]);
    setTeamsLoading(true);
    const r = await loadTeamsAction(code);
    if (mine !== seq.current) return;
    setTeamsLoading(false);
    if (r.ok) setTeamList(r.teams);
    else setTeamsFailed(true);
  }

  /** Dart `updateSelectedTeams` — '전체'(빈 배열) 규칙을 지키며 팀을 토글한다. */
  function toggleTeam(key: string) {
    setDraft((d) => {
      const prev = new Set(d.teams.length === 0 ? [ALL_TEAMS] : d.teams);
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      const wasAll = prev.has(ALL_TEAMS);
      const hasAll = next.has(ALL_TEAMS);
      let result: Set<string>;
      if (next.size === 0) result = new Set([ALL_TEAMS]);
      else if (hasAll && !wasAll) result = new Set([ALL_TEAMS]);
      else if (hasAll && next.size > 1) {
        next.delete(ALL_TEAMS);
        result = next;
      } else result = next;
      return { ...d, teams: result.has(ALL_TEAMS) ? [] : [...result] };
    });
  }

  function reset() {
    setOpenField('none');
    void pickLeague(ALL_LEAGUES);
    setDraft((d) => ({ ...d, season: defaults.season, league: ALL_LEAGUES, teams: [] }));
  }

  const leagueIsAll = draft.league === ALL_LEAGUES;
  // 시즌은 오래된 것 → 최근 순(Dart `seasons` 가 그렇다). 못 받았으면 현재 시즌만 둔다.
  const years = [...seasonYears].sort((a, b) => a - b);
  const seasonOptions: SelectOption[] = (years.length > 0 ? years : [draft.season]).map((y) => ({
    key: String(y),
    name: String(y),
    selected: y === draft.season,
  }));
  const leagueName = (l: League) => (l.code === ALL_LEAGUES ? t('all') : l.name || l.code);
  const leagueOptions: SelectOption[] = leagues.map((l) => ({
    key: l.code,
    name: leagueName(l),
    selected: l.code === draft.league,
    icon: leagueIconSrc(l.code),
  }));
  const currentLeague = leagues.find((l) => l.code === draft.league);
  const teamOptions: SelectOption[] = [
    { key: ALL_TEAMS, name: t('all'), selected: draft.teams.length === 0 },
    ...teamList.map((tm) => ({
      key: tm.teamName,
      name: tm.teamName,
      selected: draft.teams.includes(tm.teamName),
    })),
  ];
  const sortLabel: Record<Sort, string> = {
    0: t('sortRecent'),
    1: t('sortOldest'),
    2: t('sortUpcoming'),
  };
  const sortOptions: SelectOption[] = ([0, 1, 2] as const).map((s) => ({
    key: String(s),
    name: sortLabel[s],
    selected: s === draft.sort,
  }));

  return (
    <Sheet open={open} onClose={onClose} label={t('filter')} frame>
      <div className="sc-fs">
        <div className="sc-fs__head">
          <button type="button" className="sc-fs__btn" onClick={reset} aria-label={t('reset')}>
            <img src="/icons/reset.svg" alt="" className="sc-fs__reset" />
          </button>
          <h2>{t('filter')}</h2>
          <button type="button" className="sc-fs__btn" onClick={onClose} aria-label={t('close')}>
            <img src="/icons/close.svg" alt="" className="sc-fs__close" />
          </button>
        </div>

        <div className="sc-fs__body">
          <SelectDropdownField
            label={t('season')}
            placeholder={t('select')}
            summary={String(draft.season)}
            options={seasonOptions}
            isOpen={openField === 'season'}
            onTapBox={() => toggleField('season')}
            onToggle={(k) => {
              setDraft((d) => ({ ...d, season: Number(k) }));
              setOpenField('none');
            }}
          />
          <SelectDropdownField
            label={t('league')}
            placeholder={t('all')}
            // '전체'는 기본값이라 요약 없이 placeholder 로 둔다(셀렉트 박스 테두리도 그때만 빠진다).
            summary={leagueIsAll ? null : currentLeague ? leagueName(currentLeague) : draft.league}
            options={leagueOptions}
            isOpen={openField === 'league'}
            onTapBox={() => toggleField('league')}
            onToggle={(k) => {
              void pickLeague(k);
              setOpenField('none');
            }}
          />
          {/* 리그 '전체' 는 팀 스코프가 없어 팀 목록이 '전체' 뿐이므로 팀 필드를 숨긴다. */}
          {leagueIsAll ? null : (
            <div className="sc-fs__team">
              <SelectDropdownField
                label={t('team')}
                placeholder={teamsLoading ? t('loading') : t('all')}
                summary={draft.teams.length === 0 ? null : draft.teams.join(', ')}
                options={teamOptions}
                isOpen={openField === 'team'}
                onTapBox={() => toggleField('team')}
                onToggle={toggleTeam}
              />
              {teamsFailed ? <p className="sc-fs__note">{t('filterLoadFailed')}</p> : null}
            </div>
          )}
          <SelectDropdownField
            label={t('sort')}
            placeholder={t('select')}
            summary={sortLabel[draft.sort]}
            options={sortOptions}
            isOpen={openField === 'sort'}
            onTapBox={() => toggleField('sort')}
            onToggle={(k) => {
              setDraft((d) => ({ ...d, sort: Number(k) as Sort }));
              setOpenField('none');
            }}
          />
        </div>

        <div className="sc-fs__apply">
          <CommonButton disabled={teamsLoading} onClick={() => onApply(draft)}>
            {t('apply')}
          </CommonButton>
        </div>
      </div>
    </Sheet>
  );
}
