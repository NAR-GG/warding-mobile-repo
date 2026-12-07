'use client';

import { createContext, useContext, type ReactNode } from 'react';

/** 팀 코드(대문자) → 로고 URL. Dart `TeamLogoDirectory` — 코드만 내려오는 자리(한줄평·솔랭)가 쓴다. */
const TeamLogosContext = createContext<Record<string, string>>({});

export function TeamLogosProvider({ logos, children }: { logos: Record<string, string>; children: ReactNode }) {
  return <TeamLogosContext.Provider value={logos}>{children}</TeamLogosContext.Provider>;
}

/**
 * 팀 로고 원형 배지 — Dart `TeamCodeBadge`. 어두운 원(`narDark500`) 안에 로고를 12% 여백으로 그리고,
 * 로고를 못 구했으면 **빈 원만** 둔다(글자로 메우지 않는다). 응답이 준 `imageUrl` 이 먼저이고,
 * 없으면 팀 코드로 사전(`TeamLogosProvider`)에서 찾는다.
 */
export function TeamBadge({
  code,
  imageUrl,
  fallbackImageUrl,
  emptyImageUrl,
  size,
}: {
  code: string;
  imageUrl?: string | null;
  /** 사전에 팀이 없을 때만 쓴다(Dart `fallbackImageUrl`) — 프로팀은 사전 값이 이긴다. */
  fallbackImageUrl?: string | null;
  emptyImageUrl?: string;
  size: number;
}) {
  const logos = useContext(TeamLogosContext);
  // 응답 로고가 `http://` 로 오는 경우가 있다 — https 웹뷰에서 혼합 콘텐츠로 막히므로 올린다.
  const raw = imageUrl || logos[code.toUpperCase()] || fallbackImageUrl || null;
  const url = raw === null ? null : raw.replace(/^http:\/\//, 'https://');
  const bare = url === null && emptyImageUrl !== undefined;
  const shown = bare ? emptyImageUrl : url;
  const px = `calc(${size} * var(--scale))`;
  return (
    // 퍼센트 padding 은 **부모 폭** 기준이라 쓸 수 없다 — 크기의 12% 를 직접 계산한다.
    <span
      className="hm-badge"
      style={{ width: px, height: px, padding: bare ? 0 : `calc(${size * 0.12} * var(--scale))` }}
      aria-hidden="true"
    >
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="" loading="lazy" />
      ) : null}
    </span>
  );
}
