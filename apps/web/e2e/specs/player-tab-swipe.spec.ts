import type { Page } from '@playwright/test';

import { expect, test } from '../support/test';

// 선수 페이지 탭 — 좌우 스와이프(`useTabSwipe`)와 슬라이드(`TabSlide`).
// 훅이 `touchstart/move/end` 의 `touches`·`changedTouches`·`target` 만 읽어서, 브라우저마다 생성자가 다른
// `TouchEvent` 대신 일반 `Event` 에 그 속성을 얹어 쏜다(chromium·webkit 둘 다 같은 경로).
async function swipe(
  page: Page,
  { from, to, target = 'body', steps = 6, ms = 120 }: { from: [number, number]; to: [number, number]; target?: string; steps?: number; ms?: number },
) {
  await page.evaluate(
    async ({ from, to, target, steps, ms }) => {
      const el = document.querySelector(target) ?? document.body;
      const fire = (type: string, x: number, y: number) => {
        const t = { clientX: x, clientY: y, target: el };
        const e = new Event(type, { bubbles: true, cancelable: true });
        const list = type === 'touchend' ? [] : [t];
        Object.defineProperty(e, 'touches', { value: list });
        Object.defineProperty(e, 'changedTouches', { value: [t] });
        el.dispatchEvent(e);
      };
      fire('touchstart', from[0], from[1]);
      for (let i = 1; i <= steps; i++) {
        await new Promise((r) => setTimeout(r, ms / steps));
        fire('touchmove', from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
      }
      fire('touchend', to[0], to[1]);
    },
    { from, to, target, steps, ms },
  );
}

const LEFT = { from: [300, 400], to: [100, 405] } as const; // 왼쪽으로 민다 → 다음 탭
const RIGHT = { from: [100, 400], to: [300, 405] } as const; // 오른쪽으로 민다 → 이전 탭

test.describe('선수 페이지 탭 스와이프', () => {
  test('왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
    await swipe(page, { from: [...LEFT.from], to: [...LEFT.to] });
    await expect(page).toHaveURL(/tab=schedule/);
    await expect(page.getByRole('tab', { name: '일정' })).toHaveAttribute('aria-selected', 'true');
    await swipe(page, { from: [...RIGHT.from], to: [...RIGHT.to] });
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
  });

  test('양 끝에서는 넘어가지 않는다(첫 탭에서 오른쪽, 마지막 탭에서 왼쪽)', async ({ page }) => {
    await page.goto('/player/339');
    await swipe(page, { from: [...RIGHT.from], to: [...RIGHT.to] });
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
    expect(page.url()).not.toMatch(/tab=/);

    await page.goto('/player/339?tab=cheer');
    await expect(page.getByRole('tab', { name: '응원' })).toHaveAttribute('aria-selected', 'true');
    await swipe(page, { from: [...LEFT.from], to: [...LEFT.to] });
    await expect(page.getByRole('tab', { name: '응원' })).toHaveAttribute('aria-selected', 'true');
  });

  test('스침(짧고 느린 이동)·세로에 가까운 이동은 무시한다', async ({ page }) => {
    await page.goto('/player/339');
    await swipe(page, { from: [200, 400], to: [180, 400], ms: 600 }); // 20px
    await swipe(page, { from: [300, 300], to: [200, 520] }); // 가로 100 · 세로 220
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
  });

  test('왼쪽 가장자리에서 시작한 제스처(시스템 뒤로가기)는 무시한다', async ({ page }) => {
    await page.goto('/player/339?tab=schedule');
    await swipe(page, { from: [8, 400], to: [200, 400] });
    await expect(page.getByRole('tab', { name: '일정' })).toHaveAttribute('aria-selected', 'true');
  });

  test('가로로 스크롤되는 영역·data-no-tab-swipe 안에서 시작하면 무시한다', async ({ page }) => {
    await page.goto('/player/339');
    await page.evaluate(() => {
      const wrap = document.createElement('div');
      wrap.id = 'e2e-hscroll';
      wrap.style.cssText = 'position:fixed;top:300px;left:0;width:360px;height:80px;overflow-x:auto;z-index:99;background:#222';
      const wide = document.createElement('div');
      wide.style.cssText = 'width:1200px;height:60px';
      wrap.append(wide);
      const guarded = document.createElement('div');
      guarded.id = 'e2e-guarded';
      guarded.setAttribute('data-no-tab-swipe', '');
      guarded.style.cssText = 'position:fixed;top:400px;left:0;width:360px;height:80px;z-index:99;background:#333';
      document.body.append(wrap, guarded);
    });
    await swipe(page, { from: [...LEFT.from], to: [...LEFT.to], target: '#e2e-hscroll > div' });
    await swipe(page, { from: [...LEFT.from], to: [...LEFT.to], target: '#e2e-guarded' });
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
  });

  test('열린 시트(dialog) 위에서는 무시한다', async ({ page }) => {
    await page.goto('/player/339');
    await page.evaluate(() => {
      const d = document.createElement('dialog');
      d.id = 'e2e-dialog';
      document.body.append(d);
    });
    await swipe(page, { from: [...LEFT.from], to: [...LEFT.to], target: '#e2e-dialog' });
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
  });

  test('탭이 바뀌면 나가는 패널이 옆으로 밀려나고 들어오는 패널이 반대쪽에서 들어온다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByText('하이라이트')).toBeVisible();
    // 슬라이드는 250ms 라 폴링으로는 놓칠 수 있다 — 클래스가 한 번이라도 붙었는지 관찰자로 기록한다.
    await page.evaluate(() => {
      const seen = new Set<string>();
      (window as unknown as { __slides: Set<string> }).__slides = seen;
      new MutationObserver(() => {
        for (const c of ['pl-slide__out-left', 'pl-slide__in-right', 'pl-slide__out-right', 'pl-slide__in-left']) {
          if (document.querySelector(`.${c}`)) seen.add(c);
        }
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await page.getByRole('tab', { name: '기록' }).click(); // 오른쪽 탭으로 → 새 탭이 오른쪽에서
    await expect(page.getByText('WORLDS 2026')).toBeVisible();
    // 첫 전환의 나가는 패널(피드, 250ms)이 끝나 보이는 패널이 하나만 남을 때까지 기다린다.
    await expect(page.locator('.pl-slide__pane:not([hidden])')).toHaveCount(1);
    await page.getByRole('tab', { name: '피드' }).click(); // 왼쪽 탭으로 → 새 탭이 왼쪽에서
    await page.waitForFunction(() => (window as unknown as { __slides: Set<string> }).__slides.has('pl-slide__in-left'));
    await expect(page.getByText('하이라이트')).toBeVisible();
    const seen = await page.evaluate(() => [...(window as unknown as { __slides: Set<string> }).__slides].sort());
    expect(seen).toEqual(['pl-slide__in-left', 'pl-slide__in-right', 'pl-slide__out-left', 'pl-slide__out-right']);
    // 끝나면 나가는 패널은 사라진다.
    await expect(page.locator('.pl-slide__pane:not([hidden])')).toHaveCount(1);
  });

  test('탭을 눌러도 서버를 다시 부르지 않고 즉시 바뀐다(경기 상세처럼) — URL 만 맞춘다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByText('하이라이트')).toBeVisible();
    await page.waitForLoadState('networkidle');
    const requests: string[] = [];
    page.on('request', (r) => {
      if (/_rsc=|\/player\/339/.test(r.url()) && r.resourceType() !== 'image') requests.push(r.url());
    });
    for (const name of ['일정', '위키', '기록', '응원', '피드']) {
      await page.getByRole('tab', { name }).click();
      await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    }
    await expect(page.getByText('하이라이트')).toBeVisible();
    expect(requests).toEqual([]); // 서버 왕복 없음
    // URL 은 켜진 탭을 따라간다(새로고침·공유용) — 기록은 쌓이지 않는다.
    expect(page.url()).toMatch(/tab=feed/);
    await page.getByRole('tab', { name: '기록' }).click();
    expect(page.url()).toMatch(/tab=record/);
    await page.reload();
    await expect(page.getByRole('tab', { name: '기록' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('WORLDS 2026')).toBeVisible();
  });

  test('안 켜진 탭은 숨겨져 있고, 켜진 탭만 보인다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.locator('[role="tabpanel"]:not([hidden])')).toHaveCount(1);
    await expect(page.locator('#pl-tabpanel-feed')).toBeVisible();
    await expect(page.locator('#pl-tabpanel-record')).toBeHidden();
  });

  test('첫 로드·같은 탭 갱신에는 움직이지 않는다', async ({ page }) => {
    await page.goto('/player/339?tab=record');
    await expect(page.getByText('WORLDS 2026')).toBeVisible();
    await expect(page.locator('[class*="pl-slide__in-"], [class*="pl-slide__out-"]')).toHaveCount(0);
  });
});
