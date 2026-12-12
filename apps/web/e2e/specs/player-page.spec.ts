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

  test('내 선수 줄: 관리 링크는 목록 맨 끝 칸이고 구독 관리로 간다', async ({ page }) => {
    await page.goto('/player/339');
    const manage = page.getByRole('link', { name: '관리' });
    await expect(manage).toHaveAttribute('href', '/subscription-settings');
    // 목록 밖 오른쪽 고정이 아니라 가로 스크롤 목록의 마지막 칸이다.
    await expect(page.locator('.pl-story__list > li').last().getByRole('link', { name: '관리' })).toHaveCount(1);
  });

  test('구독 벨은 히어로 오른쪽 위에 있고 누르면 구독 시트가 열린다', async ({ page }) => {
    await page.goto('/player/339');
    const bell = page.locator('.pl-hero2__action').getByRole('button', { name: /Canna 구독/ });
    await expect(bell).toBeVisible();
    // 헤더에는 뒤로가기만 남는다.
    await expect(page.locator('.wd-detail-header .pl-bell')).toHaveCount(0);
    await bell.click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});
