'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { pageOfPath } from '@/shared/analytics';
import { ANALYTICS_EVENT, ANALYTICS_PROP, track } from '@/shared/bridge';

export function PageViewTracker() {
  const pathname = usePathname();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (document.hidden) return;
    const page = pageOfPath(pathname);
    if (page === null) return;
    track(ANALYTICS_EVENT.pageView, { [ANALYTICS_PROP.locationPage]: page });
  }, [pathname]);

  return null;
}
