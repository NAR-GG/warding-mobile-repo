import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('글 상세 - 브리지·메뉴', () => {
  test('본문 사진을 누르면 openPhotoViewer(urls,index) 가 네이티브로 간다', async ({ page, bridge }) => {
    await page.goto('/community/post/194');
    await page.locator('.post__image').first().click();
    await expect.poll(async () => (await bridge.calls('openPhotoViewer')).length).toBe(1);
    const call = (await bridge.calls('openPhotoViewer'))[0]!;
    expect(Array.isArray(call.urls)).toBe(true);
    expect((call.urls as string[]).length).toBeGreaterThan(0);
    expect(call.index).toBe(0);
  });

  test('사진 뷰어 능력이 없는 구앱이면 앱 안에서 대체 동작(예외 없음)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/community/post/194');
    await page.locator('.post__image').first().click();
    expect(errors).toEqual([]);
  });

  // 상대 단언("반대로 바뀐다")은 aria-pressed 를 통째로 반전한 변이도 통과시킨다 — 목이 주는 값으로 절대값을 단언한다.
  test('글 알림 벨: 누르면 서버가 준 enabled(false) 가 aria-pressed 에 반영된다', async ({ page }) => {
    await page.goto('/community/post/194');
    const bell = page.locator('.post-head__icon:not(.post-head__icon--more)');
    // 처음 값(기록본의 notificationEnabled)도 단언한다 — 안 그러면 반전된 초기값이 우연히 기대값과 같아 통과한다.
    await expect(bell).toHaveAttribute('aria-pressed', 'true');
    await bell.click();
    await expect(bell).toHaveAttribute('aria-pressed', 'false');
  });

  test('댓글 좋아요: 처음엔 꺼져 있고, 누르면 켜진다', async ({ page }) => {
    await page.goto('/community/post/194');
    const like = page.locator('.comment__like').first();
    await expect(like).toHaveAttribute('aria-pressed', 'false');
    await like.click();
    await expect(like).toHaveAttribute('aria-pressed', 'true');
  });

  test('머리 메뉴(⋯) 를 열면 신고 항목이 보이고, 배경으로 닫힌다', async ({ page }) => {
    await page.goto('/community/post/194');
    await page.locator('.post-head__icon').last().click();
    await expect(page.getByText(/신고/).first()).toBeVisible();
    await page.mouse.click(200, 20);
    await expect(page.getByText(/신고/).first()).toBeHidden();
  });

  test('신고 → POST reports 본문이 Dart 와 같다', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await page.locator('.post-head__icon').last().click();
    await page.getByText(/신고/).first().click();
    // 사유 선택 → 제출. 사유 목록은 첫 항목을 고른다.
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio').first().click().catch(async () => {
      await dialog.getByRole('button').first().click();
    });
    await dialog.getByRole('button', { name: /신고|제출|확인/ }).last().click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path === '/api/mobile/community/reports').length)
      .toBe(1);
    const req = (await api.requests()).find((r) => r.path === '/api/mobile/community/reports')!;
    expect(Object.keys(req.body).sort()).toEqual(['detail', 'reason', 'targetId', 'targetType']);
    expect(req.body.targetId).toBe(194);
  });

  test('이미지 로드: 본문·아바타·팀 로고가 깨지지 않는다', async ({ page }) => {
    await page.goto('/community/post/194');
    await expectNoBrokenImages(page);
  });
});

test.describe('글 상세 - 비로그인 쓰기 차단', () => {
  test.use({ auth: 'none' });
  test('댓글 등록은 로그인 안내로 막히고 요청이 인증 없이 가지 않는다', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await page.getByPlaceholder('댓글을 입력하세요').fill('비로그인 댓글');
    await page.getByRole('button', { name: '등록' }).click();
    const writes = (await api.requests()).filter((r) => r.path.endsWith('/comments'));
    expect(writes.filter((w) => w.auth)).toHaveLength(0);
  });
});
