'use client';

import { useState } from 'react';
import { CommonButton, DetailHeader } from 'warding-ui';

import { goBack, usePref } from '@/shared/bridge';

const OPTIONS = [
  { value: 'monday', label: '월요일' },
  { value: 'sunday', label: '일요일' },
] as const;

/**
 * 마이페이지 '캘린더 설정' — 열다섯 번째 웹뷰 전환 화면.
 *
 * 설정이 기기 로컬 저장소에 있어 SSR 이 아니라 마운트 뒤 브리지(`getPref`)로
 * 읽는다. 문구·동작은 Dart `CalendarSettingScreen` 과 같다 — 바뀐 값이 있을
 * 때만 '완료' 가 켜지고, 저장하면 닫는다.
 */
export function CalendarSettingPage() {
  const { value: saved, error, save } = usePref('calendarWeekStart');
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const current = picked ?? saved;
  const dirty = picked !== null && picked !== saved;

  async function onDone() {
    if (picked === null) return;
    setSaving(true);
    setFailed(false);
    const ok = await save(picked);
    if (ok) goBack();
    else {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <>
      <DetailHeader title="캘린더 설정" onBack={goBack} />
      {error ? (
        <p className="activity-empty">설정을 불러오지 못했어요.</p>
      ) : current === null ? null : (
        <section className="account-card pref-card">
          <p className="pref-title">캘린더 시작 요일</p>
          <p className="pref-desc">주 시작 요일(월요일/일요일)을 설정합니다.</p>
          <div role="radiogroup" className="pref-radios">
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={current === o.value}
                className={`pref-radio${current === o.value ? ' pref-radio--on' : ''}`}
                onClick={() => setPicked(o.value)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>
      )}
      {failed ? (
        <p className="account-error" role="alert">
          저장에 실패했어요. 잠시 후 다시 시도해 주세요.
        </p>
      ) : null}
      <div className="pref-done">
        <CommonButton variant="light" disabled={!dirty || saving} onClick={onDone}>
          완료
        </CommonButton>
      </div>
    </>
  );
}
