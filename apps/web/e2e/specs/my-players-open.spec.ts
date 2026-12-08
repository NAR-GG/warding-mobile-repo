import { expect, test } from '../support/test';

/**
 * 구독 선수 목록(`/my-players`, 홈의 "구독 N명 전체")의 행을 누르면 하단 네비 "내 선수" 탭에서 그 선수의
 * 페이지가 열린다 — 웹은 `navigate('tab-myPlayer?id=')` 만 보내고, 탭 전환과 `/my-player?id=` 로드는
 * 네이티브가 한다(Dart 쪽은 `webview_navigate_test` 가 검증한다).
 */
test.describe('내 선수 목록 → 내 선수 탭의 그 선수', () => {
  test('행을 누르면 네이티브에 tab-myPlayer?id=<선수 id> 를 요청한다', async ({ page, bridge }) => {
    await page.goto('/my-players');
    const rows = page.locator('.mp-row__btn');
    await expect(rows.first()).toBeVisible();

    await rows.first().click();

    await expect
      .poll(async () => (await bridge.calls('navigate')).map((m) => m.route))
      .toContainEqual(expect.stringMatching(/^tab-myPlayer\?id=[1-9][0-9]*$/));
    // 웹 안에서 따로 이동하지 않는다 — 탭 전환은 네이티브가 한다.
    await expect(page).toHaveURL(/\/my-players$/);
  });

  test('행마다 자기 선수의 id 를 싣는다', async ({ page, bridge }) => {
    await page.goto('/my-players');
    const rows = page.locator('.mp-row__btn');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);

    const asked: string[] = [];
    for (let i = 0; i < Math.min(count, 3); i += 1) {
      await rows.nth(i).click();
      await expect.poll(async () => (await bridge.calls('navigate')).length).toBe(i + 1);
      asked.push(String((await bridge.calls('navigate'))[i].route));
    }
    expect(new Set(asked).size).toBe(asked.length);
  });

  test.describe('브리지가 없는 브라우저', () => {
    test.use({ bridgeOptions: { enabled: false } });

    test('선수 상세(/player/<id>)로 간다', async ({ page }) => {
      await page.goto('/my-players');
      const rows = page.locator('.mp-row__btn');
      await expect(rows.first()).toBeVisible();

      await rows.first().click();

      await expect(page).toHaveURL(/\/player\/[1-9][0-9]*$/);
    });
  });

  test.describe('navigate 능력이 없는 환경', () => {
    test.use({ bridgeOptions: { supports: ['scroll'] } });

    test('선수 상세(/player/<id>)로 폴백한다', async ({ page, bridge }) => {
      await page.goto('/my-players');
      const rows = page.locator('.mp-row__btn');
      await expect(rows.first()).toBeVisible();

      await rows.first().click();

      await expect(page).toHaveURL(/\/player\/[1-9][0-9]*$/);
      expect(await bridge.calls('navigate')).toHaveLength(0);
    });
  });
});
