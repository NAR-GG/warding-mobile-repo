'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { hasBracket, type BracketMatch, type BracketTeam, type StandingsResult } from 'warding-api';

import { collapsedRest, effectiveBracketView, groupKey } from '../lib/rules';

import { Chevron, TeamBadge } from './parts';

function Table({ result }: { result: StandingsResult }) {
  const t = useTranslations('home');
  const [expanded, setExpanded] = useState(false);
  const [main, ...others] = result.groups;
  if (!main) return <p className="hm-soon">{t('soon')}</p>;
  const { rest, restCount } = collapsedRest(result.groups);
  const groupName = (name: string): string => {
    const k = groupKey(name);
    return k === null ? name : t(k);
  };
  const label =
    rest.length === 1
      ? t('expandMore', { group: groupKey(rest[0]!.name) === null ? t('riseGroup') : groupName(rest[0]!.name), count: restCount })
      : t('expandMoreGroups', { groupCount: rest.length, count: restCount });

  const group = (g: typeof main, sub: boolean) => (
    <div key={g.name}>
      <div className={`hm-st__head${sub ? ' hm-st__head--sub' : ''}`}>
        <span className="hm-st__group">{groupName(g.name)}</span>
        <span className="hm-st__col hm-st__col--wl">{t('colWL')}</span>
        <span className="hm-st__col">{t('colSetDiff')}</span>
      </div>
      {g.rows.map((r) => (
        <div className="hm-st__row" key={`${r.rank}-${r.teamCode}`}>
          <span className="hm-st__rank">{r.rank}</span>
          <TeamBadge code={r.teamCode} imageUrl={r.imageUrl} size={26} />
          <span className="hm-st__team">
            <span className="hm-st__code">{r.teamCode}</span>
            <span className="hm-st__name">{r.teamName}</span>
          </span>
          <span className="hm-st__col hm-st__col--wl">
            {r.wins}-{r.losses}
          </span>
          <span className="hm-st__col">{r.setDiff > 0 ? `+${r.setDiff}` : r.setDiff}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="hm-st">
      {group(main, false)}
      {expanded ? others.map((g) => group(g, true)) : null}
      {rest.length > 0 ? (
        <button type="button" className="hm-st__toggle" onClick={() => setExpanded((v) => !v)}>
          {expanded ? t('collapse') : label}
          <Chevron />
        </button>
      ) : null}
    </div>
  );
}

function Team({ team, other }: { team: BracketTeam; other: BracketTeam }) {
  const lose = team.won === false || (team.gameWins !== null && other.gameWins !== null && team.gameWins < other.gameWins);
  return (
    <div className={`hm-kn__team${lose ? ' hm-kn__team--lose' : ''}`}>
      <TeamBadge code={team.teamCode ?? '?'} imageUrl={team.imageUrl} size={22} />
      <span className="hm-kn__code">{team.teamCode ?? 'TBD'}</span>
      <span className="hm-kn__score">{team.gameWins ?? ''}</span>
    </div>
  );
}

function Match({ m }: { m: BracketMatch }) {
  const t = m.scheduledTime;
  // 시각은 KST 로 보인다(웹뷰가 한국 시간대가 아닐 수 있다).
  const kst = t === null ? null : new Date(t.getTime() + 9 * 3_600_000);
  const hhmm = kst === null ? '' : `${String(kst.getUTCHours()).padStart(2, '0')}:${String(kst.getUTCMinutes()).padStart(2, '0')}`;
  const showTime = m.status === 'live' && m.teamA.gameWins === null && m.teamB.gameWins === null;
  return (
    <li className={`hm-kn__match${m.isFinal ? ' hm-kn__match--final' : ''}${m.status === 'live' ? ' hm-kn__match--live' : ''}`}>
      <Team team={m.teamA} other={m.teamB} />
      <Team team={m.teamB} other={m.teamA} />
      {showTime && hhmm ? <span className="hm-kn__time">{hhmm}</span> : null}
    </li>
  );
}

function Bracket({ result }: { result: StandingsResult }) {
  const t = useTranslations('home');
  const swiss = result.bracket?.swiss ?? [];
  const rounds = result.bracket?.rounds ?? [];
  const both = swiss.length > 0 && rounds.length > 0;
  const [chosen, setChosen] = useState<'swiss' | 'knockout'>('swiss');
  const view = effectiveBracketView(swiss.length > 0, rounds.length > 0, chosen);

  return (
    <div className="hm-st">
      <div className="hm-br__head">
        <span className="hm-br__title">{view === 'swiss' ? t('swissTitle') : t('knockoutTitle')}</span>
        <span className="hm-br__hint">{view === 'swiss' ? t('swissHint') : rounds.map((r) => r.name).join(' → ')}</span>
      </div>
      {view === 'swiss' ? (
        swiss.map((row) => {
          const out = row.status === 'ELIMINATED';
          const state = row.advanced ? t('advanced') : out ? t('eliminated') : t('active');
          return (
            <div className="hm-br__row" key={row.record + row.teamCodes.join()}>
              <span className="hm-br__record">{row.record}</span>
              <span className="hm-br__teams">
                {row.teamCodes.map((c) => (
                  <span className="hm-br__team" key={c}>
                    <TeamBadge code={c} imageUrl={row.teamImages[c] ?? null} size={22} />
                    {c}
                  </span>
                ))}
              </span>
              <span className={`hm-br__state${row.advanced ? ' hm-br__state--ok' : out ? ' hm-br__state--out' : ''}`}>
                {state}
              </span>
            </div>
          );
        })
      ) : (
        // 연결선 없이 라운드를 가로로 나열한다 — 네이티브는 트리를 그린다(알려진 차이).
        <div className="hm-kn">
          {rounds.map((r) => (
            <div className="hm-kn__round" key={r.name}>
              <span className="hm-kn__name">{r.name}</span>
              <ul className="hm-kn__list">
                {r.matches.map((m, i) => (
                  <Match key={m.matchId ?? i} m={m} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {both ? (
        <button type="button" className="hm-st__toggle" onClick={() => setChosen(view === 'swiss' ? 'knockout' : 'swiss')}>
          {view === 'swiss' ? t('showKnockout') : t('showSwiss')}
          <Chevron />
        </button>
      ) : null}
    </div>
  );
}

/** 순위표 본문 — 대진이 있으면 대진, 없으면 리그 표. 둘 다 없으면 "준비 중". */
export function StandingsBody({ result }: { result: StandingsResult | null }) {
  const t = useTranslations('home');
  if (result === null) return <p className="hm-soon">{t('soon')}</p>;
  if (hasBracket(result)) return <Bracket result={result} />;
  if (!result.supported || result.groups.length === 0) return <p className="hm-soon">{t('soon')}</p>;
  return <Table result={result} />;
}
