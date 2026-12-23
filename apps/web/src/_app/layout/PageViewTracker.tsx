'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { pageOfPath } from '@/shared/analytics';
import { ANALYTICS_EVENT, ANALYTICS_PROP, markSiteNavigation, startSiteSession, track } from '@/shared/bridge';

export function PageViewTracker() {
  const pathname = usePathname();
  const previous = useRef(pathname);
  const popped = useRef(false);
  const historyLength = useRef(0);

  useEffect(() => {
    startSiteSession();
    historyLength.current = window.history.length;
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const pushed = window.history.length > historyLength.current;
    historyLength.current = window.history.length;
    if (popped.current) markSiteNavigation('back');
    else if (pushed) markSiteNavigation('forward');
    popped.current = false;
    if (document.hidden) return;
    const page = pageOfPath(pathname);
    if (page === null) return;
    track(ANALYTICS_EVENT.pageView, { [ANALYTICS_PROP.locationPage]: page });
  }, [pathname]);

  return null;
}
