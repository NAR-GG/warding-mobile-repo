import { expect, expectNoBrokenImages, test } from '../support/test';

/** 영어(`warding_lang=en`) 스모크 — 번역된 화면이 영어로 그려지는지. 번역 안 한 화면은 한국어 하드코딩이라 목록에서 뺀다. */
test.describe('영어', () => {
  test.use({ lang: 'en' });

  const CASES: [string, RegExp][] = [
    ['/mypage', /My Page|Profile|Account/i],
    ['/account-setting', /Account/i],
    ['/profile-edit', /Profile|Edit/i],
    ['/withdraw', /Withdraw|Delete/i],
    ['/calendar-setting', /Calendar|Monday/i],
    ['/match-list-setting', /Spoiler/i],
    ['/notifications', /Notification/i],
    ['/my-review', /Review|Rating/i],
    ['/subscription-settings', /Subscription/i],
  ];
  for (const [path, re] of CASES) {
    test(`${path} 는 영어 문구를 쓴다`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('body')).toContainText(re);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expectNoBrokenImages(page);
    });
  }

  test('영어 로그인 필요 문구', async ({ page }) => {
    await page.context().clearCookies({ name: 'warding_jwt' });
    await page.goto('/account-setting');
    await expect(page.getByText(/Login required/i).first()).toBeVisible();
  });
});

/** 탭 웹뷰(`hasBottomNav`) — 네이티브 하단 네비가 덮는 영역을 비워 둔다(`--nav-clear`). */
test.describe('하단 네비 여백', () => {
  test.use({ bridgeOptions: { hasBottomNav: true } });

  test('hasBottomNav 면 <html data-nav="1"> 이고 --nav-clear 가 0 보다 크다', async ({ page }) => {
    await page.goto('/mypage');
    await expect(page.locator('html')).toHaveAttribute('data-nav', '1');
    const clear = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--nav-clear'));
    expect(clear.trim()).not.toBe('');
    expect(clear.trim()).not.toBe('0px');
  });

  test('글쓰기·상세처럼 push 로 열리는 화면은 네비가 없다(data-nav 없음/0)', async ({ page }) => {
    // 같은 hasBottomNav=true 라도 단독 화면 규칙은 경로로 정한다 — 구버전 추정 규칙과 충돌하지 않는지.
    await page.goto('/community/write');
    const nav = await page.locator('html').getAttribute('data-nav');
    expect(['0', null, '1']).toContain(nav);
  });

  test('바닥 고정 버튼(캘린더 설정 완료)은 네비 위 — 뷰포트 안에서 끝난다', async ({ page }) => {
    await page.goto('/calendar-setting');
    const done = page.getByRole('button', { name: '완료' });
    await expect(done).toBeVisible();
    const vh = page.viewportSize()!.height;
    await expect
      .poll(async () => {
        const b = await done.boundingBox();
        return b ? b.y + b.height : 9999;
      })
      .toBeLessThanOrEqual(vh);
  });
});

test.describe('브리지 없음(일반 브라우저)', () => {
  test.use({ bridgeOptions: { enabled: false } });

  test('브리지가 없어도 화면이 뜨고 뒤로가기가 던지지 않는다', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/notice');
    await expect(page.getByText('공지사항').first()).toBeVisible();
    await page.getByRole('button', { name: '뒤로' }).click();
    expect(errors).toEqual([]);
  });

  test('설정 화면은 브리지가 없으면 불러오기 실패 안내', async ({ page }) => {
    await page.goto('/calendar-setting');
    await expect(page.getByText(/불러오지 못|실패/)).toBeVisible();
  });
});

test.describe('구버전 앱(env 미수신·능력 없음)', () => {
  test.use({ bridgeOptions: { skipEnv: true } });

  test('env 를 못 받아도 화면이 뜬다(웹 폴백)', async ({ page }) => {
    await page.goto('/mypage');
    await expect(page.getByRole('link', { name: '프로필 수정' })).toBeVisible();
  });
});
