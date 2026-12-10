'use client';

import { useEffect, useRef, useState } from 'react';

const DESKTOP = '(min-width: 861px)';
const LOCK_MS = 1000;
const SWIPE_PX = 40;
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';
const ACTIVATABLE = 'button, a, summary, [role="button"]';

export function Pager({ labels }: { labels: string[] }) {
  const [active, setActive] = useState(0);
  const goRef = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const root = document.documentElement;
    const lp = document.querySelector<HTMLElement>('.lp');
    const track = document.querySelector<HTMLElement>('.lp-track');
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.lp-sec'));
    if (!lp || !track) return;
    const mq = window.matchMedia(DESKTOP);
    let index = 0;
    let lockedUntil = 0;
    let touchY = 0;

    const show = (i: number) => {
      index = i;
      setActive(i);
      lp.dataset.tone = sections[i].dataset.tone ?? 'light';
      sections[i].classList.add('is-in');
    };

    const go = (i: number) => {
      const next = Math.max(0, Math.min(sections.length - 1, i));
      if (!mq.matches) {
        sections[next].scrollIntoView({ behavior: 'smooth' });
        return;
      }
      if (next === index) return;
      track.style.setProperty('--i', String(next));
      show(next);
    };
    goRef.current = go;

    const step = (dir: number) => {
      const now = performance.now();
      if (now < lockedUntil) return;
      const next = index + dir;
      if (next < 0 || next >= sections.length) return;
      lockedUntil = now + LOCK_MS;
      go(next);
    };

    const visibleIndex = () => {
      const i = sections.findIndex((s) => s.getBoundingClientRect().bottom > window.innerHeight / 2);
      return i < 0 ? sections.length - 1 : i;
    };

    const applyMode = () => {
      if (mq.matches) {
        const current = root.classList.contains('lp-paged') ? index : visibleIndex();
        root.classList.add('lp-paged');
        window.scrollTo(0, 0);
        track.style.setProperty('--i', String(current));
        show(current);
      } else {
        root.classList.remove('lp-paged');
        track.style.removeProperty('--i');
        sections[index].scrollIntoView({ behavior: 'instant' });
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!mq.matches || e.ctrlKey || (e.target as HTMLElement).closest(EDITABLE)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 1) return;
      step(e.deltaY > 0 ? 1 : -1);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!mq.matches || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest(EDITABLE) || (e.key === ' ' && target.closest(ACTIVATABLE))) return;
      const down = ['ArrowDown', 'PageDown', ' '];
      const up = ['ArrowUp', 'PageUp'];
      if (down.includes(e.key)) step(1);
      else if (up.includes(e.key)) step(-1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(sections.length - 1);
      else return;
      e.preventDefault();
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!mq.matches) return;
      const dy = touchY - e.changedTouches[0].clientY;
      if (Math.abs(dy) > SWIPE_PX) step(dy > 0 ? 1 : -1);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const i = sections.findIndex((s) => `#${s.id}` === a.getAttribute('href'));
      if (i < 0) return;
      e.preventDefault();
      go(i);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (mq.matches) return;
        for (const e of entries) {
          if (e.isIntersecting) show(sections.indexOf(e.target as HTMLElement));
        }
      },
      { threshold: 0.55 },
    );
    sections.forEach((s) => io.observe(s));

    applyMode();
    show(0);
    mq.addEventListener('change', applyMode);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    lp.addEventListener('click', onClick);

    return () => {
      io.disconnect();
      root.classList.remove('lp-paged');
      mq.removeEventListener('change', applyMode);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      lp.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <nav className="lp-nav" aria-label="섹션 이동">
      <ul className="lp-dots">
        {labels.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              aria-label={label}
              aria-current={i === active}
              className={i === active ? 'lp-dot is-active' : 'lp-dot'}
              onClick={() => goRef.current(i)}
            />
          </li>
        ))}
      </ul>
      <ul className="lp-menu">
        {labels.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              className={i === active ? 'lp-menu__item is-active' : 'lp-menu__item'}
              onClick={() => goRef.current(i)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
