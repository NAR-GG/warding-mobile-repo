'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  hasMorePlayers,
  sortPlayers,
  type PlayerSubscription,
  type PlayerSubscriptionPage,
  type TeamSubscription,
} from 'warding-api';

import { requestNavigate } from '@/shared/bridge';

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
  const [sort, setSort] = useState<SortMode>('position');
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
      <Section title="구독중인 팀">
        {subTeams.map((t) => (
          <Item key={t.teamId} row={teamRow(t)} onToggle={() => toggleTeam(t)} />
        ))}
      </Section>
      <Section title="구독중인 선수">
        {subPlayers.map((p) => (
          <Item key={p.playerId} row={playerRow(p)} onToggle={() => togglePlayer(p)} />
        ))}
      </Section>
    </>
  );

  const allSection = (
    <Section title="전체 목록">
      <div className="ss-tabbar">
        <div className="activity-tabs ss-tabs" role="tablist">
          {(['team', 'player'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`activity-tab${tab === t ? ' activity-tab--on' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'team' ? '팀' : '선수'}
            </button>
          ))}
        </div>
        {tab === 'player' ? (
          <select
            className="ss-sort"
            aria-label="선수 정렬"
            value={sort}
            onChange={(e) => changeSort(e.target.value === 'name' ? 'name' : 'position')}
          >
            <option value="position">포지션순</option>
            <option value="name">이름순</option>
          </select>
        ) : null}
      </div>
      {tab === 'team'
        ? allTeams.map((t) => <Item key={t.teamId} row={teamRow(t)} onToggle={() => toggleTeam(t)} />)
        : avail.map((p) => (
            <Item key={p.playerId} row={playerRow(p)} onToggle={() => togglePlayer(p)} />
          ))}
      {tab === 'player' && searching ? <p className="ss-more">불러오는 중…</p> : null}
      {tab === 'player' && loadingMore ? <p className="ss-more">불러오는 중…</p> : null}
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
          placeholder="팀 또는 선수 검색.."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="ss-search__btn" aria-label="검색">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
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
          aria-label="맨 위로"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      ) : null}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ss-section">
      <h2 className="ss-section-title">{title}</h2>
      {children}
    </section>
  );
}

function Item({ row, onToggle }: { row: Row; onToggle: () => void }) {
  return (
    <div className="ss-item">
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
        {row.subscribed ? '구독중' : '구독'}
      </button>
    </div>
  );
}
