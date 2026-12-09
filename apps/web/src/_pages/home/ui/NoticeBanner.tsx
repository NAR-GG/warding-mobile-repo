'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { WebLink } from '@/shared/web-link';

import { DISMISSED_NOTICE_KEY, parseDismissed, pickBannerNotice } from '../lib/rules';

/**
 * 공지 배너 — Flutter `NarBanner` + `NoticeBannerViewModel`. 누르면 공지 상세, ✕ 는
 * 그 공지를 닫는다.
 *
 * **닫은 목록은 이 웹뷰의 localStorage 에 둔다.** 네이티브는 앱 저장소의
 * `dismissed_notice_ids` 라 두 곳이 서로 모른다 — 홈이 웹으로 오면 그쪽이 기준이 되고,
 * 네이티브 일정 화면 배너와는 닫힘 상태가 따로 논다(알려진 차이).
 *
 * 저장소를 못 읽으면(차단·시크릿) 빈 집합으로 본다 — 배너를 한 번 더 보이는 쪽이 안전하다.
 * 서버 렌더에서는 닫힘을 모르므로 **처음엔 숨기고** 읽은 뒤에 보인다(이미 닫은 배너가 한
 * 프레임 보였다 사라지는 것보다 낫다 — Dart 주석과 같은 이유).
 */
export function NoticeBanner({ notices }: { notices: { id: number; title: string }[] }) {
  const t = useTranslations('home');
  const [dismissed, setDismissed] = useState<Set<number> | null>(null);

  useEffect(() => {
    let saved = new Set<number>();
    try {
      saved = parseDismissed(localStorage.getItem(DISMISSED_NOTICE_KEY));
    } catch {
      /* 저장소를 못 읽으면 빈 집합 */
    }
    setDismissed((prev) => new Set([...saved, ...(prev ?? [])]));
  }, []);

  const notice = dismissed === null ? null : pickBannerNotice(notices, dismissed);
  if (notice === null) return null;

  const dismiss = () => {
    setDismissed((prev) => new Set([...(prev ?? []), notice.id]));
    try {
      const next = parseDismissed(localStorage.getItem(DISMISSED_NOTICE_KEY));
      next.add(notice.id);
      localStorage.setItem(DISMISSED_NOTICE_KEY, JSON.stringify([...next]));
    } catch {
      /* 못 써도 이번 세션에서는 숨겨진 상태다 */
    }
  };

  return (
    <div className="hm-banner">
      <WebLink className="hm-banner__link" href={`/notice/${notice.id}`}>
        <span className="hm-banner__icon" aria-hidden="true">📢</span>
        <span className="hm-banner__text">{notice.title}</span>
      </WebLink>
      <button type="button" className="hm-banner__close" onClick={dismiss} aria-label={t('noticeClose')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </button>
    </div>
  );
}
