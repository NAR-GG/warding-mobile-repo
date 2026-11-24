'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import type { MemberNotification } from 'warding-api';

import { useSnackBar } from '@/shared/ui';

import { NotificationCard } from './NotificationCard';

/** Flutter `Dismissible` 기본값 — 폭의 40% 이상 끌면 지운다. */
const DISMISS_FRACTION = 0.4;
/** 이 속도(px/s) 이상으로 쳐내도 지운다(`kMinFlingVelocity`). */
const FLING_PX_PER_S = 700;
/** 옆으로 나가는/되돌아가는 시간(`movementDuration`). */
const MOVE_MS = 200;
/** 나간 뒤 높이가 접히는 시간(`resizeDuration`). 앞 40% 는 가만히 있고 나머지에서 `Curves.ease`. */
const RESIZE_MS = 300;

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
  const t = useTranslations('notifications');
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [gone, setGone] = useState(false);
  // 네이티브는 삭제 실패를 `SnackBar(l.deleteFailed)` 로 알린다.
  const { snack, show } = useSnackBar();
  const rowRef = useRef<HTMLLIElement>(null);

  // 제스처 상태는 리렌더를 유발할 이유가 없어 ref 에 둔다.
  const g = useRef({ x: 0, y: 0, dragging: false, decided: false, dx: 0, last: { x: 0, t: 0 }, v: 0 });

  function onPointerDown(e: React.PointerEvent) {
    // 마우스 우클릭·보조 버튼은 무시한다.
    if (e.button !== 0) return;
    g.current = { x: e.clientX, y: e.clientY, dragging: true, decided: false, dx: 0, last: { x: e.clientX, t: performance.now() }, v: 0 };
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
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    // 왼쪽으로만 민다(endToStart) — 오른쪽은 0 에서 멈춘다.
    const now = performance.now();
    const dt = (now - g.current.last.t) / 1000;
    if (dt > 0) g.current.v = (e.clientX - g.current.last.x) / dt;
    g.current.last = { x: e.clientX, t: now };
    g.current.dx = Math.min(0, mx);
    setDx(g.current.dx);
  }

  /** 옆으로 다 나간 뒤 높이를 접고(300ms), 끝나면 서버 삭제 — Dart `Dismissible` 의 순서와 같다. */
  function dismiss() {
    const row = rowRef.current;
    const h = row?.getBoundingClientRect().height ?? 0;
    window.setTimeout(() => {
      const finish = () => {
        setGone(true);
        void onDelete().then((ok) => {
          if (ok) {
            onDeleted?.();
          } else {
            // 되살린다 — 네이티브도 실패 시 항목을 복구하고 문구를 띄운다.
            setGone(false);
            setDragging(true);
            setDx(0);
            window.setTimeout(() => setDragging(false), 0);
            show(t('deleteFailed'));
          }
        });
      };
      if (row === null || typeof row.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }
      row.style.overflow = 'hidden';
      const anim = row.animate(
        [
          { height: `${h}px`, offset: 0 },
          { height: `${h}px`, offset: 0.4, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' },
          { height: '0px', offset: 1 },
        ],
        { duration: RESIZE_MS, easing: 'linear', fill: 'forwards' },
      );
      anim.onfinish = () => {
        row.style.overflow = '';
        anim.cancel();
        finish();
      };
    }, MOVE_MS);
  }

  function onPointerUp() {
    if (!g.current.dragging) return;
    g.current.dragging = false;
    setDragging(false);

    const width = rowRef.current?.getBoundingClientRect().width ?? 0;
    const cur = g.current.dx;
    const flung = g.current.v <= -FLING_PX_PER_S && cur < 0;
    if (cur !== 0 && (cur <= -width * DISMISS_FRACTION || flung)) {
      setDx(-width); // 200ms 동안 옆으로 나간다(`.noti-row__slide` transition).
      dismiss();
      return;
    }
    setDx(0); // 200ms 동안 제자리로
  }

  function open() {
    // 드래그 직후의 클릭은 무시한다.
    if (g.current.decided || dx !== 0) return;
    onOpen();
  }

  if (gone) return null;

  return (
    <li className="noti-row" ref={rowRef}>
      {/* 좌스와이프에서 드러나는 빨간 삭제 배경 — 네이티브와 같은 모양. */}
      <span className="noti-row__delete" aria-hidden="true">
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
        style={{
          transform: `translateX(${dx}px)`,
          // 끌 때는 손가락을 그대로 따라가고, 놓으면 200ms 선형으로 나가거나 돌아온다.
          transition: dragging ? 'none' : `transform ${MOVE_MS}ms linear`,
        }}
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
          <NotificationCard notification={notification} now={now} showUnread={showUnread} />
        </button>
      </div>

      {snack}
    </li>
  );
}
