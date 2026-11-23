import { isLiveMatchStatus, type MatchTeam, type ScheduleMatch } from 'warding-api';

import { todayLabel } from '../lib/rules';

import { SectionHeader, TeamBadge } from './parts';

function Row({ team, other, done }: { team: MatchTeam; other: MatchTeam; done: boolean }) {
  const win = done && team.score > other.score;
  const lose = done && !win;
  return (
    <div className={`hm-match__row${lose ? ' hm-match__row--lose' : ''}`}>
      <TeamBadge code={team.teamCode} imageUrl={team.teamImageUrl || null} size={24} />
      <span className="hm-match__code">{team.teamCode}</span>
      <span className={`hm-match__score${win ? ' hm-match__score--win' : ''}`}>{team.score}</span>
    </div>
  );
}

/**
 * 오늘 경기 — Flutter `home_today_matches_section.dart`. 없으면 섹션이 통째로 없다
 * (앞 간격도 함께 — 호출부가 섹션 단위로 감싼다).
 *
 * **카드를 눌러도 이동하지 않는다(TODO).** 경기 상세는 아직 웹에 없고, 웹에서 네이티브 경기
 * 상세로 가려면 브리지 메시지(`kNativeRoutes` 에 경기 상세)가 필요해서 새로 만들지 않았다.
 * 경기 상세가 웹으로 오면 `WebLink` 로 바꾼다 — 일정 화면의 `MatchCard` 와 같은 상태다.
 */
export function TodayMatches({ matches, now }: { matches: ScheduleMatch[]; now: Date }) {
  if (matches.length === 0) return null;
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title="오늘의 경기" subtitle={todayLabel(now)} trailing="일정 전체" href="/schedule" />
      </div>
      <ul className="hm-matches">
        {matches.map((m) => {
          const live = isLiveMatchStatus(m.matchStatus);
          const done = m.matchStatus === 'completed';
          return (
            <li key={m.matchId} className={`hm-match${live ? ' hm-match--live' : ''}`}>
              <div className="hm-match__meta">
                <span className={`hm-match__badge${live ? ' hm-match__badge--live' : ''}`}>
                  {live ? (
                    <>
                      <span className="hm-live-dot" />
                      LIVE
                    </>
                  ) : done ? (
                    '종료'
                  ) : (
                    m.scheduledTime
                  )}
                </span>
                <span className="hm-match__title">
                  {m.leagueInfo} · {m.matchTitle.split(' | ')[0]}
                </span>
              </div>
              <Row team={m.teamA} other={m.teamB} done={done} />
              <Row team={m.teamB} other={m.teamA} done={done} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
