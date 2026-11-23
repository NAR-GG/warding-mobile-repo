import { isLiveMatchStatus, type ScheduleMatch } from 'warding-api';

import { cloudinaryScaled } from '@/shared/lib';

import { MatchScore } from './MatchScore';

function Side({ team }: { team: ScheduleMatch['teamA'] }) {
  return (
    <span className="sc-card__team">
      {team.teamImageUrl ? (
        <img
          className="sc-card__logo"
          src={cloudinaryScaled(team.teamImageUrl, 36)}
          alt=""
          loading="lazy"
        />
      ) : (
        <span className="sc-card__logo" />
      )}
      <span className="sc-card__code">{team.teamCode || team.teamName || '-'}</span>
    </span>
  );
}

/**
 * 경기 카드. 경기 상세는 아직 네이티브라 링크가 없다 — 웹 화면에서 네이티브
 * 화면으로 가려면 브리지 메시지가 필요해서, 상세가 웹으로 오면 `Link` 로 바꾼다.
 */
export function MatchCard({ match }: { match: ScheduleMatch }) {
  const live = isLiveMatchStatus(match.matchStatus);
  const showScore = live || match.matchStatus.toLowerCase() === 'completed';
  return (
    <li>
      <div className="sc-card">
        <span className="sc-card__meta">
          <span className="sc-card__time">{match.scheduledTime || '--:--'}</span>
          <span className="sc-card__league">{match.leagueInfo}</span>
          {live ? <span className="sc-card__live">LIVE</span> : null}
        </span>
        <span className="sc-card__row">
          <Side team={match.teamA} />
          <MatchScore
            matchId={match.matchId}
            home={match.teamA.score}
            away={match.teamB.score}
            label={showScore ? undefined : 'vs'}
          />
          <Side team={match.teamB} />
        </span>
        {match.matchTitle ? <span className="sc-card__title">{match.matchTitle}</span> : null}
      </div>
    </li>
  );
}
