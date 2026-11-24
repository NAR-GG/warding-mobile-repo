import { useLocale, useTranslations } from 'next-intl';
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
import type { Locale } from '@/shared/i18n';

import { FlameIcon, useCheerMotion } from '@/widgets/solo-cheer';

import { ChampionIcon, Kda, TeamLogo } from './parts';
import { FadeImg } from '@/shared/ui';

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
  const t = useTranslations('player');
  const role = detail.role === '' ? null : detail.role.toUpperCase();
  const photo = resolveImageUrl(detail.playerImageUrl, host);
  const teamLogo = resolveImageUrl(detail.teamImageUrl, host);
  const live = detail.live;
  const last = detail.lastGame;
  // 응원 카드의 움직임(글로우·튕김·세어 올리기·+1·불꽃) — Dart `SoloCheerCard`.
  const motion = useCheerMotion({ total: cheer?.total ?? 0, onTap: cheer?.onTap ?? (() => undefined), disabled: !cheer });

  return (
    <section
      className={`pl-card pl-hero${live ? ' pl-hero--live' : ''}`}
      style={live && cheer ? motion.glowStyle : undefined}
    >
      {photo !== null && photo !== '' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <FadeImg className="pl-hero__photo" src={photo} alt="" />
      ) : null}
      <div className="pl-hero__body">
        <div className="pl-hero__team">
          <TeamLogo code={detail.teamCode} url={teamLogo} size={20} />
          <span>{[detail.teamCode, role].filter((x) => x !== null && x !== '').join(' · ')}</span>
        </div>

        {live ? (
          <div className="pl-hero__live">
            <span className="pl-live-dot" aria-hidden="true" />
            <span className="pl-hero__live-title">{t('playingChampion', { champion: live.championName })}</span>
            <p className="pl-hero__clock">
              <span className="pl-hero__time">
                {formatElapsed(liveSeconds(live.startedAt, 0, now))}
              </span>
              <span className="pl-hero__progress">{t('inProgress')}</span>
            </p>
          </div>
        ) : last ? (
          <div className="pl-hero__last">
            <p className="pl-hero__last-title">{t('lastSolo', { ago: agoLabel(last.endedAt, now, t) })}</p>
            <p className="pl-hero__line">
              <ChampionIcon
                name={last.championName}
                url={resolveImageUrl(last.championImageUrl, host)}
                size={20}
              />
              <span className={last.win ? 'pl-win pl-strong' : 'pl-dim pl-strong'}>
                {last.win ? t('win') : t('loss')}
              </span>
              {' '}
              {t('gameLine', { champion: last.championName, minutes: Math.floor(last.durationSeconds / 60) })}
              {` · ${last.kills}/${last.deaths}/${last.assists}`}
            </p>
          </div>
        ) : null}
      </div>
      {live && cheer ? (
        <div className="pl-cheer">
          <div className="pl-cheer__nums">
            <span className="pl-cheer__label">
              <FlameIcon className="pl-cheer__flame" />
              {t('cheerLabel')}
            </span>
            <strong
              ref={motion.totalRef as React.RefObject<HTMLElement>}
              className="pl-cheer__total"
              data-testid="cheer-total"
              style={{ transformOrigin: 'left center' }}
            >
              {formatCount(motion.shown)}
            </strong>
            <span className="pl-cheer__mine">+{formatCount(cheer.mine)}</span>
          </div>
          <span className="cheer-btnbox">
            <button
              type="button"
              aria-label={t('cheerAria', { name: detail.playerName })}
              {...motion.buttonProps}
            >
              <FlameIcon className="cheer-btn__flame" />
              {t('cheerButton')}
            </button>
            {motion.fx}
          </span>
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
  const t = useTranslations('player');
  const locale = useLocale() as Locale;
  const at = match.scheduledAt;
  const days = at === null ? null : daysUntil(at, now);
  const stake = match.stakeLabel === null ? null : stakeParts(match.stakeLabel);

  const team = (side: PlayerNextMatch['team']) => (
    <div className="pl-nm__team">
      <span className="pl-nm__badge">
        <TeamLogo code={side.teamCode} url={resolveImageUrl(side.teamImageUrl, host)} size={30} />
      </span>
      <strong className="pl-nm__code">{side.teamCode !== '' ? side.teamCode : side.teamName}</strong>
      <span className="pl-nm__record">{winLossLabel(side.wins, side.losses, t)}</span>
    </div>
  );

  return (
    <section className="pl-card pl-nm">
      <div className="pl-nm__head">
        <span className="pl-nm__stage">
          {match.stage === '' ? t('nextMatch') : t('nextMatchStage', { stage: match.stage })}
        </span>
        {days !== null ? <span className="pl-nm__dday">{ddayLabel(days)}</span> : null}
      </div>
      <div className="pl-nm__main">
        {team(match.team)}
        <div className="pl-nm__center">
          {at !== null ? (
            <>
              <span className="pl-nm__date">{formatMonthDayWeekday(at, locale)}</span>
              <span className="pl-nm__time">{formatClock(at)}</span>
            </>
          ) : null}
          <span className="pl-nm__bo">{bestOfLabel(match.bestOf, t)}</span>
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
              {alarm.on ? t('alarmOn') : t('matchAlarm')}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** 구독자·최근 7일 응원·월즈 팬 평점 세 칸(Dart `_StatsRow`). */
export function StatsRow({ stats }: { stats: PlayerStats }) {
  const t = useTranslations('player');
  const rating = stats.worldsRating;
  return (
    <div className="pl-stats">
      <div className="pl-stat">
        <span className="pl-stat__label">{t('statSubscribers')}</span>
        <strong className="pl-stat__value">{formatCount(stats.subscriberCount)}</strong>
      </div>
      <div className="pl-stat">
        <span className="pl-stat__label">{t('statCheers7d')}</span>
        <strong className="pl-stat__value">{formatCount(stats.cheers7d)}</strong>
      </div>
      <div className="pl-stat">
        <span className="pl-stat__label">{t('statWorldsRating')}</span>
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
