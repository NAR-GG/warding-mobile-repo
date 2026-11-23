import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { winLossParts } from '../lib/format';

/** 챔피언 아이콘. 서버 URL 이 없으면 빈 네모(Dart `ChampionIcon` 의 placeholder). */
export function ChampionIcon({
  name,
  url,
  size,
}: {
  name: string;
  url: string | null;
  size: number;
}) {
  const style = { width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` };
  return url === null || url === '' ? (
    <span className="pl-champ-icon" style={style} aria-hidden="true" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pl-champ-icon" style={style} src={url} alt={name} loading="lazy" />
  );
}

/** 팀 로고. 없으면 팀 코드 글자(Dart `TeamCodeBadge` 의 대체). */
export function TeamLogo({
  code,
  url,
  size,
}: {
  code: string;
  url: string | null;
  size: number;
}) {
  const style = { width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` };
  return url === null || url === '' ? (
    <span className="pl-team-logo pl-team-logo--text" style={style} aria-hidden="true">
      {code.slice(0, 3)}
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pl-team-logo" style={style} src={url} alt="" loading="lazy" />
  );
}

/** 섹션 제목. */
export function SectionTitle({ title, sub }: { title: string; sub?: string | undefined }) {
  return (
    <div className="pl-section">
      <h2 className="pl-section__title">{title}</h2>
      {sub !== undefined ? <span className="pl-section__sub">{sub}</span> : null}
    </div>
  );
}

/** 승/패 줄 — 왼쪽 띠가 승패 색이다(Dart `PlayerResultRow`). */
export function ResultRow({
  win,
  first,
  children,
}: {
  win: boolean;
  first: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`pl-result${win ? ' pl-result--win' : ''}${first ? ' pl-result--first' : ''}`}>
      {children}
    </div>
  );
}

/** `k / d / a` — 데스만 빨갛다(Dart `kdaSpan`). */
export function Kda({ k, d, a }: { k: number; d: number; a: number }) {
  return (
    <>
      {k} / <span className="pl-red">{d}</span> / {a}
    </>
  );
}

/** `3승 2패` — 승 부분만 색을 입힌다. 둘 다 0 이면 `—`(Dart `WinLossText`). */
export function WinLoss({ wins, losses }: { wins: number; losses: number }) {
  const t = useTranslations('player');
  const p = winLossParts(wins, losses, t);
  if (p === null) return <span className="pl-dim">—</span>;
  return (
    <>
      <span className="pl-win">{p.win}</span>
      {p.rest}
    </>
  );
}
