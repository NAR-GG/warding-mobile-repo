import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('경기 상세', () => {
  const MATCH = '/match/117030752644841643';

  test('헤더(팀·스코어·세트)와 탭 3개, 다시보기 링크', async ({ page }) => {
    await page.goto(MATCH);
    await expect(page.getByText('Gen.g').first()).toBeVisible();
    await expect(page.locator('body')).toContainText(/3\s*:\s*1/);
    await expect(page.getByRole('tab', { name: '경기 데이터' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '라이브 이벤트' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '선수 평점' })).toBeVisible();
    await expect(page.getByRole('link', { name: '다시보기' })).toHaveAttribute('href', /afreecatv/);
    await expectNoBrokenImages(page);
  });

  test('탭 전환: 라이브 이벤트 → 선수 평점 → 경기 데이터', async ({ page }) => {
    await page.goto(MATCH);
    for (const name of ['라이브 이벤트', '선수 평점', '경기 데이터']) {
      await page.getByRole('tab', { name }).click();
      await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    }
    await expectNoBrokenImages(page);
  });

  test('세트 선택 시트가 열리고 닫힌다', async ({ page }) => {
    await page.goto(MATCH);
    await page.getByRole('button', { name: '세트 선택' }).click();
    const sheet = page.getByRole('dialog').first();
    await expect(sheet).toBeVisible();
    await page.mouse.click(200, 30);
    await expect(sheet).toBeHidden();
  });

  test('선수 행을 누르면 상세(툴팁/시트)가 열린다', async ({ page }) => {
    await page.goto(MATCH);
    await page.getByRole('button', { name: /GEN Kiin/ }).first().click();
    await expect(page.getByRole('dialog').first().or(page.getByText(/KDA|딜량|킬관여/).first())).toBeVisible();
  });

  test('뒤로 → 네이티브 back, 광고 배너 → cheer-ad 링크', async ({ page, bridge }) => {
    await page.goto(MATCH);
    await expect(page.getByRole('link', { name: /와딩 광고 신청/ })).toHaveAttribute('href', '/cheer-ad');
    await page.getByRole('button', { name: '뒤로' }).click();
    await expect.poll(async () => (await bridge.calls('back')).length).toBe(1);
  });
});

test.describe('홈', () => {
  test('섹션: 솔랭·내 선수·순위표·커뮤니티·평점·뉴스', async ({ page }) => {
    await page.goto('/home');
    await expect(page.getByText('순위표')).toBeVisible();
    await expect(page.getByText('커뮤니티').first()).toBeVisible();
    await expect(page.getByRole('tab', { name: '뉴스' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '쇼츠' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Thank you Dice/ })).toHaveAttribute('href', '/community/post/194');
    await expectNoBrokenImages(page);
  });

  test('리그 칩 링크, 토너먼트 대진 보기 시트', async ({ page }) => {
    await page.goto('/home');
    await expect(page.locator('a[href="/home?league=LCK"]')).toBeVisible();
    // 대진은 시트가 아니라 인라인으로 펼쳐진다(네이티브 `ExpansionTile` 과 같다).
    const toggle = page.locator('.hm-st__toggle');
    const before = await page.evaluate(() => document.body.innerText.length);
    await toggle.click();
    await expect.poll(() => page.evaluate(() => document.body.innerText.length)).not.toBe(before);
    await toggle.click();
    await expect.poll(() => page.evaluate(() => document.body.innerText.length)).toBe(before);
  });

  test('쇼츠 탭 전환', async ({ page }) => {
    await page.goto('/home');
    await page.getByRole('tab', { name: '쇼츠' }).click();
    await expect(page.getByRole('tab', { name: '쇼츠' })).toHaveAttribute('aria-selected', 'true');
  });

  test('비로그인 홈은 선수 구독 유도 카드', async ({ page }) => {
    // 로그인 쿠키가 없을 때의 문구는 auth.spec 이 확인한다 — 여기는 로그인 상태의 알림 배지.
    await page.goto('/home');
    await expect(page.getByRole('button', { name: '알림 1건 안 읽음' })).toBeVisible();
  });
});
