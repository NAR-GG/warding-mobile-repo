'use client';

import type { ReactNode } from 'react';

import { formatMinutesAgo, type MyPlayerEntry } from '../lib/classify';
import { positionFromRole, resolveImageUrl } from '@/shared/lib';
import { WebLink } from '@/shared/ui';
import { BellIcon, LiveElapsed, PlayerAvatar, RegionChip } from './parts';
import { overseasRegion } from 'warding-api';

/** 오늘 상태 한 줄 — 솔랭 중은 점 + "챔피언 · 경과", 오늘 경기함은 "N분 전 · 승/패", 소식 없음은 흐린 문구. */
export function StatusLine({ entry, initialNow }: { entry: MyPlayerEntry; initialNow: Date }) {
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
        {formatMinutesAgo(f.minutesAgo)} · {f.won ? '승' : '패'}
      </span>
    );
  }
  return <span className="mp-status mp-status--quiet">오늘 솔랭 없음</span>;
}

/**
 * 목록 한 줄 — 얼굴(+팀 배지) · 이름 · 팀·포지션 · 오늘 상태.
 *
 * 월즈면 줄 전체가 선수 페이지 링크(`WebLink` — 웹 안 이동이라 브리지를 안 쓴다)이고
 * 오른쪽에 구독 벨이 붙는다. 내 선수는 **보기 전용이라 눌러도 아무 일이 없다**(Dart
 * `onTap: null` — 구독 관리는 마이페이지). 벨은 링크 안에 둘 수 없어(버튼 안의 버튼)
 * 형제로 둔다.
 */
export function PlayerRow({
  entry,
  host,
  initialNow,
  worlds,
  onBell,
}: {
  entry: MyPlayerEntry;
  host: string;
  initialNow: Date;
  worlds: boolean;
  onBell: (playerId: number) => void;
}) {
  const p = entry.player;
  const role = positionFromRole(p.role);
  const sub = [p.teamCode, role].filter((x) => x !== '').join(' · ');

  const main: ReactNode = (
    <>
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
    </>
  );

  return (
    <li className="mp-row">
      {worlds ? (
        <WebLink href={`/player/${p.playerId}`} className="mp-row__main">
          {main}
        </WebLink>
      ) : (
        <div className="mp-row__main">{main}</div>
      )}
      {worlds ? (
        <button
          type="button"
          className={`mp-bell${p.subscribed ? ' mp-bell--on' : ''}`}
          aria-label={p.subscribed ? `${p.playerName} 구독 해제` : `${p.playerName} 구독`}
          onClick={() => onBell(p.playerId)}
        >
          <BellIcon checked={p.subscribed} />
        </button>
      ) : null}
    </li>
  );
}
