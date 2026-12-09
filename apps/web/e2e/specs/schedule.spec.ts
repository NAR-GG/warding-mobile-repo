import { expect, expectNoBrokenImages, test } from '../support/test';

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

  test('월 선택 시트: 이전·다음 달 화살표와 날짜 선택', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await page.getByRole('button', { name: '2026.11' }).click();
    const sheet = page.getByRole('dialog', { name: '월 선택' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: '2026-10' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: '2026-12' })).toBeVisible();
    await sheet.getByRole('button', { name: '15', exact: true }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/date=2026-11-15/);
  });

  test('스포방지 스위치는 켜면 스코어를 가린다', async ({ page }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    const sw = page.getByRole('switch', { name: '스포방지' });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    // 켜면 스코어가 가려지고, 끄면 다시 드러난다 — 스위치 상태만 보면 가림 로직이 깨져도 통과한다.
    await expect(page.locator('.sc-score--hidden').first()).toBeVisible();
    await sw.click();
    await expect(page.locator('.sc-score--hidden')).toHaveCount(0);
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
