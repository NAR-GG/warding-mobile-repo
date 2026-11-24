import { expect, expectNoBrokenImages, test } from '../support/test';

/**
 * 모든 웹뷰 라우트가 로그인 상태에서 5xx·에러 화면 없이 뜨는지. 라우트별 상세 시나리오는 각 스펙에 있다.
 * 녹화 모드(`pnpm e2e:web:record`)로 돌리면 여기서 지나간 공개 GET 이 `mock-api/recorded/` 에 쌓인다.
 */
export const ROUTES: string[] = [
  '/home',
  '/schedule',
  '/match/117030752644841643',
  '/community',
  '/community/search?q=t1',
  '/community/write',
  '/community/post/194',
  '/notifications',
  '/my-activity/posts',
  '/my-review',
  '/mypage',
  '/account-setting',
  '/profile-edit',
  '/withdraw',
  '/calendar-setting',
  '/match-list-setting',
  '/notice',
  '/notice/8',
  '/ad-guide',
  '/cheer-ad',
  '/my-players',
  '/my-players/worlds',
  '/player/339',
  '/rating/117030752644841644/1',
  '/subscription-feed',
  '/subscription-settings',
  '/my-subscription-setting',
];

for (const path of ROUTES) {
  test(`스모크 ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status(), `${path} 응답 코드`).toBeLessThan(400);
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByText(/Application error|Internal Server Error/)).toHaveCount(0);
    await expectNoBrokenImages(page);
    expect(errors).toEqual([]);
  });
}

// 마지막에 돈다 — 위 화면들이 부른 GET 중 목이 모르는 것이 하나도 없어야 한다(녹화·핸들러 누락 = 화면이 빈 데이터로 그려짐).
test('목 API 누락 엔드포인트 없음', async ({ api }) => {
  expect(await api.misses()).toEqual([]);
});
