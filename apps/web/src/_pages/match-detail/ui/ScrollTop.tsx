'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { animateScrollTo, easeInOut } from '../lib/scroll';

/** '맨 위로' 버튼 — 네이티브 `ScrollToTopButton`(300 이상 내려가야 나타나고 300ms easeInOut 으로 올라간다). */
export function ScrollTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 300);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const t = useTranslations('common');

  return (
    <button
      type="button"
      aria-label={t('toTop')}
      className={`md-top${show ? ' is-on' : ''}`}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      onClick={() => animateScrollTo(0, 300, easeInOut)}
    >
      <img src="/icons/arrow-up.svg" alt="" />
    </button>
  );
}
