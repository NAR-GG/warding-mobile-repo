'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { overseasRegion } from 'warding-api';
import type { PlayerDetail } from 'warding-api';
import { CommonButton, FadeImg, Sheet, Switch } from 'warding-ui';

import { championBackground, isSameDayAt, useUtcOffset } from '@/shared/lib';

import { positionFromRole, resolveImageUrl } from '../lib/format';
import { formatElapsed, liveSeconds } from '../lib/live';

/**
 * 선수 구독 시트 — Dart `WorldsPlayerSheet`(`my_players`) 를 옮긴 것(이름만 월즈, 일반 선수 구독 시트다).
 *
 * 시작/종료 알림 토글 두 개와 구독 버튼이다. **구독 전에는 토글이 로컬 값**
 * (기본 켜짐·켜짐)이고 구독하는 순간 같이 보낸다. **구독 중에는 토글이 바로
 * 서버로 간다**(낙관적 갱신은 부르는 쪽이 한다).
 *
 * 위쪽은 Dart 와 같다 — 얼굴(+팀 배지)·이름·팀·포지션, 솔랭 중이 아니면 오늘 상태 한 줄,
 * 솔랭 중이면 그 대신 "솔로 랭크 진행 중" 배너. 선수 페이지에서 여는 시트는 Dart 도
 * `todayRecord` 가 null 이라 "오늘 솔랭·오늘 전적" 두 칸은 없다.
 */
export function SubscribeSheet({
  open,
  detail,
  host,
  now,
  onClose,
  onToggleSubscribe,
  onAlarms,
}: {
  open: boolean;
  detail: PlayerDetail;
  host: string;
  now: Date;
  onClose: () => void;
  onToggleSubscribe: (next: boolean, start: boolean, end: boolean) => void;
  onAlarms: (start: boolean, end: boolean) => void;
}) {
  const t = useTranslations('player');
  const tm = useTranslations('myPlayers');
  const utcOffset = useUtcOffset();
  const [draftStart, setDraftStart] = useState(true);
  const [draftEnd, setDraftEnd] = useState(true);

  // Dart 는 시트를 열 때마다 새로 만들어 미리 고른 토글이 초기화된다.
  useEffect(() => {
    if (open) {
      setDraftStart(true);
      setDraftEnd(true);
    }
  }, [open]);

  const subscribed = detail.subscribed;
  const start = subscribed ? detail.startEnabled : draftStart;
  const end = subscribed ? detail.endEnabled : draftEnd;
  const role = positionFromRole(detail.role, t);
  const sub = [detail.teamCode, role].filter((x) => x !== '').join(' · ');
  const live = detail.live;

  function setAlarm(next: { start?: boolean; end?: boolean }) {
    const s = next.start ?? start;
    const e = next.end ?? end;
    if (subscribed) onAlarms(s, e);
    else {
      setDraftStart(s);
      setDraftEnd(e);
    }
  }

  // 오늘 끝난 판이 있으면 "N분 전 · 승리", 아니면 "오늘 솔랭 없음"(Dart `MyPlayerStatusLine`).
  const last = detail.lastGame;
  const lastEnded = last?.endedAt ?? null;
  const playedToday = lastEnded !== null && isSameDayAt(lastEnded, now, utcOffset);
  const minutesAgo = lastEnded === null ? 0 : Math.max(0, Math.floor((now.getTime() - lastEnded.getTime()) / 60_000));

  const photo = resolveImageUrl(detail.playerImageUrl, host);
  const teamLogo = resolveImageUrl(detail.teamImageUrl, host);
  const region = live === null ? null : overseasRegion(live.platform);
  const serverSplash = live === null ? null : resolveImageUrl(live.championImageUrl, host);
  const splash =
    live === null
      ? null
      : (championBackground(live.championName) ??
        (serverSplash !== null && serverSplash !== '' ? { url: serverSplash, portrait: false } : null));

  return (
    <Sheet open={open} onClose={onClose} frame label={t('subscribeAria', { name: detail.playerName })}>
      <div className="pl-sub">
        <div className="pl-sub__head">
          <Avatar name={detail.playerName} url={photo} teamCode={detail.teamCode} teamLogo={teamLogo} />
          <div className="pl-sub__who">
            <strong className="pl-sub__name">{detail.playerName}</strong>
            {sub !== '' ? <span className="pl-sub__sub">{sub}</span> : null}
            {/* 진행 중이면 아래 배너가 같은 내용을 크게 보여준다. */}
            {live === null ? (
              playedToday && last !== null ? (
                <span className={`mp-status${last.win ? ' mp-status--win' : ''}`}>
                  {minutesAgo < 60
                    ? tm('minutesAgo', { minutes: minutesAgo })
                    : tm('hoursAgo', { hours: Math.floor(minutesAgo / 60) })}
                  {' · '}
                  {last.win ? tm('won') : tm('lost')}
                </span>
              ) : (
                <span className="mp-status mp-status--quiet">{tm('noGameToday')}</span>
              )
            ) : null}
          </div>
        </div>

        {live !== null ? (
          <div className="mp-banner">
            {splash !== null ? (
              <FadeImg
                className={`mp-banner__img${splash.portrait ? ' mp-banner__img--portrait' : ''}`}
                src={splash.url}
                alt=""
              />
            ) : null}
            <div className="mp-banner__shade" aria-hidden="true" />
            <div className="mp-banner__body">
              <span className="mp-banner__pill">
                <span className="mp-banner__dot" aria-hidden="true" />
                {tm('sheetLive')}
              </span>
              <div className="mp-banner__row">
                <span className="mp-banner__clock">{formatElapsed(liveSeconds(live.startedAt, 0, now))}</span>
                {live.championName !== '' ? <span className="mp-banner__champ">{live.championName}</span> : null}
                {region !== null ? <span className="mp-region">{region}</span> : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className="pl-sub__toggles">
          <div className="pl-sub__row">
            <span>{t('soloStartAlarm')}</span>
            <Switch checked={start} onChange={(v) => setAlarm({ start: v })} label={t('soloStartAlarm')} />
          </div>
          <div className="pl-sub__row">
            <span>{t('soloEndAlarm')}</span>
            <Switch checked={end} onChange={(v) => setAlarm({ end: v })} label={t('soloEndAlarm')} />
          </div>
        </div>

        {/* 다른 바텀시트(경기 알림·일정 필터)와 같은 공용 버튼 — 구독하기는 그라데이션(primary), 해제는 회색 솔리드(light). */}
        <div className="pl-sub__cta">
          <CommonButton
            variant={subscribed ? 'light' : 'primary'}
            onClick={() => {
              onClose();
              onToggleSubscribe(!subscribed, start, end);
            }}
          >
            {subscribed ? t('unsubscribe') : t('subscribe')}
          </CommonButton>
        </div>
        <p className="pl-sub__hint">{t('sheetHint')}</p>
      </div>
    </Sheet>
  );
}

/** 얼굴(없으면 이니셜 원) + 오른쪽 아래 팀 배지 — Dart `MyPlayerAvatar`(지름 56, 배지 22). */
function Avatar({
  name,
  url,
  teamCode,
  teamLogo,
}: {
  name: string;
  url: string | null;
  teamCode: string;
  teamLogo: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const size = 'calc(56 * var(--scale))';
  const badge = { width: 'calc(22 * var(--scale))', height: 'calc(22 * var(--scale))' };
  const initials = name.length <= 2 ? name.toUpperCase() : name.slice(0, 2).toUpperCase();
  return (
    <span className="mp-avatar" style={{ width: size, height: size }}>
      <span className="mp-avatar__face">
        {url !== null && url !== '' && !failed ? (
          <FadeImg src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span className="mp-avatar__initials">{initials}</span>
        )}
      </span>
      {teamCode !== '' ? (
        <span className="mp-avatar__team">
          {teamLogo !== null && teamLogo !== '' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="mp-badge" style={badge} src={teamLogo} alt="" loading="lazy" />
          ) : (
            <span className="mp-badge mp-badge--text" style={badge} aria-hidden="true">
              {teamCode.slice(0, 3)}
            </span>
          )}
        </span>
      ) : null}
    </span>
  );
}
