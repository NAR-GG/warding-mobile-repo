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

  test('로그인하면 구독 선수 계정을 불러오고, 자동 안내를 쓸 수 없으면 다시 시도할 수 있다', async ({ page }) => {
    await page.goto('/support');
    await page.getByRole('button', { name: '솔랭 알림이 안와요' }).click();
    await expect(page.getByText('지금은 자동 안내를 사용할 수 없어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '문의 양식 열기' })).toBeVisible();
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
    await expect(page.getByLabel('입력')).toHaveCount(0);
  });
});

test.describe('문의하기 봇(비회원)', () => {
  test.use({ auth: 'none' });

  test('비회원은 이름을 입력하고, 자동 안내를 쓸 수 없으면 양식으로 안내한다', async ({ page }) => {
    await page.goto('/support');
    await page.getByRole('button', { name: '솔랭 알림이 안와요' }).click();
    await page.getByLabel('입력').fill('Faker');
    await page.getByRole('button', { name: '보내기' }).click();
    await expect(page.getByText('지금은 자동 안내를 사용할 수 없어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '문의 양식 열기' })).toBeVisible();
    // 실패한 단계에서 다시 시도할 수 있다(처음부터 다시 하지 않는다).
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
    await expect(page.getByRole('button', { name: '처음으로' })).toBeVisible();
    // 다시 시도하면 같은 호출을 한 번 더 한다(입력을 다시 받지 않는다). 여기서는 서버가 없어 같은 안내가 한 번 더 나온다.
    await page.getByRole('button', { name: '다시 시도' }).click();
    await expect(page.getByText('지금은 자동 안내를 사용할 수 없어요')).toHaveCount(2);
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
  });
});
