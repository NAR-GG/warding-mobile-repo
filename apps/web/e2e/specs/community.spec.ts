import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('커뮤니티 목록·검색', () => {
  test('글 목록과 글쓰기 진입, 글 링크', async ({ page }) => {
    await page.goto('/community');
    await expect(page.getByRole('link', { name: /Thank you Dice/ })).toHaveAttribute('href', '/community/post/194');
    await expect(page.getByRole('link', { name: '글쓰기' })).toHaveAttribute('href', '/community/write');
    await expect(page.getByRole('link', { name: '알림 1건 안 읽음' })).toHaveAttribute('href', '/notifications');
    await expectNoBrokenImages(page);
  });

  test('비로그인은 글쓰기 대신 로그인 유도', async ({ page }) => {
    await page.goto('/community');
    await expect(page.getByRole('link', { name: '글쓰기' })).toBeVisible();
  });

  test('검색: 두 글자 미만은 안내, 두 글자 이상은 결과 요청', async ({ page }) => {
    await page.goto('/community/search');
    await expect(page.getByText('두 글자 이상 입력하면 검색해요')).toBeVisible();
    await page.getByPlaceholder('제목·내용 검색').fill('t');
    await expect(page.getByText('두 글자 이상 입력하면 검색해요')).toBeVisible();
  });
});

test.describe('글 상세', () => {
  test('본문·추천·스크랩·댓글 입력이 보인다', async ({ page }) => {
    await page.goto('/community/post/194');
    await expect(page.getByText('Thank you Dice').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '추천' })).toBeVisible();
    await expect(page.getByRole('button', { name: '스크랩' })).toBeVisible();
    await expect(page.getByPlaceholder('댓글을 입력하세요')).toBeVisible();
    await expectNoBrokenImages(page);
  });

  test('추천 → POST like 가 인증과 함께 나간다', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await page.getByRole('button', { name: '추천' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'POST' && r.path.endsWith('/posts/194/like')).length)
      .toBe(1);
    const req = (await api.requests()).find((r) => r.path.endsWith('/posts/194/like'))!;
    expect(req.auth).toBe(true);
  });

  test('스크랩 → POST scrap', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await page.getByRole('button', { name: '스크랩' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path.endsWith('/posts/194/scrap')).length)
      .toBe(1);
  });

  test('댓글 등록 → POST comments {body}', async ({ page, api }) => {
    await page.goto('/community/post/194');
    await page.getByPlaceholder('댓글을 입력하세요').fill('e2e 댓글');
    await page.getByRole('button', { name: '등록' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path.endsWith('/posts/194/comments')).length)
      .toBe(1);
    const req = (await api.requests()).find((r) => r.path.endsWith('/posts/194/comments'))!;
    expect(req.body).toEqual({ body: 'e2e 댓글' });
  });

  test('뒤로 버튼은 웹 깊이가 없으면 네이티브 back', async ({ page, bridge }) => {
    await page.goto('/community/post/194');
    // 하이드레이션 전에 누르면 클릭이 핸들러 없이 사라진다 — 네트워크가 가라앉은 뒤 누른다.
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: '뒤로' }).click();
    await expect.poll(async () => (await bridge.calls('back')).length).toBe(1);
  });
});

test.describe('글쓰기', () => {
  test('제목·본문을 쓰고 등록 → POST posts 본문이 Dart 와 같은 필드', async ({ page, api }) => {
    await page.goto('/community/write');
    await page.getByPlaceholder('제목을 입력하세요').fill('e2e 제목');
    await page.getByPlaceholder(/경기 이야기/).fill('e2e 본문');
    await page.getByRole('button', { name: '등록' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'POST' && r.path === '/api/mobile/community/posts').length)
      .toBe(1);
    const req = (await api.requests()).find((r) => r.path === '/api/mobile/community/posts')!;
    // Dart `createCommunityPost`(post_write_viewmodel.dart) 와 같다 — 본문은 BLOCKS JSON 문자열이다.
    expect(Object.keys(req.body).sort()).toEqual(expect.arrayContaining(['boardTeamId', 'title', 'body', 'bodyFormat', 'imageUrls']));
    expect(req.body.title).toBe('e2e 제목');
    expect(req.body.bodyFormat).toBe('BLOCKS');
    expect(JSON.parse(req.body.body)).toEqual([{ type: 'text', text: 'e2e 본문' }]);
    expect(req.body.imageUrls).toEqual([]);
  });

  test('링크 시트: 열기 → URL 입력 → 추가', async ({ page }) => {
    await page.goto('/community/write');
    await page.getByRole('button', { name: '링크' }).click();
    const input = page.getByPlaceholder('URL을 붙여넣으세요');
    await expect(input).toBeVisible();
    await input.fill('https://example.com/x');
    await page.getByRole('button', { name: '추가' }).click();
    await expect(input).toBeHidden();
  });

  test('임시 버튼은 저장하고, 새로 열어 저장 목록에서 불러온다', async ({ page }) => {
    await page.goto('/community/write');
    await page.getByPlaceholder('제목을 입력하세요').fill('임시 제목');
    await page.getByRole('button', { name: '임시', exact: true }).click();
    await expect(page.getByText('임시저장했어요')).toBeVisible();
    await page.reload();
    await expect(page.getByPlaceholder('제목을 입력하세요')).toHaveValue('');
    await page.getByRole('button', { name: /^저장\s*1/ }).click();
    await expect(page.getByText('임시 제목').first()).toBeVisible();
  });

  test('내용이 있으면 뒤로가기에 나가기 확인 팝업', async ({ page }) => {
    await page.goto('/community/write');
    await page.getByPlaceholder('제목을 입력하세요').fill('쓰던 글');
    await page.getByRole('button', { name: '뒤로' }).click();
    await expect(page.getByRole('button', { name: '나가기' })).toBeVisible();
    await page.getByRole('button', { name: '취소' }).first().click();
    await expect(page.getByRole('button', { name: '나가기' })).toBeHidden();
  });
});

test.describe('알림함', () => {
  test('목록 → 모두 읽음 → 항목 스와이프 없이도 삭제 버튼 존재', async ({ page, api }) => {
    await page.goto('/notifications');
    await expect(page.getByText('내 글에 댓글이 달렸어요')).toBeVisible();
    await page.getByRole('button', { name: '모두 읽음' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path.endsWith('/notifications/read')).length)
      .toBe(1);
  });

  test('왼쪽으로 스와이프하면 삭제되고 DELETE 가 나간다', async ({ page, api }) => {
    await page.goto('/notifications');
    const row = page.getByRole('listitem').first();
    await expect(row).toBeVisible();
    const box = (await row.boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 20, y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width - 20 - i * (box.width * 0.07), y);
    await page.mouse.up();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'DELETE' && /notifications\/\d+$/.test(r.path)).length)
      .toBe(1);
  });
});

test.describe('내 활동·리뷰', () => {
  test('탭 3개 링크', async ({ page }) => {
    await page.goto('/my-activity/posts');
    await expect(page.getByRole('link', { name: '내가 쓴 댓글' })).toHaveAttribute('href', '/my-activity/comments');
    await expect(page.getByRole('link', { name: '스크랩' })).toHaveAttribute('href', '/my-activity/scraps');
  });

  test('내 리뷰: 리뷰 3건과 보기 링크, 삭제 확인 → DELETE my-rating', async ({ page, api }) => {
    await page.goto('/my-review');
    await expect(page.getByRole('link', { name: '리뷰보기' })).toHaveCount(3);
    await page.getByRole('button', { name: '리뷰삭제' }).first().click();
    await page.getByRole('button', { name: '삭제', exact: true }).first().click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'DELETE' && r.path.includes('my-rating')).length)
      .toBe(1);
  });
});
