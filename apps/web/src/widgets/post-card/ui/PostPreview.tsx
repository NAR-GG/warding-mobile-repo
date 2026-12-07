'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * 글 미리보기 두 줄.
 *
 * **둘째 줄이 줄바꿈 문자(`\n`)에서 끝나면 말줄임표를 그리지 않는다.** Flutter `Text` 는
 * 마지막 줄이 강제 개행으로 끝나면 `overflow: ellipsis` 를 그리지 않는데,
 * `-webkit-line-clamp` 는 항상 `…` 를 붙인다. 서버 `bodyPreview` 는 문단 사이에 `\n` 을
 * 넣어 와서("…종료합니다.\n지난 1년간…") 웹만 "종료합니다.…" 처럼 점이 늘어났다
 * (시뮬레이터 비교 2026-11-24).
 *
 * 줄이 어디서 꺾이는지는 글꼴·폭이 정하므로 **그려 본 뒤에** 안다 — 문자별
 * `Range` 로 셋째 줄이 시작하는 글자를 찾아, 그 앞이 개행이었는지 본다. 서버 렌더에서는
 * 기본(말줄임표 있음)으로 나가고, 하이드레이션 직후 보정된다.
 */
export function PostPreview({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [hardBreak, setHardBreak] = useState(false);

  useLayoutEffect(() => {
    const node = ref.current?.firstChild;
    if (node === null || node === undefined || node.nodeType !== Node.TEXT_NODE) return;

    const str = node.textContent ?? '';
    // 개행이 없으면 둘째 줄이 개행에서 끝날 수 없다 — 측정할 필요가 없다.
    if (!str.includes('\n')) return;

    const range = document.createRange();
    let line = 0;
    let lastTop = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < str.length; i += 1) {
      if (/\s/.test(str[i]!)) continue;

      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (rect === undefined || rect.height === 0) continue;

      if (Math.abs(rect.top - lastTop) > 2) {
        line += 1;
        lastTop = rect.top;

        if (line === 3) {
          // 셋째 줄 첫 글자 앞의 공백에 개행이 있으면 둘째 줄은 강제 개행으로 끝난 것이다.
          let j = i - 1;
          while (j >= 0 && /\s/.test(str[j]!)) j -= 1;
          setHardBreak(str.slice(j + 1, i).includes('\n'));
          return;
        }
      }
    }
  }, [text]);

  return (
    <p
      ref={ref}
      className={
        hardBreak
          ? 'post-item__preview post-item__preview--hard'
          : 'post-item__preview'
      }
    >
      {text}
    </p>
  );
}
