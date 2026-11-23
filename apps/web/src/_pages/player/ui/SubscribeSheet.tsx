'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { PlayerDetail } from 'warding-api';

import { positionFromRole, resolveImageUrl } from '../lib/format';
import { Sheet } from '@/shared/ui';
import { Switch } from '@/shared/ui';
import { TeamLogo } from './parts';

/**
 * 선수 구독 시트 — Dart `WorldsPlayerSheet`.
 *
 * 시작/종료 알림 토글 두 개와 구독 버튼이다. **구독 전에는 토글이 로컬 값**
 * (기본 켜짐·켜짐)이고 구독하는 순간 같이 보낸다. **구독 중에는 토글이 바로
 * 서버로 간다**(낙관적 갱신은 부르는 쪽이 한다).
 *
 * **네이티브와 다른 점:** 솔랭 중 배너·오늘 전적·상태 줄은 없다 — 선수 카드가
 * 바로 뒤에 보이고 같은 정보를 이미 그린다.
 */
export function SubscribeSheet({
  open,
  detail,
  host,
  onClose,
  onToggleSubscribe,
  onAlarms,
}: {
  open: boolean;
  detail: PlayerDetail;
  host: string;
  onClose: () => void;
  onToggleSubscribe: (next: boolean, start: boolean, end: boolean) => void;
  onAlarms: (start: boolean, end: boolean) => void;
}) {
  const t = useTranslations('player');
  const [draftStart, setDraftStart] = useState(true);
  const [draftEnd, setDraftEnd] = useState(true);

  const subscribed = detail.subscribed;
  const start = subscribed ? detail.startEnabled : draftStart;
  const end = subscribed ? detail.endEnabled : draftEnd;
  const role = positionFromRole(detail.role, t);
  const sub = [detail.teamCode, role].filter((x) => x !== '').join(' · ');

  function setAlarm(next: { start?: boolean; end?: boolean }) {
    const s = next.start ?? start;
    const e = next.end ?? end;
    if (subscribed) onAlarms(s, e);
    else {
      setDraftStart(s);
      setDraftEnd(e);
    }
  }

  const photo = resolveImageUrl(detail.playerImageUrl, host);

  return (
    <Sheet open={open} onClose={onClose} label={t('subscribeAria', { name: detail.playerName })}>
      <div className="pl-sub__head">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pl-sub__avatar" src={photo} alt="" />
        ) : (
          <TeamLogo
            code={detail.teamCode}
            url={resolveImageUrl(detail.teamImageUrl, host)}
            size={56}
          />
        )}
        <div className="pl-sub__who">
          <strong className="pl-sub__name">{detail.playerName}</strong>
          {sub !== '' ? <span className="pl-sub__sub">{sub}</span> : null}
        </div>
      </div>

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

      <button
        type="button"
        className={`pl-sub__cta${subscribed ? '' : ' pl-sub__cta--filled'}`}
        onClick={() => {
          onClose();
          onToggleSubscribe(!subscribed, start, end);
        }}
      >
        {subscribed ? t('unsubscribe') : t('subscribe')}
      </button>
      <p className="pl-sub__hint">{t('sheetHint')}</p>
    </Sheet>
  );
}
