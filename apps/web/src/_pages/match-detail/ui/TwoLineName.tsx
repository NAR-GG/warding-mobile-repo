'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * 팀 이름 2줄 — 네이티브(Flutter `maxLines: 2` + ellipsis)와 같이 첫 줄은 단어 단위로
 * 채우고, 마지막 줄만 글자 단위로 말줄임한다. CSS `line-clamp` 는 줄바꿈을 단어에서만 해서
 * "Hanwha Life Esports" 가 "Hanwha / Life…" 로 일찍 잘린다.
 */
export function TwoLineName({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<[string, string] | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const max = el.clientWidth;
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length < 2 || ctx.measureText(text).width <= max) {
      setLines(null);
      return;
    }
    let first = words[0];
    let i = 1;
    while (i < words.length && ctx.measureText(`${first} ${words[i]}`).width <= max) {
      first = `${first} ${words[i]}`;
      i += 1;
    }
    setLines([first, words.slice(i).join(' ')]);
  }, [text]);

  if (!lines) {
    return (
      <span ref={ref} className={className}>
        {text}
      </span>
    );
  }
  return (
    <span ref={ref} className={`${className ?? ''} md-team__name--two`}>
      <span className="md-team__line">{lines[0]}</span>
      <span className="md-team__line md-team__line--last">{lines[1]}</span>
    </span>
  );
}
