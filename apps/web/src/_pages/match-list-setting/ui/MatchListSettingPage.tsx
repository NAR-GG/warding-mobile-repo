'use client';

import { useState } from 'react';
import { CommonButton, DetailHeader } from 'warding-ui';

import { goBack, usePref } from '@/shared/bridge';

/**
 * 마이페이지 '경기리스트 설정' — 열여섯 번째 웹뷰 전환 화면. 스포 방지 카드
 * 켜기/끄기 하나다. 읽기·쓰기 방식은 캘린더 설정과 같다(`usePref`).
 */
export function MatchListSettingPage() {
  const { value: saved, error, save } = usePref('spoilerPrevention');
  const [picked, setPicked] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const savedOn = saved === null ? null : saved === 'true';
  const current = picked ?? savedOn;
  const dirty = picked !== null && picked !== savedOn;

  async function onDone() {
    if (picked === null) return;
    setSaving(true);
    setFailed(false);
    const ok = await save(String(picked));
    if (ok) goBack();
    else {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <>
      <DetailHeader title="경기리스트 설정" onBack={goBack} />
      {error ? (
        <p className="activity-empty">설정을 불러오지 못했어요.</p>
      ) : current === null ? null : (
        <section className="account-card pref-card pref-toggle-row">
          <div>
            <p className="pref-title">스포 방지 카드</p>
            <p className="pref-desc">스코어 스포 방지 카드를 ON/OFF 할 수 있습니다</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={current}
            aria-label="스포 방지 카드"
            className={`pref-switch${current ? ' pref-switch--on' : ''}`}
            onClick={() => setPicked(!current)}
          />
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
