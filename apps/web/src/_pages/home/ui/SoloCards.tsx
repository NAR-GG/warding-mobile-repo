'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { LiveSoloPlayer } from 'warding-api';

import { championLoadingUrl } from '@/shared/lib';
import { FadeImg } from 'warding-ui';
import { FlameIcon, useCheerMotion } from '@/widgets/solo-cheer';

import { formatElapsed, liveElapsedSeconds } from '../lib/rules';

import { TeamBadge } from './parts';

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

/** 챔피언 배경 — 세로 로딩 아트(챔피언 단독)가 먼저, 이름으로 못 만들면 서버 이미지. 가로 스플래시는 자야·라칸처럼 다른 챔피언이 같이 나와 쓰지 않는다. */
function splashOf(p: LiveSoloPlayer): string | null {
  const byName = p.champion !== '' ? championLoadingUrl(p.champion) : null;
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

/**
 * 진행 중 큰 카드 — Flutter `SoloHeroCard`(`embedded`). 챔피언 스플래시 위에 어두운
 * 그라데이션, 오른쪽 아래 선수 사진, 왼쪽에 팀·이름·경과 시간.
 * 경과 시간은 부르는 쪽이 매초 갱신하는 `now` 로 계산한다.
 */
export function HeroCard({ player, now }: { player: LiveSoloPlayer; now: Date }) {
  const t = useTranslations('home');
  const splash = splashOf(player);
  const seconds = liveElapsedSeconds(player.startedAt, player.elapsedSeconds, now);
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
          {t('soloQueueBadge')}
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
