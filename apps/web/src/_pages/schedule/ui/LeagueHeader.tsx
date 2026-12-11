import type { ScheduleMatch } from 'warding-api';

import { leagueIconSrc } from '../lib/leagueIcon';

/** 같은 날 안에서 리그가 바뀌는 지점마다 끊는다(네이티브 `_LeagueHeaderItem`). */
export function leagueRuns(matches: ScheduleMatch[]): { league: string; matches: ScheduleMatch[] }[] {
  const runs: { league: string; matches: ScheduleMatch[] }[] = [];
  for (const m of matches) {
    const last = runs[runs.length - 1];
    if (last !== undefined && last.league === m.leagueInfo) last.matches.push(m);
    else runs.push({ league: m.leagueInfo, matches: [m] });
  }
  return runs;
}

/** 리그 헤더 — 아이콘(50×50 틀에 30×30 흰색) + 리그 이름 + 2px 페이드 선(네이티브 `MatchLeagueHeader`). */
export function LeagueHeader({ name }: { name: string }) {
  const icon = leagueIconSrc(name);
  return (
    <div className="sc-league">
      <div className="sc-league__row">
        {icon !== null ? (
          <span className="sc-league__icon">
            <img src={icon} alt="" />
          </span>
        ) : null}
        <span className="sc-league__name">{name}</span>
      </div>
      <div className="sc-league__rule" />
    </div>
  );
}
