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
      <span className="sc-card__logobox">
        {team.teamImageUrl ? (
          <img src={cloudinaryScaled(team.teamImageUrl, 40)} alt="" loading="lazy" />
        ) : null}
      </span>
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
    homeLogoUrl: match.teamA.teamImageUrl,
    awayLogoUrl: match.teamB.teamImageUrl,
    onLogin: () => requestNavigate('login'),
    onToast,
    initialOn,
    aboveNav: true,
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
        <img src={alarm.on ? '/icons/bell-check.svg' : '/icons/bell-plus.svg'} alt="" />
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
          {live ? (
            <span className="sc-livebadge">
              <i />
              LIVE
            </span>
          ) : (
            <span className="sc-timebadge">{match.scheduledTime || '--:--'}</span>
          )}
          <span className="sc-card__label">{match.matchTitle}</span>
          <img className="sc-card__chev" src="/icons/chevron-right.svg" alt="" />
        </span>
        <span className="sc-card__row">
          <Side team={match.teamA} />
          <MatchScore
            matchId={match.matchId}
            home={match.teamA.score}
            away={match.teamB.score}
            live={live}
            scheduled={!showScore}
          />
          <Side team={match.teamB} />
        </span>
      </div>
    </li>
  );
}
