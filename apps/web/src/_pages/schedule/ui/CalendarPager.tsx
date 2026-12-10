'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type Kind = 'month' | 'week';
type Page = { kind: Kind; key: string; node: ReactNode };

/**
 * 직전에 화면에 올라간 페이지. **모듈 변수다** — 일정 화면은 달이 바뀔 때 `key` 가 달라져 통째로 다시
 * 마운트되므로(`SchedulePage`), 컴포넌트 상태로는 이전 페이지를 기억할 수 없다. 커밋 때만 갱신한다.
 */
let memo: (Page & { at: number }) | null = null;
/** 이 시간 안의 마운트만 같은 이동으로 본다. 새 인스턴스가 이전 것의 정리(cleanup)보다 먼저 렌더되므로 언마운트 시각이 아니라 마지막 커밋 시각 기준이다. */
const CONTINUE_MS = 60_000;
/** 다음 페이지 변경 한 번은 미끄러지지 않는다 — 손가락으로 이미 밀어 넘긴 이동이다. */
let skipOnce = false;

/** 스와이프로 넘긴 직후 부른다. 같은 인스턴스의 다음 변경과, 다시 마운트될 때의 이어짐을 둘 다 건너뛴다. */
export function skipNextSlide() {
  skipOnce = true;
  memo = null;
}

/** 페이지 번호 — 월간은 연·월, 주간은 주 시작일(UTC 일수 / 7). */
function indexOf(kind: Kind, key: string): number {
  if (kind === 'month') return Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
  return Math.floor(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10))) / (7 * 86400000));
}

/** 이전 → 지금이 미끄러질 만한 이동이면 방향(1: 다음, -1: 이전), 아니면 0. */
function slideDir(kind: Kind, from: Page | null, key: string): 1 | -1 | 0 {
  if (from === null || from.kind !== kind || from.key === key) return 0;
  const diff = indexOf(kind, key) - indexOf(kind, from.key);
  const limit = kind === 'month' ? 1 : 2;
  if (diff === 0 || Math.abs(diff) > limit) return 0;
  return diff > 0 ? 1 : -1;
}

type Anim = { node: ReactNode; dir: 1 | -1; id: number };

/**
 * 캘린더 페이지 전환 — 네이티브 `ScheduleCalendar`(월간 `PageView.animateToPage` 300ms `easeOut`)와
 * `ScheduleWeekCalendar`(주간 280ms `easeOutCubic`)의 웹 구현.
 *
 * 월간은 한 달 차이, 주간은 두 주 이내일 때만 미끄러지고, 그보다 멀면(달 이동 등) 곧바로 바뀐다.
 * 나가는 페이지는 슬라이드가 끝날 때까지 남겨 둔다. 코드가 바꾼 이동(목록 따라가기·월 선택)용이고,
 * 손가락 스와이프는 `CalendarGrid` 가 직접 끌고 [skipNextSlide] 로 여기를 건너뛴다.
 */
export function CalendarPager({ kind, pageKey, children }: { kind: Kind; pageKey: string; children: ReactNode }) {
  const seq = useRef(0);
  const last = useRef<Page | null>(null);
  const pending = useRef<Page | null>(null);
  // 첫 렌더: 직전에 마운트됐던 인스턴스의 페이지에서 이어진다(달 이동은 화면이 다시 마운트된다).
  const [anim, setAnim] = useState<Anim | null>(() => {
    const from = memo !== null && Date.now() - memo.at < CONTINUE_MS ? memo : null;
    const d = slideDir(kind, from, pageKey);
    return d === 0 || from === null ? null : { node: from.node, dir: d, id: 0 };
  });

  // 같은 인스턴스에서 페이지가 바뀌었으면(주간 모드의 주 이동 등) 이전 페이지를 잡아 둔다.
  // 개발 모드의 이중 렌더에도 남도록 키가 다를 때만 덮어쓴다.
  if (last.current !== null && (last.current.key !== pageKey || last.current.kind !== kind)) pending.current = last.current;
  last.current = { kind, key: pageKey, node: children };

  useLayoutEffect(() => {
    const prev = pending.current;
    pending.current = null;
    if (prev !== null) {
      const d = skipOnce ? 0 : slideDir(kind, prev, pageKey);
      skipOnce = false;
      if (d !== 0) {
        seq.current += 1;
        setAnim({ node: prev.node, dir: d, id: seq.current });
      } else {
        setAnim(null);
      }
    }
    memo = { kind, key: pageKey, node: children, at: Date.now() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, pageKey]);

  // 언마운트 시각을 적어 둔다 — 다음 인스턴스가 '방금 이어진 마운트'인지 가린다.
  useLayoutEffect(
    () => () => {
      if (memo !== null) memo.at = Date.now();
    },
    [],
  );

  useLayoutEffect(() => {
    if (anim === null) return;
    const timer = setTimeout(() => setAnim((cur) => (cur !== null && cur.id === anim.id ? null : cur)), kind === 'month' ? 300 : 280);
    return () => clearTimeout(timer);
  }, [anim, kind]);

  return (
    <div className={`sc-pager sc-pager--${kind}`}>
      {anim !== null ? (
        <div key={`out-${anim.id}`} className="sc-pager__out" style={{ ['--pg-from' as string]: String(anim.dir) }} aria-hidden>
          {anim.node}
        </div>
      ) : null}
      <div
        key={`${kind}-${pageKey}`}
        className={anim !== null ? 'sc-pager__in' : undefined}
        style={anim !== null ? { ['--pg-from' as string]: String(anim.dir) } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
