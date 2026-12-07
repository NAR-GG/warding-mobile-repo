'use client';

import { useTranslations } from 'next-intl';
import type { LiveSoloPlayer } from 'warding-api';

import { CheerCard, HeroCard } from './SoloCards';
import { LoginLock } from './LoginLock';

const PREVIEW_CHAMPION = '아칼리';

const PREVIEW_PLAYER: LiveSoloPlayer = {
  name: 'Faker',
  teamCode: 'T1',
  champion: PREVIEW_CHAMPION,
  elapsedSeconds: 754,
  playerImageUrl: '/images/guest-solo-player.webp',
  championImageUrl: null,
  startedAt: null,
  playerId: null,
  cheerTotal: 12345,
  cheerMine: 0,
  platform: null,
  teamImageUrl: null,
};

const PREVIEW_NOW = new Date(0);

const noop = () => undefined;

export function GuestSoloPreview() {
  const t = useTranslations('home');
  return (
    <LoginLock message={t('loginPrompt')}>
      <ul className="hm-sc__swipe">
        <li className="hm-sc__item">
          <CheerCard
            name={PREVIEW_PLAYER.name}
            total={PREVIEW_PLAYER.cheerTotal}
            mine={PREVIEW_PLAYER.cheerMine}
            onTap={noop}
            disabled
          >
            <HeroCard player={PREVIEW_PLAYER} now={PREVIEW_NOW} />
          </CheerCard>
        </li>
      </ul>
    </LoginLock>
  );
}
