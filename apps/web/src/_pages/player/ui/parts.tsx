import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { championIconUrl } from '@/shared/lib';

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
  const src = championIconUrl(url, name);
  return src === null ? (
    <span className="pl-champ-icon" style={style} aria-hidden="true" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pl-champ-icon" style={style} src={src} alt={name} loading="lazy" />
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

/** 솔랭 상대·동료 얼굴 — 사진이 없거나 못 받으면 이름 두 글자(Dart `SoloFace`, 34). */
export function SoloFace({ name, url }: { name: string; url: string | null }) {
  const label = name.startsWith('+') ? name : name.slice(0, 2).toUpperCase();
  return (
    <span className="pl-face">
      {url !== null && url !== '' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pl-face__img" src={url} alt="" loading="lazy" />
      ) : (
        <span className="pl-face__txt">{label}</span>
      )}
    </span>
  );
}

/** Material `local_fire_department_rounded` — 솔랭 응원 수 앞 아이콘. */
export function FireIcon() {
  return (
    <svg className="pl-fire" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M19.48 12.35c-1.57-4.08-7.16-4.3-5.81-10.23.1-.44-.37-.78-.75-.55C9.29 3.71 6.68 8 8.87 13.62c.18.46-.36.89-.75.59-1.81-1.37-2-3.34-1.84-4.75.06-.52-.62-.77-.91-.34C4.69 10.16 4 11.84 4 14.37c.38 5.6 5.11 7.32 6.81 7.54 2.43.31 5.06-.14 6.95-1.87 2.08-1.93 2.84-5.01 1.72-7.69zm-9.28 5.03c1.44-.35 2.18-1.39 2.38-2.31.33-1.43-.96-2.83-.09-5.09.33 1.87 3.27 3.04 3.27 5.08.08 2.53-2.66 4.7-5.56 2.32z"
      />
    </svg>
  );
}
