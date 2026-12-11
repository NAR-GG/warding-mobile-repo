import type { Page } from '@playwright/test';

import { expect, expectNoBrokenImages, test } from '../support/test';

/** 캘린더를 가로로 민다 — `frac` 은 폭 대비 이동량(음수면 왼쪽 = 다음), `stepMs` 가 짧을수록 빠르게 튕긴다. */
async function swipeCalendar(page: Page, frac: number, stepMs: number) {
  await page.evaluate(
    async ({ frac, stepMs }) => {
      const el = document.querySelector('.sc-swipe')!;
      const box = el.getBoundingClientRect();
      const y = box.top + box.height / 2;
      const x0 = box.left + box.width * (frac < 0 ? 0.85 : 0.15);
      const dx = box.width * frac;
      const fire = (type: string, x: number) => {
        const t = { clientX: x, clientY: y, target: el };
        const e = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : [t] });
        Object.defineProperty(e, 'changedTouches', { value: [t] });
        el.dispatchEvent(e);
      };
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      fire('touchstart', x0);
      for (let i = 1; i <= 8; i++) {
        fire('touchmove', x0 + (dx * i) / 8);
        await sleep(stepMs);
      }
      fire('touchend', x0 + dx);
    },
    { frac, stepMs },
  );
}


// 일정 페이지는 `month` 가 없으면 서버의 오늘(KST) 달을 쓰고 `date` 는 그 달과 같을 때만 받는다 — 서버 시계라
// Playwright clock 으로 못 고정한다. 날짜 의존을 없애려고 모든 진입 URL 에 month 를 명시한다.
test.describe('경기 일정', () => {
  test('월 헤더·주 캘린더·경기 카드가 그려진다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();
    await expect(page.getByText('IG').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '경기 알림' }).first()).toBeVisible();
    await expectNoBrokenImages(page);
  });

  test('sheet=filter 로 들어오면 필터 시트가 열린 채로 그려진다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&sheet=filter');
    await expect(page.getByRole('dialog', { name: '필터' })).toBeVisible();
  });

  test('필터 시트: 열기 → 시즌·리그·정렬 행 → 닫기(✕) / 배경 / 초기화 버튼', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '필터' }).click();
    const sheet = page.getByRole('dialog', { name: '필터' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText('시즌')).toBeVisible();
    await expect(sheet.getByText('리그')).toBeVisible();
    await expect(sheet.getByText('정렬')).toBeVisible();
    await expect(sheet.getByRole('button', { name: '필터 초기화' })).toBeVisible();
    await sheet.getByRole('button', { name: '닫기' }).click();
    await expect(sheet).toBeHidden();

    await page.getByRole('button', { name: '필터' }).click();
    await expect(sheet).toBeVisible();
    await page.mouse.click(200, 30);
    await expect(sheet).toBeHidden();
  });

  test('필터 시트: 하단 버튼이 화면 안에 있고 네비 여백(data-nav)과 겹치지 않는다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '필터' }).click();
    const apply = page.getByRole('button', { name: '조회하기' });
    await expect(apply).toBeVisible();
    const vh = page.viewportSize()!.height;
    // 시트가 올라오는 애니메이션이 끝날 때까지 기다린 뒤 잰다.
    await expect.poll(async () => { const b = await apply.boundingBox(); return b ? b.y + b.height : 9999; }).toBeLessThanOrEqual(vh);
  });

  test('월 라벨을 누르면 그 자리에서 월간이 펴지고, 좌우로 밀면 달이 넘어가며 조금만 끌고 놓으면 제자리다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    const label = page.locator('button.sc-head__month');
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    await label.click();
    await expect(label).toHaveAttribute('aria-expanded', 'true');
    // 월간은 그 달 날짜만 그린다(다른 달 칸은 비운다) — 11월은 30칸.
    await expect(page.locator('.sc-pager .sc-day:not(.sc-day--blank)')).toHaveCount(30);

    await swipeCalendar(page, -0.2, 120);
    await page.waitForTimeout(600);
    await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();

    await swipeCalendar(page, -0.6, 16);
    await expect(page.getByRole('button', { name: '2026.12' })).toBeVisible();

    await swipeCalendar(page, 0.6, 16);
    await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();
    await expect(label).toHaveAttribute('aria-expanded', 'true');
  });

  test('기본은 주간 한 줄이고, 좌우로 밀면 주가 넘어가며 주간으로 남는다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    const label = page.locator('button.sc-head__month');
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    const days = page.locator('.sc-pager .sc-day__num');
    await expect(days).toHaveCount(7);
    const before = await days.first().textContent();

    await swipeCalendar(page, -0.6, 16);
    await expect(days.first()).not.toHaveText(before ?? '');
    await expect(days).toHaveCount(7);
    await expect(label).toHaveAttribute('aria-expanded', 'false');

    await swipeCalendar(page, 0.6, 16);
    await expect(days.first()).toHaveText(before ?? '');
  });

  test('월간에서 날짜를 누르면 주간으로 접히고 목록이 그 날짜로 간다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    const label = page.locator('button.sc-head__month');
    await label.click();
    await expect(label).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.sc-pager .sc-day', { hasText: /^15/ }).click();
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.sc-pager .sc-day--on .sc-day__num')).toHaveText('15');
    const header = page.locator('.sc-dh', { hasText: '11월 15일' });
    await expect(header).toBeInViewport();
  });

  test('스포방지를 켜면 스코어 대신 "결과 보기" 가 나오고, 누른 행만 드러난다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    const sw = page.getByRole('switch', { name: '스포방지' });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('.sc-row__score').first()).toBeVisible();
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    // 가리면 스코어가 DOM 에 아예 없다 — 스위치 상태만 보면 가림 로직이 깨져도 통과한다.
    const peeks = page.getByRole('button', { name: '결과 보기' });
    const count = await peeks.count();
    expect(count).toBeGreaterThan(0);
    // 드러나면 "결과 보기" 가 사라지므로, 행은 경기 링크로 붙잡는다.
    const href = await page.locator('.sc-row', { has: page.getByRole('button', { name: '결과 보기' }) }).first().locator('.sc-row__hit').getAttribute('href');
    const row = page.locator('.sc-row', { has: page.locator(`.sc-row__hit[href="${href}"]`) });
    await row.getByRole('button', { name: '결과 보기' }).click();
    await expect(row.locator('.sc-row__score')).toHaveCount(2);
    await expect(peeks).toHaveCount(count - 1);
    await sw.click();
    await expect(peeks).toHaveCount(0);
  });

  test('경기 알림 벨 → 알림 설정 시트가 열리고 ✕/배경으로 닫힌다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '경기 알림' }).first().click();
    const sheet = page.getByRole('dialog').first();
    await expect(sheet).toBeVisible();
    await page.mouse.click(200, 30);
    await expect(sheet).toBeHidden();
  });

  test('알림 시트의 하단 버튼이 화면 밖으로 잘리지 않는다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '경기 알림' }).first().click();
    const sheet = page.getByRole('dialog').first();
    await expect(sheet).toBeVisible();
    const buttons = sheet.getByRole('button');
    const n = await buttons.count();
    const vh = page.viewportSize()!.height;
    for (let i = 0; i < n; i++) {
      await expect
        .poll(async () => { const b = await buttons.nth(i).boundingBox(); return b ? b.y + b.height : 0; })
        .toBeLessThanOrEqual(vh + 1);
    }
  });
});

test.describe('경기 일정 - 네비 위 고정 UI', () => {
  test.use({ bridgeOptions: { hasBottomNav: true } });
  test('탭 웹뷰(hasBottomNav)면 <html data-nav="1"> 이다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await expect(page.locator('html')).toHaveAttribute('data-nav', '1');
  });
});

test.describe('경기 일정 - 탭 웹뷰 브리지(스크롤·네비 숨김)', () => {
  test.use({ bridgeOptions: { hasBottomNav: true } });

  test('스크롤하면 scroll 메시지가 네이티브로 간다(탭 웹뷰 + 능력 있을 때)', async ({ page, bridge }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await expect(page.locator('html')).toHaveAttribute('data-nav', '1');
    // 마운트 직후 스크롤 이벤트 수신기가 붙을 시간을 준 뒤 스크롤한다. (모바일 WebKit 은 mouse.wheel 이 없다)
    await expect
      .poll(
        async () => {
          await page.evaluate(() => {
            // 문서가 아니라 안쪽 세로 스크롤 영역(일정 목록)이 스크롤될 수 있다 — 넘치는 첫 요소를 민다.
            const el = [document.scrollingElement, ...document.querySelectorAll('*')].find(
              (e): e is Element => !!e && e.scrollHeight > e.clientHeight + 50 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)),
            );
            el?.scrollBy(0, 300);
          });
          return (await bridge.calls('scroll')).length;
        },
        { timeout: 8000 },
      )
      .toBeGreaterThan(0);
    expect(typeof (await bridge.calls('scroll')).at(-1)!.y).toBe('number');
  });

  test('시트가 열려 있는 동안 navVisible(false), 닫으면 navVisible(true) — 시트·버튼이 네비에 안 가린다', async ({ page, bridge }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '필터' }).click();
    await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible)).toContain(false);
    await expect(page.locator('html')).toHaveAttribute('data-nav-hidden', '1');
    await page.getByRole('dialog', { name: '필터' }).getByRole('button', { name: '닫기' }).click();
    await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible).at(-1)).toBe(true);
    await expect(page.locator('html')).not.toHaveAttribute('data-nav-hidden', '1');
  });

  test('알림 시트도 같다', async ({ page, bridge }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '경기 알림' }).first().click();
    await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible)).toContain(false);
    await page.mouse.click(200, 30);
    await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible).at(-1)).toBe(true);
  });
});

test.describe('경기 일정 - 구앱(능력 없음)', () => {
  test.use({ bridgeOptions: { supports: ['height', 'ready', 'navigate', 'back'] } });
  test('scroll·navVisible 능력이 없으면 해당 메시지를 보내지 않는다', async ({ page, bridge }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '필터' }).click();
    await page.mouse.click(200, 30);
    await page.evaluate(() => window.scrollTo(0, 300));
    expect(await bridge.calls('scroll')).toHaveLength(0);
    expect(await bridge.calls('navVisible')).toHaveLength(0);
  });
});
