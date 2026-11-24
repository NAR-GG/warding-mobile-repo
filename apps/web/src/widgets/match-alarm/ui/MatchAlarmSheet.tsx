'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { type MatchAlarmDraft, canConfirmMatchAlarm } from '../model/draft';
import { Sheet } from '@/shared/ui';
import { Switch } from '@/shared/ui';

/** 라이브 이벤트 세부 5종. 순서·라벨은 Dart `LiveEventKind` 와 같다. */
const KINDS = ['kill', 'baron', 'dragon', 'tower', 'inhibitor'] as const;

/** 시트가 돌려주는 결정. `off` 는 '알림 끄기'. */
export type MatchAlarmDecision = { kind: 'save'; draft: MatchAlarmDraft } | { kind: 'off' };

/**
 * 경기 알림 시트 — Dart `MatchAlarmSheet`.
 *
 * 세트 시작·세트 종료·라이브 이벤트 세 토글과, 라이브 이벤트가 켜져 있을 때만
 * 펼쳐지는 세부 5종이다. **3종이 모두 꺼지면 확인을 막는다**(구독이 의미 없다).
 * 이미 구독 중이면 '알림 끄기' 가 붙는다.
 *
 * 열 때마다 새로 마운트되도록 부르는 쪽이 `key` 를 바꾼다 — 초깃값이 `initial`
 * 로 정해지기 때문이다.
 */
export function MatchAlarmSheet({
  open,
  initial,
  subscribed,
  homeName,
  awayName,
  onClose,
  onDecide,
  aboveNav = false,
}: {
  open: boolean;
  initial: MatchAlarmDraft;
  subscribed: boolean;
  homeName: string;
  awayName: string;
  onClose: () => void;
  onDecide: (d: MatchAlarmDecision) => void;
  /** 탭 화면(하단 네비가 떠 있는 곳)에서 열면 true. */
  aboveNav?: boolean;
}) {
  const t = useTranslations('matchAlarm');
  const [draft, setDraft] = useState<MatchAlarmDraft>(initial);
  const set = (patch: Partial<MatchAlarmDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <Sheet open={open} onClose={onClose} label={t('title')} aboveNav={aboveNav}>
      <div className="pl-ma__head">
        <div>
          <strong className="pl-ma__title">{t('title')}</strong>
          <span className="pl-ma__teams">
            {homeName} vs {awayName}
          </span>
        </div>
        <button type="button" className="pl-ma__close" aria-label={t('close')} onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="pl-sub__toggles">
        <div className="pl-sub__row">
          <span>{t('setStart')}</span>
          <Switch checked={draft.setStart} onChange={(v) => set({ setStart: v })} label={t('setStart')} />
        </div>
        <div className="pl-sub__row">
          <span>{t('setEnd')}</span>
          <Switch checked={draft.setEnd} onChange={(v) => set({ setEnd: v })} label={t('setEnd')} />
        </div>
        <div className="pl-sub__row">
          <span>{t('liveEvent')}</span>
          <Switch checked={draft.liveEvent} onChange={(v) => set({ liveEvent: v })} label={t('liveEvent')} />
        </div>
        {draft.liveEvent ? (
          <div className="pl-ma__detail">
            {KINDS.map((k) => (
              <div key={k} className="pl-sub__row pl-ma__kind">
                <span>{t(k)}</span>
                <Switch checked={draft[k]} onChange={(v) => set({ [k]: v })} label={t(k)} />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        className="pl-sub__cta pl-sub__cta--filled"
        disabled={!canConfirmMatchAlarm(draft)}
        onClick={() => onDecide({ kind: 'save', draft })}
      >
        {t('confirm')}
      </button>
      {subscribed ? (
        <button type="button" className="pl-ma__off" onClick={() => onDecide({ kind: 'off' })}>
          {t('off')}
        </button>
      ) : null}
    </Sheet>
  );
}
