'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { type MatchAlarmDraft, canConfirmMatchAlarm } from '../model/draft';
import { CommonButton } from 'warding-ui';

import { cloudinaryScaled } from '@/shared/lib';
import { Sheet, Switch } from '@/shared/ui';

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
  homeLogoUrl,
  awayLogoUrl,
  onClose,
  onDecide,
  aboveNav = true,
}: {
  open: boolean;
  initial: MatchAlarmDraft;
  subscribed: boolean;
  homeName: string;
  awayName: string;
  /** 팀 로고(33 원형). 없으면 `narDark200` 빈 원(Dart `_TeamBadge`). */
  homeLogoUrl?: string | null;
  awayLogoUrl?: string | null;
  onClose: () => void;
  onDecide: (d: MatchAlarmDecision) => void;
  /** 탭 화면(하단 네비가 떠 있는 곳)에서 열면 true. */
  aboveNav?: boolean;
}) {
  const t = useTranslations('matchAlarm');
  const [draft, setDraft] = useState<MatchAlarmDraft>(initial);
  const set = (patch: Partial<MatchAlarmDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <Sheet open={open} onClose={onClose} label={t('title')} aboveNav={aboveNav} frame>
      <div className="ma-head">
        <div className="ma-head__main">
          <strong className="ma-head__title">{t('title')}</strong>
          <div className="ma-teams">
            <TeamBadge name={homeName} logoUrl={homeLogoUrl} />
            <span className="ma-teams__vs">VS</span>
            <TeamBadge name={awayName} logoUrl={awayLogoUrl} />
          </div>
        </div>
        <button type="button" className="ma-head__close" aria-label={t('close')} onClick={onClose}>
          <img src="/icons/close.svg" alt="" />
        </button>
      </div>

      <AlarmRow label={t('setStart')} checked={draft.setStart} onChange={(v) => set({ setStart: v })} />
      <AlarmRow label={t('setEnd')} checked={draft.setEnd} onChange={(v) => set({ setEnd: v })} />
      <AlarmRow label={t('liveEvent')} checked={draft.liveEvent} onChange={(v) => set({ liveEvent: v })} />
      {draft.liveEvent ? (
        <div className="ma-detail">
          <div className="ma-detail__card">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                role="checkbox"
                aria-checked={draft[k]}
                className={`ma-kind${draft[k] ? ' ma-kind--on' : ''}`}
                onClick={() => set({ [k]: !draft[k] })}
              >
                <span className="ma-kind__check" aria-hidden="true" />
                <span className="ma-kind__label">{t(k)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="ma-confirm">
        <CommonButton disabled={!canConfirmMatchAlarm(draft)} onClick={() => onDecide({ kind: 'save', draft })}>
          {t('confirm')}
        </CommonButton>
      </div>
      {subscribed ? (
        <button type="button" className="ma-off" onClick={() => onDecide({ kind: 'off' })}>
          {t('off')}
        </button>
      ) : null}
    </Sheet>
  );
}

function AlarmRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="ma-row">
      <span>{label}</span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/** 팀 로고(33 원형) + 팀명 한 쌍 — Dart `_TeamBadge`. */
function TeamBadge({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  return (
    <span className="ma-team">
      {logoUrl ? <img className="ma-team__logo" src={cloudinaryScaled(logoUrl, 66)} alt="" /> : <span className="ma-team__logo" />}
      <span className="ma-team__name">{name}</span>
    </span>
  );
}
