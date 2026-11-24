'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Sheet } from '@/shared/ui';

/** 분 선택 간격 — Dart `kQuietHoursMinuteStep`. 서버가 5의 배수만 받는다. */
const MINUTE_STEP = 5;
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => i * MINUTE_STEP);

/** "HH:mm" → [오전/오후(0/1), 시 인덱스, 분 인덱스]. 5분 배수가 아니면 가장 가까운 칸에 붙인다(Dart 와 같다). */
function split(value: string): [number, number, number] {
  const [h = '0', m = '0'] = value.split(':');
  const hour = Number(h);
  const minute = Number(m);
  return [hour < 12 ? 0 : 1, HOURS.indexOf(hour % 12), Math.round(minute / MINUTE_STEP) % MINUTES.length];
}

function join(period: number, hourIndex: number, minuteIndex: number): string {
  const base = (HOURS[hourIndex] ?? 12) % 12;
  const hour = period === 0 ? base : base + 12;
  return `${String(hour).padStart(2, '0')}:${String(MINUTES[minuteIndex] ?? 0).padStart(2, '0')}`;
}

/**
 * 잠자기 시각 선택 시트 — Dart `QuietHoursTimeSheet`.
 * 오전·오후 / 시 / 분 3열 휠(`CupertinoPicker` 의 웹 구현: scroll-snap), 선택 기준선, 취소·저장.
 * 브라우저 `<input type="time">` 대신 쓴다 — 앱이 바텀시트로 톤을 통일해 뒀다.
 */
export function QuietHoursTimeSheet({
  open,
  title,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  initial: string;
  onClose: () => void;
  onSave: (value: string) => void;
}) {
  const t = useTranslations('mypage');
  const [period, setPeriod] = useState(0);
  const [hourIndex, setHourIndex] = useState(0);
  const [minuteIndex, setMinuteIndex] = useState(0);

  // 열 때마다 현재 값으로 시작한다.
  useEffect(() => {
    if (!open) return;
    const [p, h, m] = split(initial);
    setPeriod(p);
    setHourIndex(h < 0 ? 0 : h);
    setMinuteIndex(m);
  }, [open, initial]);

  return (
    <Sheet open={open} onClose={onClose} label={title} aboveNav>
      <div className="mpg-qsheet">
        <div className="mpg-qsheet__handle" />
        <h3 className="mpg-qsheet__title">{title}</h3>
        <div className="mpg-qsheet__wheels">
          <div className="mpg-qsheet__band" />
          <Wheel index={period} labels={[t('quietAm'), t('quietPm')]} onChange={setPeriod} />
          <Wheel index={hourIndex} labels={HOURS.map(String)} onChange={setHourIndex} />
          <Wheel index={minuteIndex} labels={MINUTES.map((m) => String(m).padStart(2, '0'))} onChange={setMinuteIndex} />
        </div>
        <div className="mpg-qsheet__actions">
          <button type="button" className="mpg-qsheet__btn" onClick={onClose}>
            {t('quietCancel')}
          </button>
          <button
            type="button"
            className="mpg-qsheet__btn mpg-qsheet__btn--primary"
            onClick={() => onSave(join(period, hourIndex, minuteIndex))}
          >
            {t('quietSave')}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

/** 휠 한 열. 항목 높이는 CSS 가 정하고 `offsetHeight` 로 읽는다. */
function Wheel({ index, labels, onChange }: { index: number; labels: string[]; onChange: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 열리거나 값이 밖에서 바뀌면 그 칸으로 맞춘다(스크롤이 만든 변경이면 이미 같은 자리다).
  useEffect(() => {
    const el = ref.current;
    const item = el?.firstElementChild as HTMLElement | null;
    if (el === null || item === null) return;
    const top = index * item.offsetHeight;
    if (Math.abs(el.scrollTop - top) > 1) el.scrollTop = top;
  }, [index]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <div
      ref={ref}
      className="mpg-qsheet__wheel"
      onScroll={(e) => {
        const el = e.currentTarget;
        const item = el.firstElementChild as HTMLElement | null;
        if (item === null) return;
        if (timer.current) clearTimeout(timer.current);
        // 스냅이 멈춘 뒤 한 번만 올린다.
        timer.current = setTimeout(() => {
          const i = Math.max(0, Math.min(labels.length - 1, Math.round(el.scrollTop / item.offsetHeight)));
          onChange(i);
        }, 80);
      }}
    >
      {labels.map((l, i) => (
        <div key={i} className="mpg-qsheet__item">
          {l}
        </div>
      ))}
    </div>
  );
}
