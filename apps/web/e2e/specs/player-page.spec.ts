import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('선수 페이지 뼈대', () => {
  test('?tab=record 는 서버가 기록 탭을 처음부터 그린다(칩·티어 블록)', async ({ page }) => {
    await page.goto('/player/339?tab=record');
    await expect(page.getByRole('tab', { name: '기록' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: '경기' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('WORLDS 2026')).toBeVisible();
    await page.getByRole('tab', { name: '솔랭' }).click();
    await expect(page.getByText('티어', { exact: true })).toBeVisible();
    await expectNoBrokenImages(page);
  });

  test('탭을 누르면 URL 의 tab 이 바뀌고 그 탭이 그려진다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByText('하이라이트')).toBeVisible();
    await page.getByRole('tab', { name: '기록' }).click();
    await expect(page).toHaveURL(/tab=record/);
    await expect(page.getByText('WORLDS 2026')).toBeVisible();
  });

  test('모르는 tab 값은 피드로 본다', async ({ page }) => {
    await page.goto('/player/339?tab=nope');
    await expect(page.getByRole('tab', { name: '피드' })).toHaveAttribute('aria-selected', 'true');
  });

  test('내 선수 줄: 관리 링크는 구독 관리로 간다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByRole('link', { name: '관리' })).toHaveAttribute('href', '/subscription-settings');
  });
});
