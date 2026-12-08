'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { hasBracket, type BracketMatch, type BracketRound, type BracketTeam, type StandingsResult } from 'warding-api';

import { timeKeyAt, useUtcOffset } from '@/shared/lib';

import { collapsedRest, effectiveBracketView, groupLabel } from '../lib/rules';

import { Chevron, TeamBadge } from './parts';

function Table({ result }: { result: StandingsResult }) {
  const t = useTranslations('home');
  const [expanded, setExpanded] = useState(false);
  const [main, ...others] = result.groups;
  if (!main) return <p className="hm-soon">{t('soon')}</p>;
  const { rest, restCount } = collapsedRest(result.groups);
  const groupName = (name: string): string => {
    const l = groupLabel(name);
    if (l === null) return '';
    if ('key' in l) return t(l.key);
    if ('symbol' in l) return `${t('stageGroup')} ${l.symbol}`;
    return l.text;
  };
  const label =
    rest.length === 1
      ? t('expandMore', { group: groupLabel(rest[0]!.name) === null ? t('riseGroup') : groupName(rest[0]!.name), count: restCount })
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

/* 토너먼트 대진 치수 — Dart `_WorldsKnockout`(home_standings_section.dart) 상수. 375 기준 px 이고
   배치는 전부 `calc(n * var(--scale))` 로 옮긴다. */
const KN_COL = 168;
const KN_GAP = 28;
const KN_NODE = 72;
const KN_HEAD = 24;
const KN_FIRST_GAP = 12;

/** 라운드 i, 매치 j 카드의 세로 중심선 — 표준 토너먼트 간격 공식(2^i 배). Dart `centerY`. */
function centerY(round: number, match: number): number {
  const spacing = KN_FIRST_GAP * 2 ** round;
  const period = KN_NODE + spacing;
  return KN_HEAD + period / 2 + match * period;
}

const px = (n: number): string => `calc(${n} * var(--scale))`;

function KnTeam({ team, time, live }: { team: BracketTeam; time: string | null; live: boolean }) {
  const lost = team.won === false;
  const tbd = team.teamCode === null;
  return (
    <div className="hm-kn__team">
      {tbd ? null : <TeamBadge code={team.teamCode ?? ''} fallbackImageUrl={team.imageUrl} size={20} />}
      <span className={`hm-kn__code${lost ? ' hm-kn__code--lost' : ''}`}>{team.teamCode ?? 'TBD'}</span>
      {time !== null ? (
        <span className="hm-kn__time">{time}</span>
      ) : live ? (
        <span className="hm-kn__score hm-kn__score--live">{team.gameWins ?? 0}</span>
      ) : team.gameWins !== null ? (
        <span className={`hm-kn__score${team.won === true ? ' hm-kn__score--win' : ''}`}>{team.gameWins}</span>
      ) : null}
    </div>
  );
}

function KnNode({ m }: { m: BracketMatch }) {
  const today = m.status === 'live';
  const t = m.scheduledTime;
  // 시각은 기기 시간대로 보인다(쿠키 오프셋 — SSR 과 같은 문자열).
  const utcOffset = useUtcOffset();
  const hhmm = t === null ? '' : timeKeyAt(t, utcOffset);
  const noScore = m.teamA.gameWins === null && m.teamB.gameWins === null;
  const time = today && noScore && hhmm !== '' ? hhmm : null;
  const live = today && time === null;
  const card = (
    <div className={`hm-kn__card${today ? ' hm-kn__card--today' : m.isFinal ? ' hm-kn__card--final' : ''}`}>
      <KnTeam team={m.teamA} time={time} live={live} />
      <div className="hm-kn__sep" />
      <KnTeam team={m.teamB} time={null} live={live} />
    </div>
  );
  if (today) return <div className="hm-kn__ring hm-kn__ring--today">{card}</div>;
  if (m.isFinal) return <div className="hm-kn__ring hm-kn__ring--final">{card}</div>;
  return card;
}

/** 토너먼트 대진 — Dart `_WorldsKnockout`: 라운드 열 + 중간 높이 배치 + L자 연결선, 가로 스크롤. */
function Knockout({ rounds }: { rounds: BracketRound[] }) {
  if (rounds.length === 0) return null;
  const first = rounds[0]!.matches.length;
  const totalW = rounds.length * KN_COL + (rounds.length - 1) * KN_GAP;
  const totalH = KN_HEAD + first * KN_NODE + (first - 1) * KN_FIRST_GAP + 16;
  const lines: string[] = [];
  for (let ri = 0; ri < rounds.length - 1; ri++) {
    rounds[ri]!.matches.forEach((_, mi) => {
      const x1 = ri * (KN_COL + KN_GAP) + KN_COL;
      const x2 = x1 + KN_GAP;
      const y1 = centerY(ri, mi);
      const y2 = centerY(ri + 1, Math.floor(mi / 2));
      const mid = (x1 + x2) / 2;
      lines.push(`M${x1} ${y1}L${mid} ${y1}L${mid} ${y2}L${x2} ${y2}`);
    });
  }
  return (
    <div className="hm-kn">
      <div className="hm-kn__stage" style={{ width: px(totalW), height: px(totalH) }}>
        <svg className="hm-kn__lines" viewBox={`0 0 ${totalW} ${totalH}`} style={{ width: px(totalW), height: px(totalH) }} aria-hidden="true">
          {lines.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="var(--color-nar-line2)" strokeWidth={1.2} />
          ))}
        </svg>
        {rounds.map((r, ri) => (
          <div key={r.name + ri}>
            <span className="hm-kn__name" style={{ left: px(ri * (KN_COL + KN_GAP)), width: px(KN_COL), height: px(KN_HEAD) }}>
              {r.name}
            </span>
            {r.matches.map((m, mi) => (
              <div
                key={m.matchId ?? mi}
                className="hm-kn__node"
                style={{ left: px(ri * (KN_COL + KN_GAP)), top: px(centerY(ri, mi) - KN_NODE / 2), width: px(KN_COL), height: px(KN_NODE) }}
              >
                <KnNode m={m} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Bracket({ result }: { result: StandingsResult }) {
  const t = useTranslations('home');
  const swiss = result.bracket?.swiss ?? [];
  const rounds = result.bracket?.rounds ?? [];
  const both = swiss.length > 0 && rounds.length > 0;
  const [chosen, setChosen] = useState<'swiss' | 'knockout'>('swiss');
  const view = effectiveBracketView(swiss.length > 0, rounds.length > 0, chosen);
  // 녹아웃 힌트 — 첫 라운드와 마지막 라운드 이름을 잇는다("8강 → 결승"). Dart `_knockoutHint`.
  const names = rounds.map((r) => r.name.trim()).filter((n) => n !== '');
  const knockoutHint = names.length === 0 ? '' : names.length === 1 ? names[0]! : `${names[0]} → ${names[names.length - 1]}`;

  return (
    <div className="hm-st">
      <div className="hm-br__head">
        <span className="hm-br__title">{view === 'swiss' ? t('swissTitle') : t('knockoutTitle')}</span>
        <span className="hm-br__hint">{view === 'swiss' ? t('swissHint') : knockoutHint}</span>
      </div>
      {view === 'swiss' ? (
        swiss.map((row) => {
          const out = row.status === 'ELIMINATED';
          const active = !row.advanced && !out;
          const state = row.advanced ? t('advanced') : out ? t('eliminated') : t('active');
          return (
            <div className="hm-br__row" key={row.record + row.teamCodes.join()}>
              <span className={`hm-br__record${row.advanced ? ' hm-br__record--ok' : active ? ' hm-br__record--active' : ''}`}>{row.record}</span>
              <span className="hm-br__teams">
                {row.teamCodes.map((c) => (
                  <span className={`hm-br__team${row.advanced || active ? '' : ' hm-br__team--out'}`} key={c}>
                    <TeamBadge code={c} fallbackImageUrl={row.teamImages[c] ?? null} size={26} />
                  </span>
                ))}
              </span>
              <span className={`hm-br__state${row.advanced ? ' hm-br__state--ok' : ''}`}>{state}</span>
            </div>
          );
        })
      ) : (
        <Knockout rounds={rounds} />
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
