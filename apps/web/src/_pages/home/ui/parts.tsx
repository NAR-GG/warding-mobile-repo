import type { ReactNode } from 'react';

import { WebLink } from '@/shared/ui';

/**
 * 섹션 머리 — Flutter `home_section_header.dart`. 제목 17/w700 + 부제 13, 오른쪽
 * "전체 보기" 링크(14, 꺾쇠).
 */
export function SectionHeader({
  title,
  subtitle,
  trailing,
  href,
}: {
  title: string;
  subtitle?: string | null;
  trailing?: string;
  href?: string;
}) {
  return (
    <div className="hm-head">
      <h2 className="hm-head__title">
        {title}
        {subtitle ? <span className="hm-head__sub">{subtitle}</span> : null}
      </h2>
      {trailing && href ? (
        <WebLink className="hm-head__more" href={href}>
          {trailing}
          <Chevron />
        </WebLink>
      ) : null}
    </div>
  );
}

/** 목록 상자 — Dart `HomeListBox`. 항목 사이에 가는 선. 비면 그리지 않는다. */
export function ListBox({ children }: { children: ReactNode[] }) {
  if (children.length === 0) return null;
  return <ul className="hm-box">{children}</ul>;
}

export function Chevron() {
  return (
    <svg className="hm-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 팀 코드 배지 — 로고 이미지가 있으면 로고, 없으면 코드 글자. Dart `TeamCodeBadge` 의 폴백과 같다. */
export function TeamBadge({ code, imageUrl, size }: { code: string; imageUrl?: string | null; size: number }) {
  const style = { width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` };
  return imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="hm-badge" style={style} src={imageUrl} alt="" loading="lazy" />
  ) : (
    <span className="hm-badge hm-badge--text" style={style}>
      {code.slice(0, 3)}
    </span>
  );
}
