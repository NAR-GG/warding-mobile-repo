'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { MemberNotification } from 'warding-api';

import { useUtcOffset } from '@/shared/lib';
import { useSnackBar } from '@/shared/ui';

import { NotificationCard } from './NotificationCard';

/** Flutter `Dismissible` 기본값 — 폭의 40% 를 넘기거나 초속 700px 이상으로 튕기면 지운다. */
const DISMISS_FRACTION = 0.4;
const FLING_PX_PER_S = 700;
/** 미끄러져 나가는/되돌아가는 시간(`movementDuration` 200ms, 선형)과 높이가 접히는 시간(`resizeDuration` 300ms, `Curves.ease`). */
const MOVE_MS = 200;
const RESIZE_MS = 300;

type Phase = 'idle' | 'drag' | 'back' | 'out' | 'collapse';

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 알림 한 줄 — 탭하면 [onOpen], 좌스와이프하면 삭제.
 *
 * **네이티브 `Dismissible` 의 웹 구현이다.** 포인터 이벤트로 가로 드래그를
 * 따라가고, 기준을 넘기면 지운다. 되돌리기(undo)는 없다 — 의도적 동작이라
 * 즉시 삭제하는 것이 네이티브와 같다. 알림함과 마이구독 피드가 같이 쓴다.
 *
 * **세로 스크롤을 막지 않는다.** 가로 이동이 세로보다 확실히 클 때만
 * 드래그로 보고, 그 전까지는 브라우저 스크롤에 맡긴다 — 안 그러면 목록을
 * 세로로 넘길 때마다 카드가 흔들린다.
 */
export function NotificationSwipeRow({
  notification,
  now,
  openable,
  onOpen,
  onDelete,
  onDeleted,
  showUnread = true,
}: {
  notification: MemberNotification;
  now: Date;
  /** 이동할 곳이 없는 알림(공지·제재 등)은 탭을 막는다. */
  openable: boolean;
  onOpen: () => void;
  /** 서버 삭제. false 면 항목을 되살리고 실패 문구를 띄운다. */
  onDelete: () => Promise<boolean>;
  /** 삭제가 **성공**한 뒤 호출 — 목록 상태에서 지우는 쪽이 쓴다. */
  onDeleted?: () => void;
  /** 안 읽은 알림 표시(틴트·점). 마이구독 피드는 끈다. */
  showUnread?: boolean;
}) {
  const utcOffset = useUtcOffset();
  const t = useTranslations('notifications');
  const [dx, setDx] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [height, setHeight] = useState<number | null>(null);
  const [gone, setGone] = useState(false);
  // 네이티브는 삭제 실패를 `SnackBar(l.deleteFailed)` 로 알린다.
  const { snack, show } = useSnackBar();
  const [, start] = useTransition();
  const rowRef = useRef<HTMLLIElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // 제스처 상태는 리렌더를 유발할 이유가 없어 ref 에 둔다.
  const g = useRef({ x: 0, y: 0, dragging: false, decided: false, moved: false, samples: [] as { x: number; t: number }[] });

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms));
  }

  function onPointerDown(e: React.PointerEvent) {
    // 마우스 우클릭·보조 버튼, 그리고 애니메이션이 도는 동안은 무시한다.
    if (e.button !== 0 || (phase !== 'idle' && phase !== 'drag')) return;
    g.current = { x: e.clientX, y: e.clientY, dragging: true, decided: false, moved: false, samples: [{ x: e.clientX, t: performance.now() }] };
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!g.current.dragging) return;
    const mx = e.clientX - g.current.x;
    const my = e.clientY - g.current.y;

    if (!g.current.decided) {
      // 아직 방향을 못 정했다. 세로가 크면 스크롤로 넘긴다.
      if (Math.abs(my) > Math.abs(mx) && Math.abs(my) > 8) {
        g.current.dragging = false;
        return;
      }
      if (Math.abs(mx) < 8) return;
      g.current.decided = true;
      g.current.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setPhase('drag');
    }

    const sm = g.current.samples;
    sm.push({ x: e.clientX, t: performance.now() });
    if (sm.length > 8) sm.shift();

    // 왼쪽으로만 민다(endToStart) — 오른쪽은 0 에서 멈춘다.
    setDx(Math.min(0, mx));
  }

  function onPointerUp() {
    if (!g.current.dragging) return;
    g.current.dragging = false;
    if (!g.current.decided) return;

    const width = rowRef.current?.clientWidth ?? 0;
    // 마지막 100ms 구간 속도(px/s) — 튕기듯 놓으면 거리가 짧아도 지운다.
    const sm = g.current.samples;
    const last = sm[sm.length - 1];
    const from = last ? sm.find((q) => last.t - q.t <= 100) ?? sm[0] : undefined;
    const dt = last && from ? (last.t - from.t) / 1000 : 0;
    const v = last && from && dt > 0 ? (last.x - from.x) / dt : 0;
    const dismiss = width > 0 && (dx <= -DISMISS_FRACTION * width || (v <= -FLING_PX_PER_S && dx < 0));

    const reduce = reducedMotion();
    if (!dismiss) {
      // 제자리로: 200ms 선형(`_moveController.reverse`).
      setPhase('back');
      setDx(0);
      later(() => setPhase('idle'), reduce ? 0 : MOVE_MS);
      return;
    }

    // 나가기: 남은 거리만큼의 시간(선형) → 높이 접기 300ms(`Curves.ease`) → 삭제.
    const out = reduce ? 0 : Math.max(40, MOVE_MS * (1 - Math.min(1, -dx / width)));
    setPhase('out');
    setDx(-width);
    later(() => {
      setHeight(rowRef.current?.offsetHeight ?? 0);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setPhase('collapse');
          setHeight(0);
        }),
      );
      later(() => {
        setGone(true);
        start(async () => {
          const ok = await onDelete();
          if (ok) {
            onDeleted?.();
          } else {
            // 되살린다 — 네이티브도 실패 시 항목을 복구하고 문구를 띄운다.
            setGone(false);
            setHeight(null);
            setDx(0);
            setPhase('idle');
            show(t('deleteFailed'));
          }
        });
      }, reduce ? 0 : RESIZE_MS + 30);
    }, out);
  }

  function open() {
    // 드래그 직후의 클릭은 무시한다.
    if (g.current.moved || phase !== 'idle') return;
    onOpen();
  }

  if (gone) return null;

  const slideStyle: React.CSSProperties = {
    transform: `translateX(${dx}px)`,
    transition:
      phase === 'back' ? `transform ${MOVE_MS}ms linear` : phase === 'out' ? `transform ${Math.max(40, MOVE_MS * (1 - Math.min(1, -dx / (rowRef.current?.clientWidth || 1))))}ms linear` : 'none',
  };
  const rowStyle: React.CSSProperties | undefined =
    height === null
      ? undefined
      : { height, transition: phase === 'collapse' ? `height ${RESIZE_MS}ms cubic-bezier(0.25, 0.1, 0.25, 1)` : 'none' };

  return (
    <li className="noti-row" ref={rowRef} style={rowStyle}>
      {/* 좌스와이프에서 드러나는 빨간 삭제 배경 — 네이티브와 같은 모양. */}
      {/* 가만히 있거나 세로로 스크롤하는 동안은 그리지 않는다 — 카드 배경이 투명한 구간(스크롤 중 하위 픽셀)에서
          빨강이 비쳐 계속 떠 보였다. 네이티브 `Dismissible` 도 드래그 중에만 배경을 그린다. */}
      <span className="noti-row__delete" aria-hidden="true" style={phase === 'idle' ? { visibility: 'hidden' } : undefined}>
        <svg viewBox="0 0 24 24" fill="none" className="noti-row__trash">
          <path
            d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {t('delete')}
      </span>

      <div
        className="noti-row__slide"
        style={slideStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <button
          type="button"
          className="noti-row__hit"
          onClick={open}
          disabled={!openable}
        >
          <NotificationCard notification={notification} now={now} showUnread={showUnread} utcOffset={utcOffset} />
        </button>
      </div>

      {snack}
    </li>
  );
}
