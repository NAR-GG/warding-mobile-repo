'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  ConfirmDialog,
  DropdownMenu,
  FilterBar,
  FilterChip,
  Sheet,
  useSnackBar,
  usePullToRefresh,
} from 'warding-ui';
import { type MemberNotification, type NotificationPage, matchId, opggUrl } from 'warding-api';

import { pushWebDepth } from '@/shared/bridge';
import { dateKeyAt, useUtcOffset } from '@/shared/lib';
import { NotificationSwipeRow } from '@/widgets/notification-card';

import {
  clearFeed,
  loadFeedPage,
  markFeedAllReadOnExit,
  markFeedRead,
  reloadFeed,
  removeFeedNotification,
} from '../api/actions';
import {
  type Category,
  TYPE_LABEL_KEYS,
  type TypeKey,
  flatten,
  inCategory,
  markedDays,
  monthDay,
  nextFilters,
  orderTypeKeys,
} from '../lib/feed';
import { NotificationPermissionBanner } from './NotificationPermissionBanner';
import { SubscriptionFeedHeader } from './SubscriptionFeedHeader';

const WEEKDAYS = ['weekMon', 'weekTue', 'weekWed', 'weekThu', 'weekFri', 'weekSat', 'weekSun'] as const;

/**
 * 마이구독 피드 — 필터 칩·날짜 점프·무한 스크롤·좌스와이프 삭제.
 *
 * **상태는 전부 클라이언트에 둔다.** 서버는 타입 필터를 단일 값으로만 받아
 * 멀티셀렉트를 못 표현해서(Dart 도 같은 이유), 받아 둔 목록을 여기서 거른다.
 * 첫 페이지는 서버 컴포넌트가 SSR 로 내려준다.
 */
export function SubscriptionFeedView({
  initial,
  players,
}: {
  initial: NotificationPage;
  /** 구독한 선수 이름. 조회 실패면 빈 목록(가짜 placeholder 를 보이지 않는다). */
  players: string[];
}) {
  const t = useTranslations('subscriptionFeed');
  const tCommon = useTranslations('common');
  const { snack: deleteSnack, show: showDeleteFailed } = useSnackBar();
  const [items, setItems] = useState<MemberNotification[]>(initial.notifications);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.page + 1 < initial.totalPages);
  const [types, setTypes] = useState<Set<TypeKey>>(new Set<TypeKey>(['ALL']));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'player' | 'date' | null>(null);
  const [category, setCategory] = useState<Category>('ALL');
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const switching = useRef(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, startClear] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const utcOffset = useUtcOffset();

  const loading = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  // 전체 삭제 중에는 다음 페이지를 당기지 않고, 삭제 전에 시작한 요청의 응답은 버린다.
  const clearEpoch = useRef(0);
  const clearingRef = useRef(false);
  // 이어받는 사이 새 알림이 쌓이면 서버 페이지가 한 칸씩 밀려 같은 건이 다시
  // 내려올 수 있다 — id 로 거른다(Dart 와 같다).
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const visible = useMemo(
    () => items.filter((n) => inCategory(n, category) && (!unreadOnly || !n.read)),
    [items, category, unreadOnly],
  );
  const flat = useMemo(() => flatten(visible, types, picked, utcOffset), [visible, types, picked, utcOffset]);

  const loadMore = useCallback(async () => {
    if (loading.current || !hasMore || clearingRef.current) return;
    loading.current = true;
    const epoch = clearEpoch.current;
    try {
      // 실패해도 error 를 세우지 않는다 — 받아 둔 목록이 보이는 게 낫다.
      const next = await loadFeedPage(page + 1);
      if (next === null || epoch !== clearEpoch.current) return;
      const seen = new Set(itemsRef.current.map((n) => n.id));
      setItems((prev) => [...prev, ...next.notifications.filter((n) => !seen.has(n.id))]);
      setPage(next.page);
      setHasMore(next.page + 1 < next.totalPages);
    } finally {
      loading.current = false;
    }
  }, [hasMore, page]);

  // 끝에서 300px 안이면 다음 페이지를 당긴다. 필터로 화면이 덜 찼으면
  // 센티널이 계속 보이므로 observer 가 다시 걸려 이어 받는다.
  useEffect(() => {
    const el = sentinel.current;
    if (el === null) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, flat.length]);

  // 화면을 떠날 때 전부 읽음으로 넘긴다(best-effort — 탭 전환은 문서가 언로드되지
  // 않아 못 잡는다. 웹뷰 재사용 구조의 한계로, 다음 진입 때 서버 값을 다시 받는다).
  useEffect(() => {
    const leave = () => {
      if (!switching.current) void markFeedAllReadOnExit();
    };
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, []);

  // 네이티브는 목록을 당겨서 새로고침한다(`AppRefreshIndicator(onRefresh: vm.load)`) — 별도 버튼은 없다.
  const ptr = usePullToRefresh({ onRefresh: refresh, doneLabel: tCommon('refreshDone') });

  async function refresh() {
    const fresh = await reloadFeed();
    if (fresh === null) {
      setError(t('loadFailed'));
      return;
    }
    setError(null);
    setItems(fresh.notifications);
    setPage(fresh.page);
    setHasMore(fresh.page + 1 < fresh.totalPages);
  }

  function open(n: MemberNotification) {
    // 낙관적으로 읽음 표시 후 서버 호출 — 실패는 무시한다.
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    void markFeedRead(n.id);
    // 솔랭 알림은 카드 전체 탭이 OP.GG 소환사 페이지다. 외부 링크는 앱이 바깥
    // 브라우저로 보낸다(`webview_warmup`·`WardingWebView` 델리게이트).
    if (n.type === 'playerSoloRank') {
      const url = opggUrl(n);
      if (url !== null) window.location.assign(url);
      return;
    }
    const mid = matchId(n);
    if (mid === null) return;
    pushWebDepth();
    window.location.assign(`/match/${encodeURIComponent(mid)}?tab=1`);
  }

  function onTypes(key: TypeKey) {
    const next = new Set(types);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    const r = nextFilters(types, next, picked);
    setTypes(r.types);
    setPicked(r.players);
  }

  function applyPlayers(next: Set<string>) {
    setPicked(next);
    setTypes((t) => {
      const has = [...t].some((k) => k !== 'ALL') || next.size > 0;
      return has ? new Set([...t].filter((k) => k !== 'ALL')) : new Set<TypeKey>(['ALL']);
    });
    setSheet(null);
  }

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  function pickCategory(key: string) {
    setMenuOpen(false);
    setCategory(key as Category);
    setTypes(new Set<TypeKey>(['ALL']));
    setPicked(new Set());
    setPickedDay(null);
  }

  function pickDay(day: string) {
    setPickedDay(day);
    setSheet(null);
    // 헤더 요소를 DOM 이 직접 찾아 이동한다(가상화가 없어 높이 어림이 필요 없다).
    requestAnimationFrame(() =>
      document.getElementById(`sf-day-${day}`)?.scrollIntoView({ block: 'start' }),
    );
  }

  const playerChip =
    picked.size === 0
      ? { label: t('allPlayers'), badge: null as string | null, on: false, all: false }
      : players.length > 0 && picked.size >= players.length
        ? { label: t('player'), badge: t('allBadge'), on: true, all: true }
        : {
            label: players.find((p) => picked.has(p)) ?? [...picked][0] ?? t('player'),
            badge: String(picked.size),
            on: true,
            all: false,
          };

  return (
    <>
      <SubscriptionFeedHeader
        onClear={() => items.length > 0 && setConfirmClear(true)}
        onToggleUnread={() => setUnreadOnly((v) => !v)}
        unreadOnly={unreadOnly}
        onTabChange={() => {
          switching.current = true;
        }}
      />

      <NotificationPermissionBanner />

      <FilterBar
        menu={
          <DropdownMenu
            open={menuOpen}
            label={t('menuAria')}
            value={category}
            onSelect={pickCategory}
            onClose={closeMenu}
            items={[
              { key: 'ALL', label: t('typeAll'), icon: <ListIcon /> },
              { key: 'PLAYER', label: t('player'), icon: <HeadsetIcon /> },
              { key: 'MATCH', label: t('menuMatch'), icon: <MatchIcon /> },
            ]}
          />
        }
      >
        <FilterChip
          variant="menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {t(category === 'ALL' ? 'typeAll' : category === 'PLAYER' ? 'player' : 'menuMatch')}
        </FilterChip>
        {category === 'PLAYER'
          ? players.map((p) => (
              <FilterChip
                key={p}
                selected={picked.has(p)}
                onClick={() => {
                  const next = new Set(picked);
                  if (next.has(p)) next.delete(p);
                  else next.add(p);
                  applyPlayers(next);
                }}
              >
                {p}
              </FilterChip>
            ))
          : orderTypeKeys(types)
              .filter((k) => k !== 'ALL')
              .map((k) => (
                <FilterChip key={k} selected={types.has(k)} onClick={() => onTypes(k)}>
                  {t(TYPE_LABEL_KEYS[k])}
                </FilterChip>
              ))}
        {category === 'ALL' ? (
        <FilterChip
          selected={playerChip.on}
          chevron={!playerChip.all}
          onClick={() => setSheet('player')}
        >
          {playerChip.label}
          {playerChip.badge === null ? null : <span className="sf-chip__badge">{playerChip.badge}</span>}
          {playerChip.all ? (
            <span
              role="button"
              aria-label={t('clearPlayerAria')}
              className="sf-chip__x"
              onClick={(e) => {
                e.stopPropagation();
                applyPlayers(new Set());
              }}
            >
              ×
            </span>
          ) : null}
        </FilterChip>
        ) : null}
        <FilterChip
          selected={pickedDay !== null}
          chevron={pickedDay === null}
          onClick={() => setSheet('date')}
        >
          {pickedDay === null ? t('date') : monthDay(pickedDay, t)}
          {pickedDay === null ? null : (
            <span
              role="button"
              aria-label={t('clearDateAria')}
              className="sf-chip__x"
              onClick={(e) => {
                e.stopPropagation();
                setPickedDay(null);
              }}
            >
              ×
            </span>
          )}
        </FilterChip>
      </FilterBar>

      {error !== null && items.length === 0 ? (
        <p className="sf-empty">{error}</p>
      ) : flat.length === 0 ? (
        <p className="sf-empty">{t('empty')}</p>
      ) : (
        <ul className="noti-list">
          {flat.map((it) =>
            it.kind === 'header' ? (
              <li key={`h-${it.day}`} id={`sf-day-${it.day}`} className="sf-date">
                {monthDay(it.day, t)}
              </li>
            ) : (
              <NotificationSwipeRow
                key={it.notification.id}
                notification={it.notification}
                now={now}
                openable
                onOpen={() => open(it.notification)}
                onDelete={() => removeFeedNotification(it.notification.id)}
                onDeleted={() =>
                  setItems((prev) => prev.filter((x) => x.id !== it.notification.id))
                }
              />
            ),
          )}
        </ul>
      )}

      {hasMore ? (
        <div ref={sentinel} className="sf-more" aria-hidden="true">
          <ul className="noti-list">
            {[0, 1].map((i) => (
              <li key={i} className="noti-card">
                <span className="noti-card__icon-box">
                  <span className="skeleton noti-card__icon" />
                </span>
                <div className="noti-card__text">
                  <div className="skeleton skeleton--line" />
                  <div className="skeleton skeleton--line skeleton--short" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {ptr.node}
      {deleteSnack}

      <Sheet open={sheet === 'player'} onClose={() => setSheet(null)} label={t('pickPlayer')}>
        <PlayerPicker players={players} initial={picked} onApply={applyPlayers} />
      </Sheet>

      <Sheet open={sheet === 'date'} onClose={() => setSheet(null)} label={t('pickDate')}>
        <DatePicker
          initial={items.find((n) => flat.some((f) => f.kind === 'notification' && f.notification.id === n.id))?.createdAt ?? new Date()}
          utcOffset={utcOffset}
          marked={(y, m) => markedDays(visible, types, picked, y, m, utcOffset)}
          onPick={pickDay}
        />
      </Sheet>

      <ConfirmDialog
        open={confirmClear}
        title={t('deleteTitle')}
        message={t('deleteMessage')}
        confirmLabel={t('delete')}
        pending={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() =>
          startClear(async () => {
            const backup = itemsRef.current;
            clearingRef.current = true;
            clearEpoch.current += 1;
            setItems([]);
            const ok = await clearFeed();
            clearingRef.current = false;
            setConfirmClear(false);
            if (!ok) {
              // 실패하면 복구한다(Dart 도 백업으로 되돌리고 문구를 띄운다).
              setItems(backup);
              showDeleteFailed(t('deleteFailed'));
            } else {
              setHasMore(false);
            }
          })
        }
      />
    </>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13" />
    </svg>
  );
}

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" />
      <path d="M21 16v2a4 4 0 0 1-4 4h-5" />
    </svg>
  );
}

function MatchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M10 8l5 3-5 3z" />
      <path d="M12 17v4M8 21h8" />
    </svg>
  );
}

/** 선수 선택 시트 — 구독한 선수 칩. 선수를 안 골라도 조회할 수 있다(해제). */
function PlayerPicker({
  players,
  initial,
  onApply,
}: {
  players: string[];
  initial: Set<string>;
  onApply: (s: Set<string>) => void;
}) {
  const t = useTranslations('subscriptionFeed');
  const [sel, setSel] = useState(() => new Set(initial));
  return (
    <div className="sf-sheet">
      <h2 className="sf-sheet__title">{t('pickPlayer')}</h2>
      <p className="sf-sheet__label">{t('subscribedPlayer')}</p>
      <div className="sf-sheet__chips">
        {players.map((p) => (
          <button
            key={p}
            type="button"
            className={`sf-chip${sel.has(p) ? ' sf-chip--active' : ''}`}
            onClick={() =>
              setSel((prev) => {
                const next = new Set(prev);
                if (next.has(p)) next.delete(p);
                else next.add(p);
                return next;
              })
            }
          >
            {p}
          </button>
        ))}
      </div>
      <div className="sf-sheet__actions">
        <button type="button" className="sf-sheet__reset" onClick={() => setSel(new Set())}>
          {t('reset')}
        </button>
        <button type="button" className="sf-sheet__apply" onClick={() => onApply(sel)}>
          {t('apply')}
        </button>
      </div>
    </div>
  );
}

/** 날짜 점프 시트 — 월 이동 + 요일 행 + 날짜 격자. 점이 있는 날만 누를 수 있다. */
function DatePicker({
  initial,
  utcOffset,
  marked,
  onPick,
}: {
  initial: Date;
  utcOffset: number;
  marked: (year: number, month: number) => Set<number>;
  onPick: (day: string) => void;
}) {
  const t = useTranslations('subscriptionFeed');
  const [ym, setYm] = useState(() => {
    const [y, m] = dateKeyAt(initial, utcOffset).split('-').map(Number);
    return { y: y ?? 1970, m: m ?? 1 };
  });
  const dots = marked(ym.y, ym.m);
  const last = new Date(ym.y, ym.m, 0).getDate();
  const lead = (new Date(ym.y, ym.m - 1, 1).getDay() + 6) % 7; // 월요일 시작(Dart 와 같다)
  const shift = (d: number) =>
    setYm(({ y, m }) => {
      const next = new Date(y, m - 1 + d, 1);
      return { y: next.getFullYear(), m: next.getMonth() + 1 };
    });
  const p = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="sf-sheet">
      <div className="sf-cal__nav">
        <button type="button" aria-label={t('prevMonth')} onClick={() => shift(-1)}>
          ‹
        </button>
        <span>
          {ym.y}.{p(ym.m)}
        </span>
        <button type="button" aria-label={t('nextMonth')} onClick={() => shift(1)}>
          ›
        </button>
      </div>
      <div className="sf-cal__grid">
        {WEEKDAYS.map((w) => (
          <span key={w} className="sf-cal__wd">
            {t(w)}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`l${i}`} />
        ))}
        {Array.from({ length: last }, (_, i) => i + 1).map((d) => (
          <button
            key={d}
            type="button"
            className={`sf-cal__day${dots.has(d) ? ' sf-cal__day--dot' : ''}`}
            disabled={!dots.has(d)}
            onClick={() => onPick(`${ym.y}-${p(ym.m)}-${p(d)}`)}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
