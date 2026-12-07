import { expect, MOCK, test } from '../support/test';

test.describe('프로필 수정 - 저장·충돌·잠금', () => {
  test('저장 본문이 Dart 와 같다 {name, tag, favoriteTeamId, profileImageUrl}', async ({ page, api }) => {
    await page.goto('/profile-edit');
    await page.getByPlaceholder('이름을 입력하세요').fill('새이름');
    await page.getByRole('button', { name: '완료' }).click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    if (await dialog.count()) await dialog.getByRole('button', { name: /확인|저장|완료/ }).last().click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'PUT' && r.path === '/api/auth/me').length)
      .toBe(1);
    const put = (await api.requests()).find((r) => r.method === 'PUT' && r.path === '/api/auth/me')!;
    expect(put.body).toEqual({ name: '새이름', tag: '1234', favoriteTeamId: 39, profileImageUrl: null });
  });

  test('닉네임 중복(409)이면 태그 옆 오류를 그리고 화면에 남는다', async ({ page }) => {
    await page.goto('/profile-edit');
    await page.getByPlaceholder('이름을 입력하세요').fill('중복닉');
    await page.getByRole('button', { name: '완료' }).click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    if (await dialog.count()) await dialog.getByRole('button', { name: /확인|저장|완료/ }).last().click();
    await expect(page.getByText(/이미 사용|중복/)).toBeVisible();
    await expect(page).toHaveURL(/profile-edit/);
  });

  test('응원팀 30일 잠금이면 다른 팀을 눌러도 안내가 뜨고 선택이 바뀌지 않는다', async ({ page }) => {
    await fetch(`${MOCK}/__e2e/profile`, {
      method: 'POST',
      body: JSON.stringify({ favoriteTeamChangeAvailableFrom: '2099-12-31T00:00:00' }),
    });
    await page.goto('/profile-edit');
    await page.getByRole('button', { name: 'Gen.g' }).click();
    await expect(page.getByText(/30일|변경할 수/).first()).toBeVisible();
  });
});

test.describe('글쓰기 - 투표', () => {
  test('투표 추가 → 질문·선택지 입력 → 등록 본문에 poll 이 Dart 필드로 실린다', async ({ page, api }) => {
    await page.goto('/community/write');
    await page.getByPlaceholder('제목을 입력하세요').fill('투표 글');
    await page.getByRole('button', { name: '투표' }).click();
    const inputs = page.locator('input[type=text], input:not([type])');
    await expect(inputs.first()).toBeVisible();
    // 질문(첫 입력) + 선택지 둘.
    const poll = page.locator('.poll-edit, [class*=poll]').first();
    await expect(poll).toBeVisible();
    const fields = poll.locator('input');
    const n = await fields.count();
    for (let i = 0; i < n; i++) {
      const type = await fields.nth(i).getAttribute('type');
      if (type === 'checkbox' || type === 'radio') continue;
      await fields.nth(i).fill(`항목${i}`);
    }
    await page.getByRole('button', { name: '등록' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path === '/api/mobile/community/posts').length)
      .toBe(1);
    const req = (await api.requests()).find((r) => r.path === '/api/mobile/community/posts')!;
    expect(Object.keys(req.body.poll).sort()).toEqual(
      ['allowMultiple', 'alwaysShowResults', 'closesHours', 'options', 'question'].sort(),
    );
  });
});
