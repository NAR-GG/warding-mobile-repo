'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { isInWebView } from '@/shared/bridge';
import { UTC_OFFSET_COOKIE, stripLocalePrefix } from '@/shared/lib';

/** 네이티브 하단 네비의 탭(`app_bottom_nav.dart` `_items`)과 같은 순서·경로다. */
const TABS = [
  { key: 'home', href: '/home', icon: '/icons/home.svg' },
  { key: 'schedule', href: '/schedule', icon: '/icons/mypage/calendar-event.svg' },
  { key: 'myPlayer', href: '/my-player', icon: '/icons/heart-empty.svg' },
  { key: 'community', href: '/community', icon: '/icons/message-circle-heart.svg' },
  { key: 'mypage', href: '/mypage', icon: '/icons/user.svg' },
] as const;

/**
 * 브라우저용 하단 네비. 앱 웹뷰에서는 네이티브가 네비를 그리므로 **브리지가 없을 때만** 보인다.
 *
 * 탭 화면(위 경로)에서만 뜬다 — 네이티브도 상세 화면에는 네비가 없다. 바닥 여백(`--nav-clear`)은 `NavClearProvider` 가
 * 탭 경로에서 이미 잡아 주므로 여기서 따로 계산하지 않는다. 브리지 유무는 마운트 뒤에 정한다(SSR 은 브리지를 모른다).
 */
export function BrowserNav() {
  const pathname = stripLocalePrefix(usePathname());
  const t = useTranslations('browserNav');
  const [show, setShow] = useState(false);
  const [compact, setCompact] = useState(false);
  // 브리지가 없고, 앱이 심는 쿠키(`warding_utc_offset`)도 없을 때만 브라우저로 본다 — 앱에서 브리지 등록이 늦어도 네비가 겹쳐 뜨지 않게 한다.
  useEffect(() => setShow(!isInWebView() && !document.cookie.split('; ').some((c) => c.startsWith(`${UTC_OFFSET_COOKIE}=`))), []);

  // 네이티브 `BottomNavShrinkController` 와 같은 규칙 — 같은 방향으로 12px 쌓이면 뒤집고, 맨 위면 원래 크기로 돌아간다.
  useEffect(() => {
    if (!show) return;
    let last = window.scrollY;
    let acc = 0;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 0) {
        acc = 0;
        setCompact(false);
      } else {
        const d = y - last;
        acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
        if (acc >= 12) setCompact(true);
        else if (acc <= -12) setCompact(false);
      }
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [show]);

  if (!show || !TABS.some((tab) => tab.href === pathname)) return null;
  return (
    <nav className="bn" aria-label={t('label')} data-compact={compact ? '' : undefined}>
      {TABS.map((tab) => {
        const active = tab.href === pathname;
        return (
          <Link key={tab.key} href={tab.href} className={active ? 'bn__item bn__item--on' : 'bn__item'} aria-current={active ? 'page' : undefined}>
            <span className={tab.key === 'myPlayer' ? 'bn__ico bn__ico--fit' : 'bn__ico'} style={{ maskImage: `url(${tab.icon})`, WebkitMaskImage: `url(${tab.icon})` }} aria-hidden />
            <span className="bn__text" aria-hidden={!active}>
              <span className="bn__label">{t(tab.key)}</span>
            </span>
            {active ? null : <span className="sr-only">{t(tab.key)}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
