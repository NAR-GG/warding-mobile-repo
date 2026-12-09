'use client';

import { useLayoutEffect, useRef, type ImgHTMLAttributes } from 'react';

/**
 * 네트워크 이미지 페이드인 — Flutter `CachedNetworkImage` 의 `fadeInDuration`/`fadeInCurve`.
 *
 * - 마이페이지 아바타·팀 뱃지·프로필 편집 로고는 `fadeInDuration: 150ms`, 공지 본문 이미지·응원 광고
 *   배너는 기본값 **500ms** 다. 곡선은 `cached_network_image` 기본 `Curves.easeIn`(= `ease-in`).
 * - 네이티브는 메모리 캐시에서 **동기로** 그려지면 페이드를 건너뛴다. 웹도 하이드레이션 때 이미
 *   `complete` 면 그대로 둔다(서버가 그린 이미지가 깜빡이지 않게 기본은 보이는 상태다).
 * - `fallbackSrc`(`errorWidget` 가 대체 이미지일 때) · `hideOnError`(`SizedBox.shrink`) 로 로드 실패를 처리한다.
 * - `blob:`·`data:`(직접 고른 로컬 파일, 네이티브 `Image.file`)는 페이드하지 않는다.
 */
export function FadeImg({
  ms = 150,
  fallbackSrc,
  hideOnError = false,
  className,
  style,
  alt = '',
  src,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & {
  /** 페이드인 시간(ms). */
  ms?: number;
  fallbackSrc?: string;
  hideOnError?: boolean;
}) {
  const ref = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null || typeof src !== 'string' || /^(blob|data):/.test(src)) return;
    let fell = false;
    const onError = () => {
      el.classList.remove('fade-img--wait');
      if (fallbackSrc !== undefined && !fell && el.getAttribute('src') !== fallbackSrc) {
        fell = true;
        el.setAttribute('src', fallbackSrc);
      } else if (hideOnError) {
        el.style.display = 'none';
      }
    };
    if (el.complete) {
      // 이미 그려졌다(캐시·서버 렌더) — 페이드 없이 둔다. 깨진 이미지면 실패 처리.
      if (el.naturalWidth === 0 && src !== '') onError();
      return;
    }
    el.classList.add('fade-img--wait');
    const onLoad = () => {
      // 한 프레임 뒤에 클래스를 떼야 0 → 1 전환이 걸린다.
      requestAnimationFrame(() => el.classList.remove('fade-img--wait'));
    };
    el.addEventListener('load', onLoad, { once: true });
    el.addEventListener('error', onError, { once: true });
    return () => {
      el.removeEventListener('load', onLoad);
      el.removeEventListener('error', onError);
    };
  }, [src, fallbackSrc, hideOnError]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      className={className === undefined ? 'fade-img' : `${className} fade-img`}
      style={{ ['--fade-ms' as string]: `${ms}ms`, ...style }}
      {...rest}
    />
  );
}
