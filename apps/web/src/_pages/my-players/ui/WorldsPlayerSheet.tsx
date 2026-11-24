'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { WorldsTodayRecord } from 'warding-api';
import { overseasRegion } from 'warding-api';

import { championSplashUrl, resolveImageUrl } from '@/shared/lib';
import { Sheet, Switch, FadeImg } from '@/shared/ui';

import type { MyPlayerEntry } from '../lib/classify';
import { positionLabel } from '../lib/position';
import { StatusLine } from './PlayerRow';
import { LiveElapsed, PlayerAvatar, RegionChip } from './parts';

/**
 * 선수 구독 시트 — Dart `WorldsPlayerSheet`. 지금 상태와 솔랭 알림 토글, 구독/해제.
 *
 * 구독 전이면 토글은 "구독하면 이렇게 받는다" 는 미리 고르기라 시트 안에서만 바뀌고
 * 구독할 때 함께 보낸다(월즈는 **시작·종료 둘 다 켜짐**으로 시작한다 — 서버 기본값은
 * 종료 꺼짐). 구독 중이면 토글이 바로 서버로 간다(낙관적 갱신은 부르는 쪽).
 *
 * 열려 있는 동안만 마운트한다 — 닫았다 다시 열면 미리 고른 토글이 초기화된다.
 */
export function WorldsPlayerSheet({
  entry,
  record,
  host,
  initialNow,
  onClose,
  onToggleSubscribe,
  onAlarms,
}: {
  entry: MyPlayerEntry;
  record: WorldsTodayRecord | null;
  host: string;
  initialNow: Date;
  onClose: () => void;
  onToggleSubscribe: (next: boolean, start: boolean, end: boolean) => void;
  onAlarms: (start: boolean, end: boolean) => void;
}) {
  const t = useTranslations('myPlayers');
  const [draftStart, setDraftStart] = useState(true);
  const [draftEnd, setDraftEnd] = useState(true);

  const p = entry.player;
  const live = entry.live;
  const subscribed = p.subscribed;
  const start = subscribed ? p.startEnabled : draftStart;
  const end = subscribed ? p.endEnabled : draftEnd;
  const sub = [p.teamCode, positionLabel(p.role, t)].filter((x) => x !== '').join(' · ');

  function setAlarm(next: { start?: boolean; end?: boolean }) {
    const s = next.start ?? start;
    const e = next.end ?? end;
    if (subscribed) onAlarms(s, e);
    else {
      setDraftStart(s);
      setDraftEnd(e);
    }
  }

  // 홈 라이브 카드와 같은 순서 — 가로형 스플래시, 없으면 서버 이미지.
  const splash =
    live === undefined
      ? null
      : (championSplashUrl(live.champion) ??
        (() => {
          const u = resolveImageUrl(live.championImageUrl, host);
          return u !== null && u !== '' ? u : null;
        })());
  const region = live === undefined ? null : overseasRegion(live.platform);

  return (
    <Sheet open onClose={onClose} label={t('subscribeAria', { name: p.playerName })}>
      <div className="mp-sheet__head">
        <PlayerAvatar
          name={p.playerName}
          imageUrl={resolveImageUrl(p.playerImageUrl, host)}
          teamCode={p.teamCode}
          teamImageUrl={resolveImageUrl(p.teamImageUrl, host)}
          diameter={56}
        />
        <div className="mp-sheet__who">
          <strong className="mp-sheet__name">{p.playerName}</strong>
          {sub !== '' ? <span className="mp-sheet__sub">{sub}</span> : null}
          {/* 진행 중이면 아래 배너가 같은 내용을 크게 보여준다. */}
          {live === undefined ? <StatusLine entry={entry} initialNow={initialNow} /> : null}
        </div>
      </div>

      {live !== undefined ? (
        <div className="mp-banner">
          {splash !== null ? (
            // eslint-disable-next-line @next/next/no-img-element
            <FadeImg className="mp-banner__img" src={splash} alt="" />
          ) : null}
          <div className="mp-banner__shade" aria-hidden="true" />
          <div className="mp-banner__body">
            <span className="mp-banner__pill">
              <span className="mp-banner__dot" aria-hidden="true" />
              {t('sheetLive')}
            </span>
            <div className="mp-banner__row">
              <span className="mp-banner__clock">
                <LiveElapsed
                  snapshot={live.elapsedSeconds}
                  startedAt={live.startedAt}
                  initialNow={initialNow}
                />
              </span>
              {live.champion !== '' ? <span className="mp-banner__champ">{live.champion}</span> : null}
              {region !== null ? <RegionChip region={region} /> : null}
            </div>
          </div>
        </div>
      ) : null}

      {record !== null ? (
        <div className="mp-stats">
          <div className="mp-stat">
            <span className="mp-stat__label">{t('todayGames')}</span>
            <span className="mp-stat__value">{t('gamesCount', { count: record.games })}</span>
          </div>
          <div className="mp-stat">
            <span className="mp-stat__label">{t('todayRecord')}</span>
            <span className="mp-stat__value">
              <span className="mp-stat__win">{record.wins}</span>
              <span className="mp-stat__unit">{t('unitWin')}</span> {record.losses}
              <span className="mp-stat__unit">{t('unitLoss')}</span>
            </span>
          </div>
        </div>
      ) : null}

      <div className="mp-toggles">
        <div className="mp-toggles__row">
          <span>{t('soloStartAlarm')}</span>
          <Switch checked={start} onChange={(v) => setAlarm({ start: v })} label={t('soloStartAlarm')} />
        </div>
        <div className="mp-toggles__row">
          <span>{t('soloEndAlarm')}</span>
          <Switch checked={end} onChange={(v) => setAlarm({ end: v })} label={t('soloEndAlarm')} />
        </div>
      </div>

      <button
        type="button"
        className={`mp-cta${subscribed ? '' : ' mp-cta--filled'}`}
        onClick={() => {
          onClose();
          onToggleSubscribe(!subscribed, start, end);
        }}
      >
        {subscribed ? t('unsubscribe') : t('subscribe')}
      </button>
      <p className="mp-sheet__hint">{t('sheetHint')}</p>
    </Sheet>
  );
}
