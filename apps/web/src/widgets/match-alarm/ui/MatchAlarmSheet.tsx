'use client';

import { useState } from 'react';

import { type MatchAlarmDraft, canConfirmMatchAlarm } from '../model/draft';
import { Sheet } from '@/shared/ui';
import { Switch } from '@/shared/ui';

/** 라이브 이벤트 세부 5종. 순서·라벨은 Dart `LiveEventKind` 와 같다. */
const KINDS = [
  { key: 'kill', label: '킬' },
  { key: 'baron', label: '바론' },
  { key: 'dragon', label: '드래곤' },
  { key: 'tower', label: '타워' },
  { key: 'inhibitor', label: '억제기' },
] as const;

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
}: {
  open: boolean;
  initial: MatchAlarmDraft;
  subscribed: boolean;
  homeName: string;
  awayName: string;
  onClose: () => void;
  onDecide: (d: MatchAlarmDecision) => void;
}) {
  const [draft, setDraft] = useState<MatchAlarmDraft>(initial);
  const set = (patch: Partial<MatchAlarmDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <Sheet open={open} onClose={onClose} label="경기 알림 설정">
      <div className="pl-ma__head">
        <div>
          <strong className="pl-ma__title">경기 알림 설정</strong>
          <span className="pl-ma__teams">
            {homeName} vs {awayName}
          </span>
        </div>
        <button type="button" className="pl-ma__close" aria-label="닫기" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="pl-sub__toggles">
        <div className="pl-sub__row">
          <span>세트 시작 알림</span>
          <Switch checked={draft.setStart} onChange={(v) => set({ setStart: v })} label="세트 시작 알림" />
        </div>
        <div className="pl-sub__row">
          <span>세트 종료 알림</span>
          <Switch checked={draft.setEnd} onChange={(v) => set({ setEnd: v })} label="세트 종료 알림" />
        </div>
        <div className="pl-sub__row">
          <span>라이브 이벤트 알림</span>
          <Switch checked={draft.liveEvent} onChange={(v) => set({ liveEvent: v })} label="라이브 이벤트 알림" />
        </div>
        {draft.liveEvent ? (
          <div className="pl-ma__detail">
            {KINDS.map((k) => (
              <div key={k.key} className="pl-sub__row pl-ma__kind">
                <span>{k.label}</span>
                <Switch checked={draft[k.key]} onChange={(v) => set({ [k.key]: v })} label={k.label} />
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
        확인
      </button>
      {subscribed ? (
        <button type="button" className="pl-ma__off" onClick={() => onDecide({ kind: 'off' })}>
          알림 끄기
        </button>
      ) : null}
    </Sheet>
  );
}
