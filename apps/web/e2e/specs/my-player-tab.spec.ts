import { expect, MOCK, test } from '../support/test';

/**
 * 하단 네비 "내 선수" 탭(`/my-player`) — 구독한 선수의 선수 페이지를 탭 루트로 그린다.
 * 탭 루트라 뒤로가기가 없고, 내 선수 줄의 칩은 히스토리를 쌓지 않고 같은 탭의 선수만 바꾼다.
 */
test.use({ bridgeOptions: { hasBottomNav: true } });

const sub = (playerId: number, playerName: string) => ({
  playerId,
  playerName,
  playerImageUrl: '',
  role: 'ADC',
  teamId: null,
  teamCode: null,
  teamName: null,
  teamImageUrl: null,
  subscribed: true,
  startEnabled: true,
  endEnabled: true,
});

async function setSubs(list: ReturnType<typeof sub>[]) {
  await fetch(`${MOCK}/__e2e/player-subs`, { method: 'POST', body: JSON.stringify(list) });
}

test.describe('내 선수 탭', () => {
  test('?id 가 없으면 구독 목록의 첫 선수를 그리고 뒤로가기가 없다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player');
    await expect(page.getByRole('heading', { name: 'Deft' })).toBeVisible();
    await expect(page.getByRole('button', { name: '뒤로' })).toHaveCount(0);
    // 탭 5개는 그대로 있다.
    await expect(page.getByRole('tab')).toHaveCount(5);
  });

  test('?id 로 선수를 고른다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player?id=339');
    await expect(page.getByRole('heading', { name: 'Canna' })).toBeVisible();
  });

  test('칩은 /my-player?id= 로 가고 히스토리를 쌓지 않는다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player');
    const chip = page.getByRole('link', { name: 'Canna' });
    await expect(chip).toHaveAttribute('href', '/my-player?id=339');
    const before = await page.evaluate(() => history.length);
    await chip.click();
    await expect(page).toHaveURL(/\/my-player\?id=339/);
    await expect(page.getByRole('heading', { name: 'Canna' })).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(before);
    // 상세 push 경로가 아니다.
    expect(page.url()).not.toContain('/player/');
  });

  test('탭을 바꿔도 선택한 선수(id)가 남는다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player?id=339');
    await page.getByRole('tab', { name: '기록' }).click();
    await expect(page).toHaveURL(/id=339/);
    await expect(page).toHaveURL(/tab=record/);
    await expect(page.getByRole('heading', { name: 'Canna' })).toBeVisible();
  });

  test('선수 상세(/player/[id])는 그대로 뒤로가기가 있고 칩은 상세로 간다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/player/339');
    await expect(page.getByRole('button', { name: '뒤로' })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Deft' })).toHaveAttribute('href', '/player/3784');
  });

  test('구독한 선수가 없으면 구독 안내와 구독 관리 버튼을 그린다', async ({ page }) => {
    await setSubs([]);
    await page.goto('/my-player');
    await expect(page.getByText('아직 구독한 선수가 없어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '선수 구독하기' })).toHaveAttribute('href', '/subscription-settings');
    await expect(page.getByRole('button', { name: '뒤로' })).toHaveCount(0);
  });
});

test.describe('내 선수 탭 — 인증 우선', () => {
  test.describe('비회원', () => {
    test.use({ auth: 'none' });
    test('?id 가 있어도 선수 페이지가 아니라 로그인 안내를 그린다', async ({ page }) => {
      await page.goto('/my-player?id=339');
      await expect(page.getByRole('button', { name: '로그인 후 사용 가능' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Canna' })).toHaveCount(0);
    });
  });

  test.describe('만료 토큰', () => {
    test.use({ auth: 'expired' });
    test('?id 가 있어도 선수 페이지를 그리지 않는다', async ({ page }) => {
      await page.goto('/my-player?id=339');
      await expect(page.getByRole('button', { name: '로그인 후 사용 가능' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Canna' })).toHaveCount(0);
    });
  });
});
