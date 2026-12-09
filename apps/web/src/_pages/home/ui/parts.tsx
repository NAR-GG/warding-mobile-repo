import type { ReactNode } from 'react';

import { WebLink } from '@/shared/web-link';

import { TabLink, type NativeTab } from './TabLink';

/**
 * 섹션 머리 — Flutter `home_section_header.dart`. 제목 17/w700 + 부제 13, 오른쪽
 * "전체 보기" 링크(14, 꺾쇠).
 *
 * 오른쪽 링크는 웹 화면(`href`)이거나 네이티브 **탭 전환**(`tab`)이다 — 일정·커뮤니티처럼
 * 하단 탭인 곳은 탭을 갈아끼워야 하단 네비가 맞는다.
 */
export function SectionHeader({
  title,
  subtitle,
  trailing,
  href,
  tab,
}: {
  title: string;
  subtitle?: string | null;
  trailing?: string;
  href?: string;
  tab?: NativeTab;
}) {
  return (
    <div className="hm-head">
      <h2 className="hm-head__title">
        {title}
        {subtitle ? <span className="hm-head__sub">{subtitle}</span> : null}
      </h2>
      {trailing && tab ? (
        <TabLink tab={tab} className="hm-head__more">
          {trailing}
          <Chevron />
        </TabLink>
      ) : trailing && href ? (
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

export { TeamBadge } from './TeamBadge';
