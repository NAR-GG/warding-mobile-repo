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
import { overseasRegion } from 'warding-api';

import { championSplashUrl } from '@/shared/lib';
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

  if (live) {
    // 솔랭 중 — Dart `SoloCheerCard(SoloHeroCard(embedded))`. 카드 틀·히어로 CSS 는 홈 솔랭 카드(`hm-sc__*`)와
    // 같은 규칙이라 클래스를 같이 쓴다(전역 CSS 라 import 경계를 넘지 않는다).
    const serverSplash = resolveImageUrl(live.championImageUrl, host);
    const splash =
      (live.championName !== '' ? championSplashUrl(live.championName) : null) ??
      (serverSplash !== null && serverSplash !== '' ? serverSplash : null);
    const region = overseasRegion(live.platform);
    const dot = (size: number) => (
      <span
        className="hm-sc__dot"
        style={{ width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` }}
        aria-hidden="true"
      />
    );
    return (
      <section className="hm-sc__card pl-live" style={cheer ? motion.glowStyle : undefined}>
        <div className="hm-sc__hero">
          {splash !== null ? (
            <FadeImg className="hm-sc__splash" src={splash} alt="" />
          ) : null}
          <div className="hm-sc__overlay" />
          {photo !== null && photo !== '' ? (
            <FadeImg className="hm-sc__photo" src={photo} alt="" />
          ) : null}
          {live.championName !== '' ? (
            <span className="hm-sc__playing">
              {dot(5)}
              {t('playingChampion', { champion: live.championName })}
            </span>
          ) : null}
          <div className="hm-sc__body">
            <span className="hm-sc__team">
              <TeamLogo code={detail.teamCode} url={teamLogo} size={20} />
              {[detail.teamCode, role].filter((x) => x !== null && x !== '').join(' · ')}
            </span>
            <span className="hm-sc__name">{detail.playerName}</span>
            <span className="hm-sc__clock">
              <strong>{formatElapsed(liveSeconds(live.startedAt, 0, now))}</strong>
              <span>{t('inProgress')}</span>
            </span>
            <span className="hm-sc__badge">
              {dot(6)}
              {[t('soloQueueBadge'), region].filter((x) => x !== null && x !== '').join(' · ')}
            </span>
          </div>
        </div>
        {cheer ? (
          <div className="hm-sc__cheer pl-live__cheer">
            <div className="hm-sc__cheer-nums">
              <span className="hm-sc__cheer-label">
                <FlameIcon className="hm-sc__flame" />
                {t('cheerLabel')}
              </span>
              <strong
                ref={motion.totalRef as React.RefObject<HTMLElement>}
                className="hm-sc__cheer-total"
                data-testid="cheer-total"
                style={{ transformOrigin: 'left center' }}
              >
                {formatCount(motion.shown)}
              </strong>
              <span className="hm-sc__cheer-mine">+{formatCount(cheer.mine)}</span>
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

  return (
    <section className="pl-card pl-hero">
      {photo !== null && photo !== '' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <FadeImg className="pl-hero__photo" src={photo} alt="" />
      ) : null}
      <div className="pl-hero__body">
        <div className="pl-hero__team">
          <TeamLogo code={detail.teamCode} url={teamLogo} size={20} />
          <span>{[detail.teamCode, role].filter((x) => x !== null && x !== '').join(' · ')}</span>
        </div>

        {last ? (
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

  const isWorlds = match.leagueName.toUpperCase() === 'WORLDS';

  return (
    <section className="pl-card pl-nm">
      <div className="pl-nm__head">
        {isWorlds ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pl-nm__league" src="/icons/leagues/worlds.png" alt="" />
        ) : null}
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
              <AlarmIcon on={alarm.on} />
              {alarm.on ? t('alarmOn') : t('matchAlarm')}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Material `notifications_none_rounded` / `notifications_active_outlined` 16 — 경기 알림 버튼 아이콘. */
function AlarmIcon({ on }: { on: boolean }) {
  return (
    <svg className="pl-nm__alarm-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d={
          on
            ? 'M7.58 4.08 6.15 2.65C3.75 4.48 2.17 7.3 2.03 10.5h2c.15-2.65 1.51-4.97 3.55-6.42zm12.39 6.42h2c-.15-3.2-1.73-6.02-4.12-7.85l-1.42 1.43c2.02 1.45 3.39 3.77 3.54 6.42zM18 11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2v-5zm-2 6H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6zm-4 5c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2z'
            : 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-1.29 1.29c-.63.63-.19 1.71.7 1.71h13.17c.89 0 1.34-1.08.71-1.71L18 16zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z'
        }
      />
    </svg>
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
