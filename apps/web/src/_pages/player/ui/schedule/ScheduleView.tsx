'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { Chip, ChipRow } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { useSnack } from '@/shared/ui';

import { reportScheduleAction } from '../../api/scheduleActions';
import {
  UPCOMING_WEEKS,
  daysFromToday,
  filterByCategory,
  groupByDate,
  reportToEvent,
  splitByRange,
} from '../../lib/schedule/rules';
import {
  SCHEDULE_CATEGORIES,
  type ScheduleCategory,
  type ScheduleEvent,
  type ScheduleReport,
} from '../../lib/schedule/types';
import { EventCard } from './EventCard';
import { ScheduleReportSheet } from './ScheduleReportSheet';

/** `YYYY-MM-DD` → "10월 29일 (목)". UTC 로 고정해 서버·브라우저 시간대와 무관하게 같은 글자가 나온다. */
function dayLabel(dateKey: string, locale: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)));
}

function Groups({ events, todayKey }: { events: readonly ScheduleEvent[]; todayKey: string }) {
  const t = useTranslations('playerSchedule');
  const locale = useLocale();
  return (
    <>
      {groupByDate(events).map((g) => {
        const diff = daysFromToday(g.date, todayKey);
        const rel = diff === 0 ? t('today') : diff === 1 ? t('tomorrow') : null;
        return (
          <section key={g.date}>
            <h3 className="ps-day">
              {dayLabel(g.date, locale)}
              {rel !== null ? <b>{rel}</b> : null}
            </h3>
            <ul className="ps-list">
              {g.events.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

/**
 * 일정 탭의 클라이언트 경계 — 필터 칩·"더 보기"·지난 일정·제보 시트만 상태를 가진다.
 * 초기 목록은 서버(`ScheduleTab`)가 그려 넘긴 데이터라 첫 화면은 SSR 이다.
 * 제보는 서버 액션으로 보내고, 접수되면 **이 화면의 상태에** "내 제보 · 검토 중" 카드를 바로 얹는다 — 서버도 운영 승인 전에는
 * 제보한 본인에게만 보여 주므로 다시 받아도 같은 카드다(새로고침하면 서버 쪽 카드로 바뀐다).
 */
export function ScheduleView({
  playerId,
  events,
  todayKey,
  loggedIn,
}: {
  playerId: number;
  events: ScheduleEvent[];
  todayKey: string;
  loggedIn: boolean;
}) {
  const t = useTranslations('playerSchedule');
  const [category, setCategory] = useState<ScheduleCategory | null>(null);
  const [mine, setMine] = useState<ScheduleEvent[]>([]);
  const [showLater, setShowLater] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const seq = useRef(0);
  const snack = useSnack();

  const { past, upcoming, later } = useMemo(
    () => splitByRange(filterByCategory([...events, ...mine], category), todayKey),
    [events, mine, category, todayKey],
  );

  const openReport = () => {
    // 제보는 회원 기능이다 — 비회원은 로그인으로 보낸다(다른 쓰기 화면과 같은 규칙).
    if (!loggedIn) {
      requestNavigate('login');
      return;
    }
    setSheetOpen(true);
  };

  const submit = async (report: ScheduleReport) => {
    if (sending) return;
    const e = reportToEvent(report, `local-${seq.current + 1}`, todayKey);
    if (e === null) return;
    setSending(true);
    try {
      const r = await reportScheduleAction(playerId, report);
      if (r.kind === 'unauthorized') {
        // 만료·로그아웃 — 시트를 닫고 로그인으로 보낸다(다른 쓰기 화면과 같은 규칙).
        setSheetOpen(false);
        requestNavigate('login');
        return;
      }
      if (r.kind === 'failed') {
        snack.show(t('submitFailed')); // 시트는 열어 둬 입력을 잃지 않는다.
        return;
      }
      seq.current += 1;
      setMine((prev) => [...prev, e]);
      setSheetOpen(false);
      snack.show(t('submitted'));
    } catch {
      snack.show(t('submitFailed'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="ps">
      <div className="ps-chips">
        <ChipRow role="group">
          {[null, ...SCHEDULE_CATEGORIES].map((c) => (
            <Chip
              key={c ?? 'all'}
              selected={category === c}
              onClick={() => {
                setCategory(c);
                setShowLater(false);
              }}
            >
              {t(c ?? 'all')}
            </Chip>
          ))}
        </ChipRow>
      </div>

      <div className="ps-head">
        <h2>{t('upcoming')}</h2>
        <button type="button" className="ps-report" onClick={openReport}>
          <svg className="ps-ic" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {t('report')}
        </button>
      </div>

      {upcoming.length === 0 && !(showLater && later.length > 0) ? (
        <p className="ps-empty">{t('empty')}</p>
      ) : null}
      <Groups events={showLater ? [...upcoming, ...later] : upcoming} todayKey={todayKey} />

      {!showLater && later.length > 0 ? (
        <button type="button" className="ps-more" onClick={() => setShowLater(true)}>
          {t('moreLater', { weeks: UPCOMING_WEEKS, n: later.length })}
        </button>
      ) : null}

      {past.length > 0 ? (
        <>
          <button type="button" className="ps-past" onClick={() => setShowPast((v) => !v)}>
            {showPast ? t('hidePast') : t('showPast')}
          </button>
          {showPast ? <Groups events={past} todayKey={todayKey} /> : null}
        </>
      ) : null}

      <ScheduleReportSheet
        open={sheetOpen}
        todayKey={todayKey}
        busy={sending}
        onClose={() => setSheetOpen(false)}
        onSubmit={submit}
      />
      {snack.node}
    </div>
  );
}
