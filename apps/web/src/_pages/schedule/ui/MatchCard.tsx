'use client';

import { isLiveMatchStatus, type ScheduleMatch } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { cloudinaryScaled } from '@/shared/lib';
import { WebLink } from '@/shared/ui';
import { useMatchAlarm } from '@/widgets/match-alarm';

import { MatchScore } from './MatchScore';

function Side({ team }: { team: ScheduleMatch['teamA'] }) {
  return (
    <span className="sc-card__team">
      {team.teamImageUrl ? (
        <img className="sc-card__logo" src={cloudinaryScaled(team.teamImageUrl, 36)} alt="" loading="lazy" />
      ) : (
        <span className="sc-card__logo" />
      )}
      <span className="sc-card__code">{team.teamCode || team.teamName || '-'}</span>
    </span>
  );
}

const label = (t: ScheduleMatch['teamA']) => t.teamCode || t.teamName;

/** 알림 벨. 경기 알림이 열린 리그에서만 그린다(Dart `_isAlarmEligibleLeague`). */
function AlarmBell({
  match,
  loggedIn,
  initialOn,
  alarmLabel,
  onToast,
}: {
  match: ScheduleMatch;
  loggedIn: boolean;
  initialOn: boolean | null;
  alarmLabel: string;
  onToast: (message: string) => void;
}) {
  const alarm = useMatchAlarm({
    matchId: match.matchId,
    loggedIn,
    homeName: label(match.teamA),
    awayName: label(match.teamB),
    onLogin: () => requestNavigate('login'),
    onToast,
    initialOn,
  });
  return (
    <>
      <button
        type="button"
        className={`sc-bell${alarm.on ? ' sc-bell--on' : ''}`}
        aria-label={alarmLabel}
        aria-pressed={alarm.on}
        onClick={alarm.onTap}
      >
        <svg viewBox="0 0 24 24" fill={alarm.on ? 'currentColor' : 'none'} aria-hidden="true">
          <path
            d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {alarm.sheet}
    </>
  );
}

/**
 * 경기 카드. 카드 전체가 경기 상세(`/match/:id`, 웹 안 이동)로 가는 링크다 — 벨·점수 가림막은
 * 링크 위에 얹혀 자기 탭만 받는다(스트레치 링크 패턴, 버튼을 `<a>` 안에 넣지 않는다).
 */
export function MatchCard({
  match,
  showBell,
  loggedIn,
  alarmOn,
  alarmLabel,
  onToast,
}: {
  match: ScheduleMatch;
  showBell: boolean;
  loggedIn: boolean;
  /** 구독 중인가. null 이면 아직 모른다(미구독으로 그린다). */
  alarmOn: boolean | null;
  alarmLabel: string;
  onToast: (message: string) => void;
}) {
  const live = isLiveMatchStatus(match.matchStatus);
  const showScore = live || match.matchStatus.toLowerCase() === 'completed';
  return (
    <li>
      <div className={`sc-card${live ? ' sc-card--live' : ''}`}>
        <WebLink
          className="sc-card__hit"
          href={`/match/${match.matchId}`}
          aria-label={`${label(match.teamA)} vs ${label(match.teamB)}`}
        >
          {null}
        </WebLink>
        <span className="sc-card__meta">
          {showBell ? (
            <AlarmBell
              match={match}
              loggedIn={loggedIn}
              initialOn={alarmOn}
              alarmLabel={alarmLabel}
              onToast={onToast}
            />
          ) : null}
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
