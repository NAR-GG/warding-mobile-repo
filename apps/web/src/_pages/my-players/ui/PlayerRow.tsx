'use client';

import { useTranslations } from 'next-intl';

import { formatMinutesAgo, type MyPlayerEntry } from '../lib/classify';
import { positionLabel } from '../lib/position';
import { resolveImageUrl } from '@/shared/lib';
import { LiveElapsed, PlayerAvatar, RegionChip } from './parts';
import { overseasRegion } from 'warding-api';

/** 오늘 상태 한 줄 — 솔랭 중은 점 + "챔피언 · 경과", 오늘 경기함은 "N분 전 · 승/패", 소식 없음은 흐린 문구. */
export function StatusLine({ entry, initialNow }: { entry: MyPlayerEntry; initialNow: Date }) {
  const t = useTranslations('myPlayers');
  if (entry.status === 'live' && entry.live !== undefined) {
    const live = entry.live;
    const region = overseasRegion(live.platform);
    return (
      <span className="mp-status mp-status--live">
        <span className="mp-status__dot" aria-hidden="true" />
        <span className="mp-status__text">
          {live.champion !== '' ? `${live.champion} · ` : ''}
          <LiveElapsed snapshot={live.elapsedSeconds} startedAt={live.startedAt} initialNow={initialNow} />
        </span>
        {region !== null ? <RegionChip region={region} /> : null}
      </span>
    );
  }
  if (entry.status === 'played' && entry.finished !== undefined) {
    const f = entry.finished;
    return (
      <span className={`mp-status${f.won ? ' mp-status--win' : ''}`}>
        {formatMinutesAgo(f.minutesAgo, t)} · {f.won ? t('won') : t('lost')}
      </span>
    );
  }
  return <span className="mp-status mp-status--quiet">{t('noGameToday')}</span>;
}

/**
 * 목록 한 줄 — 얼굴(+팀 배지) · 이름 · 팀·포지션 · 오늘 상태.
 *
 * 내 선수는 **보기 전용이라 눌러도 아무 일이 없다**(Dart `onTap: null` — 구독 관리는
 * 마이페이지).
 */
export function PlayerRow({
  entry,
  host,
  initialNow,
}: {
  entry: MyPlayerEntry;
  host: string;
  initialNow: Date;
}) {
  const t = useTranslations('myPlayers');
  const p = entry.player;
  const role = positionLabel(p.role, t);
  const sub = [p.teamCode, role].filter((x) => x !== '').join(' · ');

  return (
    <li className="mp-row">
      <div className="mp-row__main">
        <PlayerAvatar
          name={p.playerName}
          imageUrl={resolveImageUrl(p.playerImageUrl, host)}
          teamCode={p.teamCode}
          teamImageUrl={resolveImageUrl(p.teamImageUrl, host)}
        />
        <span className="mp-row__text">
          <span className="mp-row__line">
            <span className="mp-row__name">{p.playerName}</span>
            {sub !== '' ? <span className="mp-row__sub">{sub}</span> : null}
          </span>
          <StatusLine entry={entry} initialNow={initialNow} />
        </span>
      </div>
    </li>
  );
}
