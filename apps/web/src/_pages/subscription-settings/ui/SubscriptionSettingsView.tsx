'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  hasMorePlayers,
  sortPlayers,
  type PlayerSubscription,
  type PlayerSubscriptionPage,
  type TeamSubscription,
} from 'warding-api';

import { settingsSubscribePayload } from '@/shared/analytics';
import { requestNavigate, track } from '@/shared/bridge';
import { Sheet } from '@/shared/ui';

import {
  fetchPlayersPageAction,
  setPlayerSubscribedAction,
  setTeamSubscribedAction,
} from '../api/actions';

type SortMode = 'position' | 'name';
type Row = { key: string; name: string; logo: string; subscribed: boolean; busy: boolean };

export function SubscriptionSettingsView({
  initialSubscribedPlayers,
  initialTeams,
  initialPlayersPage,
}: {
  initialSubscribedPlayers: PlayerSubscription[];
  initialTeams: TeamSubscription[];
  initialPlayersPage: PlayerSubscriptionPage;
}) {
  const t = useTranslations('subscriptionSettings');
  const [sort, setSort] = useState<SortMode>('position');
  const [sortOpen, setSortOpen] = useState(false);
  const [subPlayers, setSubPlayers] = useState(() =>
    sortPlayers(initialSubscribedPlayers, 'position'),
  );
  const [teams, setTeams] = useState(initialTeams);
  const [avail, setAvail] = useState(() => sortPlayers(initialPlayersPage.content, 'position'));
  const [paging, setPaging] = useState({
    page: initialPlayersPage.page,
    totalPages: initialPlayersPage.totalPages,
  });
  const [query, setQuery] = useState('');
  const [input, setInput] = useState('');
  const [tab, setTab] = useState<'team' | 'player'>('team');
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [loadingMore, setLoadingMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const moreGuard = useRef(false);
  // 검색이 바뀌면 이전 검색의 늦은 응답은 버린다.
  const epoch = useRef(0);
  // 응답이 돌아올 때의 **지금 정렬**. 요청을 보낸 때의 값으로 정렬하면 그 사이 바꾼
  // 정렬과 목록이 어긋난다.
  const sortRef = useRef<SortMode>('position');
  const sentinel = useRef<HTMLDivElement>(null);

  // 검색 응답을 기다리는 동안에는 더 받지 않는다 — 이전 검색의 페이지 번호로 새 검색어의
  // 다음 장을 요청해 앞 페이지를 건너뛰게 된다.
  const hasMore = !searching && hasMorePlayers({ ...initialPlayersPage, ...paging });

  const loadMore = useCallback(async () => {
    if (moreGuard.current || !hasMore) return;
    moreGuard.current = true;
    setLoadingMore(true);
    const my = epoch.current;
    const r = await fetchPlayersPageAction(query, paging.page + 1);
    moreGuard.current = false;
    setLoadingMore(false);
    if (my !== epoch.current) return;
    if (r.kind === 'unauthorized') return requestNavigate('login');
    if (r.kind !== 'ok') return; // Dart 도 조용히 삼킨다
    setAvail((l) => sortPlayers([...l, ...r.value.content], sortRef.current));
    setPaging({ page: r.value.page, totalPages: r.value.totalPages });
  }, [hasMore, paging.page, query]);

  // 바닥 200px 안에 들어오면 다음 페이지(Dart 스크롤 리스너와 같다).
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) void loadMore();
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore]);

  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = input;
    const my = ++epoch.current;
    setQuery(q);
    setSearching(true);
    const r = await fetchPlayersPageAction(q, 0);
    if (my !== epoch.current) return;
    setSearching(false);
    if (r.kind === 'unauthorized') return requestNavigate('login');
    if (r.kind !== 'ok') return;
    setAvail(sortPlayers(r.value.content, sortRef.current));
    setPaging({ page: r.value.page, totalPages: r.value.totalPages });
    const ql = q.trim().toLowerCase();
    if (ql === '') return;
    const hasTeams = teams.some((t) => t.teamName.toLowerCase().includes(ql));
    setTab(r.value.content.length > 0 ? 'player' : hasTeams ? 'team' : 'player');
  }

  function changeSort(next: SortMode) {
    sortRef.current = next;
    setSort(next);
    setSubPlayers((l) => sortPlayers(l, next));
    setAvail((l) => sortPlayers(l, next));
  }

  async function withBusy(key: string, run: () => Promise<boolean>) {
    if (busy.has(key)) return;
    setBusy((s) => new Set(s).add(key));
    try {
      await run();
    } finally {
      setBusy((s) => {
        const n = new Set(s);
        n.delete(key);
        return n;
      });
    }
  }

  // 서버가 성공해야 화면을 바꾼다(Dart: 실패는 조용히 무시, 상태 그대로).
  function togglePlayer(p: PlayerSubscription) {
    const next = !p.subscribed;
    void withBusy(`p${p.playerId}`, async () => {
      const r = await setPlayerSubscribedAction(p.playerId, next);
      if (r.kind === 'unauthorized') {
        requestNavigate('login');
        return false;
      }
      if (r.kind !== 'ok') return false;
      const { event, props } = settingsSubscribePayload({ type: 'player', playerId: p.playerId }, next);
      track(event, props);
      setAvail((l) => l.map((x) => (x.playerId === p.playerId ? { ...x, subscribed: next } : x)));
      setSubPlayers((l) =>
        next
          ? l.some((x) => x.playerId === p.playerId)
            ? l
            : sortPlayers([...l, { ...p, subscribed: true }], sort)
          : l.filter((x) => x.playerId !== p.playerId),
      );
      return true;
    });
  }

  function toggleTeam(t: TeamSubscription) {
    const next = !t.subscribed;
    void withBusy(`t${t.teamId}`, async () => {
      const r = await setTeamSubscribedAction(t.teamId, next);
      if (r.kind === 'unauthorized') {
        requestNavigate('login');
        return false;
      }
      if (r.kind !== 'ok') return false;
      const { event, props } = settingsSubscribePayload({ type: 'team', teamId: t.teamId }, next);
      track(event, props);
      setTeams((l) => l.map((x) => (x.teamId === t.teamId ? { ...x, subscribed: next } : x)));
      return true;
    });
  }

  const q = query.trim().toLowerCase();
  const hasQuery = q !== '';
  const allTeams = teams.filter((t) => q === '' || t.teamName.toLowerCase().includes(q));
  const subTeams = teams.filter((t) => t.subscribed);

  const teamRow = (t: TeamSubscription): Row => ({
    key: `t${t.teamId}`,
    name: t.teamName,
    logo: t.teamImageUrl,
    subscribed: t.subscribed,
    busy: busy.has(`t${t.teamId}`),
  });
  const playerRow = (p: PlayerSubscription): Row => ({
    key: `p${p.playerId}`,
    name: p.teamCode ? `${p.teamCode} ${p.playerName}` : p.playerName,
    logo: p.playerImageUrl,
    subscribed: p.subscribed,
    busy: busy.has(`p${p.playerId}`),
  });

  const subscribedSections = (
    <>
      <Section title={t('subscribedTeams')}>
        {subTeams.map((t) => (
          <Item key={t.teamId} row={teamRow(t)} onToggle={() => toggleTeam(t)} />
        ))}
      </Section>
      <Section title={t('subscribedPlayers')}>
        {subPlayers.map((p) => (
          <Item key={p.playerId} row={playerRow(p)} onToggle={() => togglePlayer(p)} />
        ))}
      </Section>
    </>
  );

  const allSection = (
    <Section title={t('fullList')} tight>
      <div className="ss-tabbar">
        <div className="ss-ctabs ss-ctabs--flush" role="tablist">
          {(['team', 'player'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={`ss-ctab${tab === k ? ' ss-ctab--on' : ''}`}
              onClick={() => setTab(k)}
            >
              {k === 'team' ? t('tabTeam') : t('tabPlayer')}
            </button>
          ))}
        </div>
        {tab === 'player' ? (
          // 네이티브는 `NarDropdown(rect)` + 바텀시트다(`_showPlayerSortSheet`) — `<select>` 가 아니다.
          <button type="button" className="ss-sort" aria-label={t('sortAria')} aria-haspopup="dialog" onClick={() => setSortOpen(true)}>
            <span className="ss-sort__label">{sort === 'position' ? t('sortPosition') : t('sortName')}</span>
            <img className="ss-sort__chev" src="/icons/chevron-down.svg" alt="" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {tab === 'team'
        ? allTeams.map((t, i) => (
            <Item key={t.teamId} row={teamRow(t)} stripe={i % 2 === 0} onToggle={() => toggleTeam(t)} />
          ))
        : avail.map((p, i) => (
            <Item key={p.playerId} row={playerRow(p)} stripe={i % 2 === 0} onToggle={() => togglePlayer(p)} />
          ))}
      {tab === 'player' && searching ? <p className="ss-more">{t('loading')}</p> : null}
      {tab === 'player' && loadingMore ? <p className="ss-more">{t('loading')}</p> : null}
      <div ref={sentinel} aria-hidden="true" />
    </Section>
  );

  return (
    <>
      <form className="ss-search" role="search" onSubmit={onSearch}>
        <input
          className="ss-search__input"
          type="search"
          enterKeyHint="search"
          placeholder={t('searchPlaceholder')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="ss-search__btn" aria-label={t('searchAria')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/search.svg" alt="" width={15} height={15} />
        </button>
      </form>
      {hasQuery ? (
        <>
          {allSection}
          {subscribedSections}
        </>
      ) : (
        <>
          {subscribedSections}
          {allSection}
        </>
      )}
      {showTop ? (
        <button
          type="button"
          className="ss-top"
          aria-label={t('toTop')}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      ) : null}

      {/* 정렬 선택 시트 — 네이티브 `_showPlayerSortSheet`(항목 패딩 8/14, 16px, 선택 w600) */}
      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} label={t('sortAria')}>
        <ul className="pr-setlist">
          {(['position', 'name'] as const).map((m) => (
            <li key={m}>
              <button
                type="button"
                className={`pr-setlist__item${sort === m ? ' is-on' : ''}`}
                onClick={() => {
                  setSortOpen(false);
                  changeSort(m);
                }}
              >
                {m === 'position' ? t('sortPosition') : t('sortName')}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
      <div className="nav-spacer" aria-hidden="true" />
    </>
  );
}

function Section({
  title,
  tight = false,
  children,
}: {
  title: string;
  tight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`ss-section${tight ? ' ss-section--tight' : ''}`}>
      <h2 className="ss-section-title">{title}</h2>
      {children}
    </section>
  );
}

function Item({
  row,
  stripe = false,
  onToggle,
}: {
  row: Row;
  stripe?: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations('subscriptionSettings');
  return (
    <div className={`ss-item${stripe ? ' ss-item--stripe' : ''}`}>
      {row.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ss-logo" src={row.logo} alt="" loading="lazy" />
      ) : (
        <span className="ss-logo" />
      )}
      <span className="ss-item__name">{row.name}</span>
      <button
        type="button"
        className={`ss-sub${row.subscribed ? ' ss-sub--on' : ''}`}
        disabled={row.busy}
        onClick={onToggle}
      >
        {row.subscribed ? t('subscribed') : t('subscribe')}
      </button>
    </div>
  );
}
