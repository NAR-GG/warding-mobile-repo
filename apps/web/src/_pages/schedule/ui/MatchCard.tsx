'use client';

import { useLocale, useTranslations } from 'next-intl';
import { isLiveMatchStatus, type ScheduleMatch } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { cloudinaryScaled } from '@/shared/lib';
import { WebLink } from '@/shared/web-link';
import { useMatchAlarm } from '@/widgets/match-alarm';

import { useSpoiler } from './SpoilerScope';

/** 한 줄 행의 리그 약칭(한국어). 칸이 좁아 긴 리그 코드를 줄인다. 없으면 서버 값 그대로. */
const LEAGUE_KO: Record<string, string> = {
  WORLDS: '월즈',
  DEMACIA_CUP: '데마시아',
  ASIAN_GAMES: 'AG',
  FIRST_STAND: '퍼스트 스탠드',
};

const label = (t: ScheduleMatch['teamA']) => t.teamCode || t.teamName;

type Tone = 'win' | 'lose' | null;

function TeamLine({ team, score, tone }: { team: ScheduleMatch['teamA']; score: number | null; tone: Tone }) {
  return (
    <span className={`sc-row__team${tone === null ? '' : ` sc-row__team--${tone}`}`}>
      <span className="sc-row__logo">
        {team.teamImageUrl ? <img src={cloudinaryScaled(team.teamImageUrl, 36)} alt="" loading="lazy" /> : null}
      </span>
      <span className="sc-row__code">{label(team) || '-'}</span>
      {score === null ? null : <span className="sc-row__score">{score}</span>}
    </span>
  );
}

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
 * 경기 한 줄 행(목업 v3, 68px) — 시간·리그·단계 | 두 팀(로고·코드·스코어) | 알림 또는 › .
 * 행 전체가 경기 상세(`/match/:id`)로 가는 링크이고, 벨·"결과 보기" 는 링크 위에 얹혀 자기 탭만 받는다
 * (스트레치 링크 패턴, 버튼을 `<a>` 안에 넣지 않는다).
 *
 * 스포방지가 켜져 있으면 끝난·진행 중 경기의 **스코어와 승패 색을 DOM 에 두지 않고** "결과 보기" 를 둔다.
 * 누른 행만 드러난다. 내 팀(응원팀) 경기는 브랜드 3색 옅은 배경이다.
 */
export function MatchCard({
  match,
  mine,
  showBell,
  loggedIn,
  alarmOn,
  alarmLabel,
  onToast,
}: {
  match: ScheduleMatch;
  /** 내 팀(응원팀) 경기인가. */
  mine: boolean;
  showBell: boolean;
  loggedIn: boolean;
  /** 구독 중인가. null 이면 아직 모른다(미구독으로 그린다). */
  alarmOn: boolean | null;
  alarmLabel: string;
  onToast: (message: string) => void;
}) {
  const t = useTranslations('schedule');
  const locale = useLocale();
  const { enabled, revealed, reveal } = useSpoiler();
  const live = isLiveMatchStatus(match.matchStatus);
  const done = match.matchStatus.toLowerCase() === 'completed';
  const hidden = (done || live) && enabled && !revealed.has(match.matchId);
  const showScore = (done || live) && !hidden;

  const a = match.teamA.score;
  const b = match.teamB.score;
  // 끝난 경기는 진 쪽을 흐리게, 진행 중은 앞선 쪽만 빨강(네이티브 `_LiveScore`). 가렸으면 색도 숨긴다.
  const tone = (self: number, other: number): Tone =>
    !showScore || self === other ? null : self > other ? 'win' : done ? 'lose' : null;

  const league = locale === 'ko' ? (LEAGUE_KO[match.leagueInfo] ?? match.leagueInfo) : match.leagueInfo;
  const stage = match.matchTitle.split(' | ')[0]?.trim() ?? '';
  const sub = [league, stage].filter((x) => x !== '').join(' · ');

  return (
    <li className={`sc-row${mine ? ' sc-row--my' : ''}`}>
      <WebLink
        className="sc-row__hit"
        href={`/match/${match.matchId}`}
        aria-label={`${label(match.teamA)} vs ${label(match.teamB)}`}
      >
        {null}
      </WebLink>
      <span className="sc-row__time">
        {live ? (
          <span className="sc-livebadge">
            <i />
            LIVE
          </span>
        ) : (
          <b>{match.scheduledTime || '--:--'}</b>
        )}
        <small>{sub}</small>
      </span>
      <span className="sc-row__teams">
        <TeamLine team={match.teamA} score={showScore ? a : null} tone={tone(a, b)} />
        <TeamLine team={match.teamB} score={showScore ? b : null} tone={tone(b, a)} />
      </span>
      {hidden ? (
        <button type="button" className="sc-row__peek" onClick={() => reveal(match.matchId)}>
          {t('revealResult')}
        </button>
      ) : null}
      <span className="sc-row__end">
        {done || live ? (
          <img src="/icons/chevron-right.svg" alt="" />
        ) : showBell ? (
          <AlarmBell
            match={match}
            loggedIn={loggedIn}
            initialOn={alarmOn}
            alarmLabel={alarmLabel}
            onToast={onToast}
          />
        ) : null}
      </span>
    </li>
  );
}
