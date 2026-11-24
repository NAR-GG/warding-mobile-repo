'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { overseasRegion, type FinishedSoloPlayer, type LiveSoloPlayer } from 'warding-api';

import { championSplashUrl } from '@/shared/lib';
import { WebLink, FadeImg } from '@/shared/ui';
import { FlameIcon, useCheerMotion } from '@/widgets/solo-cheer';

import { formatElapsed, liveElapsedSeconds, minutesAgo } from '../lib/rules';

import { Chevron, TeamBadge } from './parts';
import { useAgo } from './useAgo';

export const playerHref = (id: number | null): string | null => (id === null ? null : `/player/${id}`);

/** 얼굴 사진. 없으면 이름 첫 글자로 자리를 메운다(Dart `SoloFace`). */
export function Face({ url, name }: { url: string | null; name: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <FadeImg className="hm-face" src={url} alt={name} loading="lazy" />
  ) : (
    <span className="hm-face hm-face--text" aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}

/** 챔피언 스플래시 — 가로형 Data Dragon 이 먼저, 이름으로 못 만들면 서버 이미지(Dart `SoloHeroCard`). */
function splashOf(p: LiveSoloPlayer): string | null {
  const byName = p.champion !== '' ? championSplashUrl(p.champion) : null;
  if (byName !== null) return byName;
  return p.championImageUrl !== null && p.championImageUrl !== '' ? p.championImageUrl : null;
}

function LiveDot({ size }: { size: number }) {
  return (
    <span
      className="hm-sc__dot"
      style={{ width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` }}
      aria-hidden="true"
    />
  );
}

/** 지역 칩(해외 서버). KR 이면 안 그린다. */
function RegionChip({ platform }: { platform: string | null }) {
  const region = overseasRegion(platform);
  return region === null ? null : <span className="hm-sc__region">{region}</span>;
}

/**
 * 진행 중 큰 카드 — Flutter `SoloHeroCard`(`embedded`). 챔피언 스플래시 위에 어두운
 * 그라데이션, 오른쪽 아래 선수 사진, 왼쪽에 팀·이름·경과 시간.
 * 경과 시간은 부르는 쪽이 매초 갱신하는 `now` 로 계산한다.
 */
export function HeroCard({
  player,
  now,
  showRegion = false,
}: {
  player: LiveSoloPlayer;
  now: Date;
  showRegion?: boolean;
}) {
  const t = useTranslations('home');
  const splash = splashOf(player);
  const seconds = liveElapsedSeconds(player.startedAt, player.elapsedSeconds, now);
  const region = showRegion ? overseasRegion(player.platform) : null;
  return (
    <div className="hm-sc__hero">
      {splash !== null ? (
        // eslint-disable-next-line @next/next/no-img-element
        <FadeImg className="hm-sc__splash" src={splash} alt="" loading="lazy" />
      ) : null}
      <div className="hm-sc__overlay" />
      {player.playerImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <FadeImg className="hm-sc__photo" src={player.playerImageUrl} alt="" loading="lazy" />
      ) : null}
      {player.champion !== '' ? (
        <span className="hm-sc__playing">
          <LiveDot size={5} />
          {t('soloPlaying', { champion: player.champion })}
        </span>
      ) : null}
      <div className="hm-sc__body">
        <span className="hm-sc__team">
          <TeamBadge code={player.teamCode} fallbackImageUrl={player.teamImageUrl} size={20} />
          {player.teamCode}
        </span>
        <span className="hm-sc__name">{player.name}</span>
        <span className="hm-sc__clock">
          <strong>{formatElapsed(seconds)}</strong>
          <span>{t('soloInProgress')}</span>
        </span>
        <span className="hm-sc__badge">
          <LiveDot size={6} />
          {[t('soloQueueBadge'), region].filter((x) => x !== null && x !== '').join(' · ')}
        </span>
      </div>
    </div>
  );
}

/**
 * 큰 카드 + 응원 줄 — Flutter `SoloCheerCard`. 숫자는 부르는 쪽(`useCheers`)이 쥐고,
 * 움직임(글로우·튕김·세어 올리기·+1·불꽃)은 `useCheerMotion` 이 그린다.
 */
export function CheerCard({
  children,
  name,
  total,
  mine,
  onTap,
  disabled,
}: {
  /** 큰 카드(링크로 감싼 것 포함). */
  children: ReactNode;
  name: string;
  total: number;
  mine: number;
  onTap: () => void;
  disabled: boolean;
}) {
  const t = useTranslations('home');
  const locale = useLocale();
  const { shown, totalRef, glowStyle, buttonProps, fx } = useCheerMotion({ total, onTap, disabled });
  return (
    <div className="hm-sc__card" style={glowStyle}>
      {children}
      <div className="hm-sc__cheer">
        <div className="hm-sc__cheer-nums">
          <span className="hm-sc__cheer-label">
            <FlameIcon className="hm-sc__flame" />
            {t('cheerLabel')}
          </span>
          <strong
            ref={totalRef as React.RefObject<HTMLElement>}
            className="hm-sc__cheer-total"
            style={{ transformOrigin: 'left center' }}
          >
            {shown.toLocaleString(locale)}
          </strong>
          <span className="hm-sc__cheer-mine">+{mine.toLocaleString(locale)}</span>
        </div>
        <span className="cheer-btnbox">
          <button type="button" aria-label={t('cheerButtonFor', { name })} {...buttonProps}>
            <FlameIcon className="cheer-btn__flame" />
            {t('cheerButton')}
          </button>
          {fx}
        </span>
      </div>
    </div>
  );
}

/** 월즈 큰 카드 아래 구독 안내 줄 — Flutter `HomeWorldsSubscribeBar`. 구독은 선수 페이지의 시트가 한다. */
export function SubscribeBar({ player }: { player: LiveSoloPlayer }) {
  const t = useTranslations('home');
  const href = playerHref(player.playerId);
  return (
    <div className="hm-sc__sub">
      <span className="hm-sc__sub-text">
        <strong>{t('subscribePrompt', { name: player.name })}</strong>
        <span>{t('subscribePromptSub')}</span>
      </span>
      {href !== null ? (
        <WebLink className="hm-sc__sub-btn" href={href}>
          {t('subscribe')}
        </WebLink>
      ) : null}
    </div>
  );
}

/** 월즈 작은 카드 — Flutter `HomeWorldsMiniCards` 의 한 장(폭 148). */
export function MiniCard({ player, now }: { player: LiveSoloPlayer; now: Date }) {
  const t = useTranslations('home');
  const splash = splashOf(player);
  const href = playerHref(player.playerId);
  const seconds = liveElapsedSeconds(player.startedAt, player.elapsedSeconds, now);
  const body = (
    <>
      <span className="hm-sc__mini-top">
        {splash !== null ? (
          // eslint-disable-next-line @next/next/no-img-element
          <FadeImg className="hm-sc__splash" src={splash} alt="" loading="lazy" />
        ) : null}
        <span className="hm-sc__overlay" />
        {player.playerImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <FadeImg className="hm-sc__mini-photo" src={player.playerImageUrl} alt="" loading="lazy" />
        ) : null}
        <span className="hm-sc__mini-tags">
          <TeamBadge code={player.teamCode} fallbackImageUrl={player.teamImageUrl} size={18} />
          <RegionChip platform={player.platform} />
        </span>
      </span>
      <span className="hm-sc__mini-info">
        <span className="hm-sc__mini-text">
          <strong>{player.name}</strong>
          <span>
            <LiveDot size={5} />
            {[player.champion, formatElapsed(seconds)].filter((x) => x !== '').join(' · ')}
          </span>
        </span>
      </span>
    </>
  );
  return (
    <li className="hm-sc__mini">
      {href !== null ? (
        <WebLink className="hm-sc__mini-link" href={href}>
          {body}
        </WebLink>
      ) : (
        <div className="hm-sc__mini-link">{body}</div>
      )}
      {href !== null ? (
        <WebLink className="hm-sc__mini-bell" href={href} aria-label={t('subscribeFor', { name: player.name })}>
          <i className="hm-ico hm-ico--bellplus" aria-hidden="true" />
        </WebLink>
      ) : null}
    </li>
  );
}

/** 월즈 진입 줄(구독 선수가 솔랭 중일 때) — Flutter `HomeWorldsEntryRow`. 얼굴 3명까지 겹쳐 그린다. */
export function WorldsEntryRow({ live, teamCount }: { live: LiveSoloPlayer[]; teamCount: number }) {
  const t = useTranslations('home');
  const faces = live.slice(0, 3);
  const extra = live.length - faces.length;
  return (
    <WebLink className="hm-sc__entry" href="/my-players/worlds">
      <span className="hm-sc__entry-faces">
        {faces.map((p) => (
          <span className="hm-sc__entry-face" key={p.name}>
            <Face url={p.playerImageUrl} name={p.name} />
            <span className="hm-sc__entry-dot" />
          </span>
        ))}
        {extra > 0 ? (
          <span className="hm-sc__entry-face">
            <Face url={null} name={`+${extra}`} />
          </span>
        ) : null}
      </span>
      <span className="hm-sc__entry-text">
        <span className="hm-sc__entry-title">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/leagues/worlds.png" alt="" />
          {t('worldsTitle')}
        </span>
        <span className="hm-sc__entry-sub">
          {t('worldsEntrySub', { teams: teamCount, count: live.length })}
        </span>
      </span>
      <Chevron />
    </WebLink>
  );
}

/** 월즈 선수가 아무도 솔랭 중이 아닐 때의 한 줄 — Flutter `HomeWorldsLine`. */
export function WorldsLine({ last }: { last: FinishedSoloPlayer | null }) {
  const t = useTranslations('home');
  const ago = useAgo();
  return (
    <WebLink className="hm-sc__line" href="/my-players/worlds">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/leagues/worlds.png" alt="" />
      <span className="hm-sc__line-text">
        <strong>{t('worldsTitle')}</strong>
        {last !== null ? ` ${t('worldsLast', { name: last.name, ago: ago(minutesAgo(last.minutesAgo)) })}` : ''}
      </span>
      <Chevron />
    </WebLink>
  );
}

/** "월즈 솔랭 중인 선수 N" 라벨 줄 — Flutter `HomeWorldsLabel`. `seeAll` 이면 오른쪽에 전체 링크. */
export function WorldsLabel({ count, seeAll }: { count: number; seeAll: boolean }) {
  const t = useTranslations('home');
  return (
    <div className="hm-sc__label">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/leagues/worlds.png" alt="" />
      <span className="hm-sc__label-text">
        {t('worldsLiveLabel')}
        <span>{t('groupCount', { count })}</span>
      </span>
      {seeAll ? (
        <WebLink className="hm-sc__label-all" href="/my-players/worlds">
          {t('worldsAll')}
          <Chevron />
        </WebLink>
      ) : null}
    </div>
  );
}
