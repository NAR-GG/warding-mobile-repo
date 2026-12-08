'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { formatMinutesAgo, type MyPlayerEntry } from '../lib/classify';
import { positionLabel } from '../lib/position';
import { isSupported, pushWebDepth, requestNavigate } from '@/shared/bridge';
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
 * **누르면 하단 네비 "내 선수" 탭에서 그 선수의 페이지를 연다**(`tab-myPlayer?id=`). 네이티브가 탭을
 * 바꾸고 그 탭의 웹을 `/my-player?id=` 로 새로 받는다. 예전에는 보기 전용이었다(Dart `onTap: null`).
 *
 * 네이티브 탭 전환이 없는 곳(브라우저·브리지 준비 전)은 선수 상세(`/player/[id]`)로 간다.
 * 구앱은 `?id=` 를 몰라 탭만 바뀌고 기본 선수가 보인다(구독 관리는 마이페이지).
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
  const router = useRouter();
  const p = entry.player;
  const role = positionLabel(p.role, t);
  const sub = [p.teamCode, role].filter((x) => x !== '').join(' · ');

  const open = () => {
    if (isSupported('navigate')) {
      requestNavigate(`tab-myPlayer?id=${p.playerId}`);
      return;
    }
    pushWebDepth();
    router.push(`/player/${p.playerId}`);
  };

  return (
    <li className="mp-row">
      <button type="button" className="mp-row__main mp-row__btn" onClick={open}>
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
      </button>
    </li>
  );
}
