import { getLocale, getTranslations } from 'next-intl/server';
import { isLiveMatchStatus, type MatchTeam, type ScheduleMatch } from 'warding-api';

import { readUtcOffset } from '@/shared/lib/index.server';
import { WebLink } from '@/shared/web-link';

import { formatMonthDay, kstDay } from '../lib/rules';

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
 * 카드를 누르면 웹 경기 상세(`/match/:id`)로 간다 — 네이티브 `MatchDetailRouter` 와 같은
 * 창구다. "일정 전체" 는 네이티브 일정 **탭**을 갈아끼운다(`tab`).
 */
export async function TodayMatches({ matches, now }: { matches: ScheduleMatch[]; now: Date }) {
  if (matches.length === 0) return null;
  const t = await getTranslations('home');
  const locale = await getLocale();
  const utcOffset = await readUtcOffset();
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader
          title={t('todayTitle')}
          subtitle={formatMonthDay(kstDay(now, utcOffset), locale)}
          trailing={t('seeAllSchedule')}
          tab="schedule"
        />
      </div>
      <ul className="hm-matches">
        {matches.map((m) => {
          const live = isLiveMatchStatus(m.matchStatus);
          const done = m.matchStatus === 'completed';
          return (
            <li key={m.matchId} className={`hm-match${live ? ' hm-match--live' : ''}`}>
              <WebLink className="hm-match__link" href={`/match/${encodeURIComponent(m.matchId)}`}>
                <div className="hm-match__meta">
                  <span className={`hm-match__badge${live ? ' hm-match__badge--live' : ''}`}>
                    {live ? (
                      <>
                        <span className="hm-live-dot" />
                        LIVE
                      </>
                    ) : done ? (
                      t('matchDone')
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
              </WebLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
