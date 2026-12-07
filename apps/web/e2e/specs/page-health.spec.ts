import { ROUTES } from '../support/routes';
import { expect, test } from '../support/test';

/**
 * 모든 웹뷰 라우트의 "조용한 결함" 점검 — smoke 가 못 잡는 것들:
 *  - 콘솔 error(React 경고·리소스 로드 실패 포함) / 같은 출처 4xx·5xx 응답(404 리소스)
 *  - 이름 없는 버튼·링크·입력(스크린 리더가 "버튼" 으로만 읽는다)
 *  - `alt` 속성이 아예 없는 이미지(장식이면 `alt=""` 가 맞다)
 *
 * 외부 출처 요청은 하네스가 막으므로(`support/test.ts`) 그 실패는 결함이 아니다 — 같은 출처만 본다.
 */

/** 보이는 상호작용 요소 중 접근 가능한 이름이 없는 것의 짧은 설명. */
async function unnamed(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const nameOf = (el: Element): string => {
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) {
        const t = labelledby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim();
        if (t) return t;
      }
      const aria = el.getAttribute('aria-label')?.trim();
      if (aria) return aria;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        if (el.labels && Array.from(el.labels).some((l) => l.textContent?.trim())) return 'label';
        if ((el as HTMLInputElement).placeholder) return (el as HTMLInputElement).placeholder;
      }
      const text = el.textContent?.trim();
      if (text) return text;
      if (el.querySelector('img[alt]:not([alt=""])')) return 'img-alt';
      if (el.querySelector('svg title')) return 'svg-title';
      return el.getAttribute('title')?.trim() ?? '';
    };
    for (const el of Array.from(document.querySelectorAll('button, a[href], [role="button"], [role="switch"], input:not([type="hidden"]), textarea, select'))) {
      if (!visible(el)) continue;
      if (nameOf(el) === '') {
        out.push(`${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).split(/\s+/)[0]}` : ''}`);
      }
    }
    return Array.from(new Set(out));
  });
}

for (const path of ROUTES) {
  test(`건강 ${path}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    const badResponses: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('response', (r) => {
      const u = new URL(r.url());
      if (u.hostname === '127.0.0.1' && u.port === '4300' && r.status() >= 400) badResponses.push(`${r.status()} ${u.pathname}`);
    });
    await page.goto(path);
    await page.waitForLoadState('networkidle');

    expect(badResponses, `${path} 같은 출처 4xx·5xx`).toEqual([]);
    expect(consoleErrors, `${path} 콘솔 error`).toEqual([]);
    expect(await unnamed(page), `${path} 이름 없는 상호작용 요소`).toEqual([]);
    const noAlt = await page.locator('img:not([alt])').count();
    expect(noAlt, `${path} alt 속성이 없는 img`).toBe(0);
  });
}
