'use client';

import { useLayoutEffect, useRef, type ImgHTMLAttributes } from 'react';

/**
 * 네트워크 이미지가 **불러온 뒤 150ms 동안 서서히 나타나는** `<img>` — Dart `CachedNetworkImage` 의
 * `fadeInDuration: 150ms`(곡선 easeIn) 와 같다.
 *
 * 이미 캐시돼 바로 그려지는 이미지(`complete`)는 Dart 도 페이드 없이 보이므로 건드리지 않는다.
 * 불러오는 중인 것만 투명으로 두었다가 `load` 에서 켠다(실패해도 켠다 — 깨진 아이콘은 그대로 보인다).
 * 모션 줄이기 설정이면 페이드를 건너뛴다.
 */
export function FadeImg(props: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null || el.complete) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.style.opacity = '0';
    const show = () => {
      el.style.transition = 'opacity 150ms ease-in';
      el.style.opacity = '1';
    };
    el.addEventListener('load', show, { once: true });
    el.addEventListener('error', show, { once: true });
    return () => {
      el.removeEventListener('load', show);
      el.removeEventListener('error', show);
    };
  }, [props.src]);

  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} {...props} />;
}
