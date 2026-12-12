import type { Page } from '@playwright/test';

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
    // 뒤로가기가 없어 헤더 줄을 그리지 않는다 — 벨은 히어로에 있다.
    await expect(page.locator('.wd-detail-header')).toHaveCount(0);
    await expect(page.locator('.pl-hero2__action').getByRole('button', { name: /Deft 구독/ })).toBeVisible();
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

/** 히어로(`.pl-heroswipe`) 안에서 가로로 민다 — `player-tab-swipe.spec.ts` 처럼 touches 를 얹은 일반 Event 를 쏜다. */
async function swipeHero(page: Page, dx: number) {
  const box = await page.locator('.pl-heroswipe').boundingBox();
  if (box === null) throw new Error('히어로가 없다');
  const y = box.y + box.height / 2;
  const x0 = dx < 0 ? box.x + box.width * 0.8 : box.x + box.width * 0.2;
  await page.evaluate(
    async ({ x0, y, dx }) => {
      const el = document.querySelector('.pl-heroswipe')!;
      const fire = (type: string, x: number) => {
        const t = { clientX: x, clientY: y, target: el };
        const e = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : [t] });
        Object.defineProperty(e, 'changedTouches', { value: [t] });
        el.dispatchEvent(e);
      };
      fire('touchstart', x0);
      for (let i = 1; i <= 6; i++) {
        await new Promise((r) => setTimeout(r, 20));
        fire('touchmove', x0 + (dx * i) / 6);
      }
      fire('touchend', x0 + dx);
    },
    { x0, y, dx },
  );
}

test.describe('내 선수 탭 — 히어로 좌우 스와이프로 선수 넘기기', () => {
  test('왼쪽으로 밀면 줄의 다음 선수, 오른쪽이면 이전 선수 — 켜 둔 탭은 들고 가고 탭 스와이프는 일어나지 않는다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player?id=3784&tab=record');
    await expect(page.getByRole('heading', { name: 'Deft' })).toBeVisible();

    await swipeHero(page, -160);
    await expect(page).toHaveURL(/\/my-player\?id=339&tab=record/);
    await expect(page.getByRole('heading', { name: 'Canna' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '기록' })).toHaveAttribute('aria-selected', 'true');

    await swipeHero(page, 160);
    await expect(page).toHaveURL(/\/my-player\?id=3784&tab=record/);
    await expect(page.getByRole('heading', { name: 'Deft' })).toBeVisible();
  });

  test('줄의 끝에서는 넘어가지 않고, 짧게 밀면 제자리다', async ({ page }) => {
    await setSubs([sub(3784, 'Deft'), sub(339, 'Canna')]);
    await page.goto('/my-player?id=3784');
    await expect(page.getByRole('heading', { name: 'Deft' })).toBeVisible();

    await swipeHero(page, 160); // 첫 선수에서 오른쪽(이전 없음)
    await swipeHero(page, -30); // 문턱 미만
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/my-player\?id=3784$/);
    await expect(page.getByRole('heading', { name: 'Deft' })).toBeVisible();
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
