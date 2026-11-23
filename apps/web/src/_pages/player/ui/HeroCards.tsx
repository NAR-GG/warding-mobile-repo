import type {
  PlayerDetail,
  PlayerNextMatch,
  PlayerStats,
} from 'warding-api';

import {
  formatElapsed,
  liveSeconds,
} from '../lib/live';
import {
  agoLabel,
  bestOfLabel,
  daysUntil,
  ddayLabel,
  formatClock,
  formatCount,
  formatMonthDayWeekday,
  oneDecimal,
  resolveImageUrl,
  stakeParts,
  winLossLabel,
} from '../lib/format';
import { ChampionIcon, Kda, TeamLogo } from './parts';

/** 응원 줄이 쓰는 값과 핸들러. 상태는 `PlayerStage` 가 쥔다. */
export type CheerBar = {
  total: number;
  mine: number;
  onTap: () => void;
};

/**
 * 솔랭 중이면 큰 카드 + 응원 줄, 쉬면 프로필 줄 + 마지막 솔랭(Dart
 * `_RestingCard` 와 `SoloHeroCard`·`SoloCheerCard`). 경과 시간은 `now` 로 계산하므로
 * 부르는 쪽이 매초 `now` 를 갱신한다.
 */
export function HeroCard({
  detail,
  host,
  now,
  cheer,
}: {
  detail: PlayerDetail;
  host: string;
  now: Date;
  cheer?: CheerBar | undefined;
}) {
  const role = detail.role === '' ? null : detail.role.toUpperCase();
  const photo = resolveImageUrl(detail.playerImageUrl, host);
  const teamLogo = resolveImageUrl(detail.teamImageUrl, host);
  const live = detail.live;
  const last = detail.lastGame;

  return (
    <section className={`pl-card pl-hero${live ? ' pl-hero--live' : ''}`}>
      {photo !== null && photo !== '' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pl-hero__photo" src={photo} alt="" />
      ) : null}
      <div className="pl-hero__body">
        <div className="pl-hero__team">
          <TeamLogo code={detail.teamCode} url={teamLogo} size={20} />
          <span>{[detail.teamCode, role].filter((x) => x !== null && x !== '').join(' · ')}</span>
        </div>

        {live ? (
          <div className="pl-hero__live">
            <span className="pl-live-dot" aria-hidden="true" />
            <span className="pl-hero__live-title">{live.championName} 플레이 중</span>
            <p className="pl-hero__clock">
              <span className="pl-hero__time">
                {formatElapsed(liveSeconds(live.startedAt, 0, now))}
              </span>
              <span className="pl-hero__progress">진행 중</span>
            </p>
          </div>
        ) : last ? (
          <div className="pl-hero__last">
            <p className="pl-hero__last-title">마지막 솔랭 · {agoLabel(last.endedAt, now)}</p>
            <p className="pl-hero__line">
              <ChampionIcon
                name={last.championName}
                url={resolveImageUrl(last.championImageUrl, host)}
                size={20}
              />
              <span className={last.win ? 'pl-win pl-strong' : 'pl-dim pl-strong'}>
                {last.win ? '승리' : '패배'}
              </span>
              {` ${last.championName} · ${Math.floor(last.durationSeconds / 60)}분 · `}
              <Kda k={last.kills} d={last.deaths} a={last.assists} />
            </p>
          </div>
        ) : null}
      </div>
      {live && cheer ? (
        <div className="pl-cheer">
          <div className="pl-cheer__nums">
            <span className="pl-cheer__label">이 판 응원</span>
            <strong className="pl-cheer__total" data-testid="cheer-total">
              {formatCount(cheer.total)}
            </strong>
            <span className="pl-cheer__mine">+{formatCount(cheer.mine)}</span>
          </div>
          <button
            type="button"
            className="pl-cheer__btn"
            aria-label={`${detail.playerName} 응원하기`}
            onClick={cheer.onTap}
          >
            응원하기
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** 경기 알림 버튼 상태. 눌렀을 때의 흐름(로그인·시트)은 `PlayerStage` 가 맡는다. */
export type MatchAlarmButton = { on: boolean; onTap: () => void };

/** 다음 경기 카드. 하단 줄 오른쪽에 경기 알림 버튼이 붙는다(Dart `playerMatchAlarm`). */
export function NextMatchCard({
  match,
  host,
  now,
  alarm,
}: {
  match: PlayerNextMatch;
  host: string;
  now: Date;
  alarm?: MatchAlarmButton | undefined;
}) {
  const at = match.scheduledAt;
  const days = at === null ? null : daysUntil(at, now);
  const stake = match.stakeLabel === null ? null : stakeParts(match.stakeLabel);

  const team = (t: PlayerNextMatch['team']) => (
    <div className="pl-nm__team">
      <span className="pl-nm__badge">
        <TeamLogo code={t.teamCode} url={resolveImageUrl(t.teamImageUrl, host)} size={30} />
      </span>
      <strong className="pl-nm__code">{t.teamCode !== '' ? t.teamCode : t.teamName}</strong>
      <span className="pl-nm__record">{winLossLabel(t.wins, t.losses)}</span>
    </div>
  );

  return (
    <section className="pl-card pl-nm">
      <div className="pl-nm__head">
        <span className="pl-nm__stage">
          {match.stage === '' ? '다음 경기' : `다음 경기 · ${match.stage}`}
        </span>
        {days !== null ? <span className="pl-nm__dday">{ddayLabel(days)}</span> : null}
      </div>
      <div className="pl-nm__main">
        {team(match.team)}
        <div className="pl-nm__center">
          {at !== null ? (
            <>
              <span className="pl-nm__date">{formatMonthDayWeekday(at)}</span>
              <span className="pl-nm__time">{formatClock(at)}</span>
            </>
          ) : null}
          <span className="pl-nm__bo">{bestOfLabel(match.bestOf)}</span>
        </div>
        {team(match.opponent)}
      </div>
      {stake !== null || alarm ? (
        <div className="pl-nm__foot">
          <span className="pl-nm__stake">
            {stake !== null ? (
              <>
                {stake.head}
                <strong>{stake.bold}</strong>
              </>
            ) : null}
          </span>
          {alarm ? (
            <button
              type="button"
              className={`pl-nm__alarm${alarm.on ? ' pl-nm__alarm--on' : ''}`}
              aria-pressed={alarm.on}
              onClick={alarm.onTap}
            >
              <span aria-hidden="true">{alarm.on ? '🔔' : '🔕'}</span>
              {alarm.on ? '알림 켜짐' : '경기 알림'}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** 구독자·최근 7일 응원·월즈 팬 평점 세 칸(Dart `_StatsRow`). */
export function StatsRow({ stats }: { stats: PlayerStats }) {
  const rating = stats.worldsRating;
  return (
    <div className="pl-stats">
      <div className="pl-stat">
        <span className="pl-stat__label">구독자</span>
        <strong className="pl-stat__value">{formatCount(stats.subscriberCount)}</strong>
      </div>
      <div className="pl-stat">
        <span className="pl-stat__label">최근 7일 응원</span>
        <strong className="pl-stat__value">{formatCount(stats.cheers7d)}</strong>
      </div>
      <div className="pl-stat">
        <span className="pl-stat__label">월즈 팬 평점</span>
        <strong className="pl-stat__value">
          {rating === null ? (
            '-'
          ) : (
            <>
              <span className="pl-accent">{oneDecimal(rating.average)}</span>
              <span className="pl-stat__of"> / 5</span>
            </>
          )}
        </strong>
      </div>
    </div>
  );
}
