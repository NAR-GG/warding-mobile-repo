import { expect, test } from '../support/test';

test.describe('문의하기 봇', () => {
  test('메뉴 네 가지가 보이고 버그 문의는 바로 구글 폼 링크를 준다', async ({ page }) => {
    await page.goto('/support');
    for (const label of [
      '솔랭 알림이 안와요',
      '선수 계정을 추가하고 싶어요',
      '기능을 추가하고 싶어요',
      '앱 내 버그가 있어요',
    ]) {
      await expect(page.getByRole('button', { name: label })).toBeVisible();
    }
    await page.getByRole('button', { name: '앱 내 버그가 있어요' }).click();
    await expect(page.getByRole('link', { name: '문의 양식 열기' })).toHaveAttribute('href', /docs\.google\.com\/forms/);
    await page.getByRole('button', { name: '처음으로' }).click();
    await expect(page.getByRole('button', { name: '솔랭 알림이 안와요' })).toBeVisible();
  });

  test('자동 안내를 쓸 수 없으면 양식으로 안내한다', async ({ page }) => {
    await page.goto('/support');
    await page.getByRole('button', { name: '솔랭 알림이 안와요' }).click();
    await page.getByLabel('입력').fill('Faker');
    await page.getByRole('button', { name: '보내기' }).click();
    await expect(page.getByText('지금은 자동 안내를 사용할 수 없어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '문의 양식 열기' })).toBeVisible();
  });
});
