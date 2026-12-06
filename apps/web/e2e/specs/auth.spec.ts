import { expect, test } from '../support/test';

/**
 * 로그인 상태별 화면 — 만료·위조 토큰(백엔드 401)과 비로그인(쿠키 없음).
 *
 * 사용자가 겪은 "프로필 수정에 들어가니 로그인 필요" 가 이 경로다: 네이티브가 심은 access 토큰이 만료됐는데
 * 웹에는 갱신 수단이 없어, 서버가 401 을 주면 화면이 곧바로 '로그인 필요' 로 떨어진다.
 * 여기서는 **현재 계약**(깨지지 않고 안내를 그린다)을 고정한다. 복구(토큰 갱신) 시나리오는 갱신 경로가
 * 생기면 이 파일에 추가한다.
 */
const NEEDS_LOGIN: { path: string; text: RegExp }[] = [
  { path: '/profile-edit', text: /로그인이 필요합니다/ },
  { path: '/account-setting', text: /로그인이 필요합니다/ },
  { path: '/my-activity/posts', text: /로그인이 필요합니다/ },
  { path: '/my-review', text: /로그인이 필요합니다/ },
  { path: '/subscription-feed', text: /로그인/ },
  { path: '/my-player', text: /로그인하고 좋아하는 선수/ },
  { path: '/subscription-settings', text: /로그인 후 사용 가능/ },
  { path: '/my-subscription-setting', text: /로그인 후 사용 가능/ },
];

test.describe('비로그인(쿠키 없음)', () => {
  test.use({ auth: 'none' });
  for (const { path, text } of NEEDS_LOGIN) {
    test(`${path} 은 로그인 안내를 그린다`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
    });
  }

  test('탈퇴 화면은 로그인 안내', async ({ page }) => {
    await page.goto('/withdraw');
    await expect(page.getByText('로그인이 필요합니다')).toBeVisible();
    await expect(page.getByRole('button', { name: '와딩 회원 탈퇴하기' })).toHaveCount(0);
  });

  test('공개 화면(홈·일정·커뮤니티 목록·공지)은 그대로 보인다', async ({ page }) => {
    for (const [path, text] of [
      ['/home', '순위표'],
      ['/schedule', '스포방지'],
      ['/community', '커뮤니티'],
      ['/notice', '공지사항'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
    }
  });

  test('글 상세는 열리지만 댓글 입력·추천은 로그인으로 막힌다', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await expect(page.getByRole('button', { name: '추천' })).toBeVisible();
    await page.getByRole('button', { name: '추천' }).click();
    // 쓰기 요청이 나가지 않거나(화면이 막음) 나가도 로그인 안 된 요청이어야 한다.
    const writes = (await api.requests()).filter((r) => r.path.endsWith('/like'));
    expect(writes.every((w) => w.auth === false)).toBe(true);
  });
});

test.describe('만료 토큰(401)', () => {
  test.use({ auth: 'expired' });
  for (const { path, text } of NEEDS_LOGIN) {
    test(`${path} 은 깨지지 않고 로그인 안내를 그린다`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('마이페이지는 빈 프로필 대신 비회원처럼 가리고 로그인 버튼을 보인다', async ({ page }) => {
    await page.goto('/mypage');
    // 스켈레톤(Suspense 폴백)과 본문이 바뀌는 순간엔 같은 h1 이 둘 있다 — 본문 쪽 버튼을 먼저 기다린 뒤 제목을 본다.
    await expect(page.getByRole('button', { name: '로그인 후 사용 가능' })).toBeVisible();
    await expect(page.getByText('마이 페이지')).toBeVisible();
    await expect(page.locator('.mpg-body--guest')).toHaveCount(1);
  });
});
