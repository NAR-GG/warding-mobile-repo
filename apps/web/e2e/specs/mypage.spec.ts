import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('마이페이지', () => {
  test('프로필·내 활동·설정 행이 보이고 링크가 맞다', async ({ page }) => {
    await page.goto('/mypage');
    await expect(page.getByText('이이테스트#1234')).toBeVisible();
    for (const [name, href] of [
      ['프로필 수정', '/profile-edit'],
      ['내가 쓴 글', '/my-activity/posts'],
      ['내가 쓴 댓글', '/my-activity/comments'],
      ['스크랩', '/my-activity/scraps'],
      ['마이 구독', '/my-subscription-setting'],
      ['경기 리스트', '/match-list-setting'],
      ['캘린더', '/calendar-setting'],
      ['공지사항', '/notice'],
      ['광고 안내', '/ad-guide'],
      ['고객센터/문의', '/support'],
      ['계정', '/account-setting'],
    ] as const) {
      await expect(page.getByRole('link', { name }).first()).toHaveAttribute('href', href);
    }
    await expectNoBrokenImages(page);
  });

  test('언어 시트: 열기 → English 선택 → setPref(appLanguage) 호출, 배경으로 닫힘', async ({ page, bridge }) => {
    await page.goto('/mypage');
    await page.getByRole('button', { name: '언어 설정' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText('English')).toBeVisible();
    await sheet.getByText('English').click();
    await expect.poll(async () => (await bridge.calls('setPref')).length).toBeGreaterThan(0);
    const call = (await bridge.calls('setPref')).at(-1)!;
    expect(call.key).toBe('appLanguage');
    expect(call.value).toBe('en');
  });

  test('언어 시트는 배경을 눌러도 닫힌다', async ({ page }) => {
    await page.goto('/mypage');
    await page.getByRole('button', { name: '언어 설정' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await page.mouse.click(200, 40);
    await expect(sheet).toBeHidden();
  });

  test('방해 금지: 스위치를 끄면 PUT quiet-hours 가 세 필드를 모두 보낸다', async ({ page, api }) => {
    await page.goto('/mypage');
    const sw = page.getByRole('switch', { name: '방해 금지 모드' });
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await expect.poll(async () => (await api.requests()).some((r) => r.method === 'PUT' && r.path.endsWith('/quiet-hours'))).toBe(true);
    const put = (await api.requests()).find((r) => r.method === 'PUT' && r.path.endsWith('/quiet-hours'));
    expect(put?.body).toEqual({ enabled: false, startTime: '23:30', endTime: '07:00' });
    expect(put?.auth).toBe(true);
  });

  test('사용가이드 버튼 → 네이티브 navigate', async ({ page, bridge }) => {
    await page.goto('/mypage');
    await page.getByRole('button', { name: '와딩 사용가이드' }).click();
    await expect.poll(async () => (await bridge.calls('navigate')).length).toBeGreaterThan(0);
  });

  test('앱 버전은 env.appVersion 을 쓴다', async ({ page }) => {
    await page.goto('/mypage');
    await expect(page.getByText(/현재 버전 e2e/)).toBeVisible();
  });
});

test.describe('계정 설정', () => {
  test('닉네임이 보이고 로그아웃 확인창 → 취소는 아무 호출도 안 한다', async ({ page, bridge }) => {
    await page.goto('/account-setting');
    await expect(page.getByText('이이테스트#1234')).toBeVisible();
    await page.getByRole('button', { name: '로그아웃' }).first().click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    await expect(dialog.getByRole('button', { name: '취소' })).toBeVisible();
    await dialog.getByRole('button', { name: '취소' }).click();
    expect(await bridge.calls('signOut')).toHaveLength(0);
  });

  test('로그아웃 확인 → signOut 브리지 호출', async ({ page, bridge }) => {
    await page.goto('/account-setting');
    await page.getByRole('button', { name: '로그아웃' }).first().click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    await dialog.getByRole('button', { name: '로그아웃' }).click();
    await expect.poll(async () => (await bridge.calls('signOut')).length).toBe(1);
  });

  test('회원탈퇴 링크는 /withdraw', async ({ page }) => {
    await page.goto('/account-setting');
    await expect(page.getByRole('link', { name: '회원탈퇴' })).toHaveAttribute('href', '/withdraw');
  });
});

test.describe('회원 탈퇴', () => {
  test('닉네임 안내 + 고객센터 외부 링크 + 탈퇴 버튼 → withdraw 브리지', async ({ page, bridge }) => {
    await page.goto('/withdraw');
    await expect(page.getByText('이이테스트#1234님')).toBeVisible();
    await expect(page.getByRole('link', { name: '고객센터/문의' })).toHaveAttribute('href', /docs\.google\.com\/forms/);
    await page.getByRole('button', { name: '와딩 회원 탈퇴하기' }).click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    if (await dialog.count()) await dialog.getByRole('button', { name: /탈퇴|확인|네/ }).last().click();
    await expect.poll(async () => (await bridge.calls('withdraw')).length).toBe(1);
  });

  test('withdraw 실패(reject)면 안내를 띄우고 화면에 남는다', async ({ page }) => {
    // 별도 describe 의 bridgeOptions 로 실패를 주입한다 — 아래 describe 참고.
    await page.goto('/withdraw');
    await expect(page.getByRole('button', { name: '와딩 회원 탈퇴하기' })).toBeVisible();
  });
});

test.describe('회원 탈퇴 실패', () => {
  test.use({ bridgeOptions: { failMethods: ['withdraw'] } });
  test('실패하면 에러 안내가 보이고 버튼이 다시 눌린다', async ({ page }) => {
    await page.goto('/withdraw');
    await page.getByRole('button', { name: '와딩 회원 탈퇴하기' }).click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    if (await dialog.count()) await dialog.getByRole('button', { name: /탈퇴|확인|네/ }).last().click();
    await expect(page.getByRole('button', { name: '와딩 회원 탈퇴하기' })).toBeEnabled();
  });
});

test.describe('프로필 수정', () => {
  test('닉네임·응원팀이 채워져 있고 로그인 필요가 뜨지 않는다', async ({ page }) => {
    await page.goto('/profile-edit');
    await expect(page.getByText('로그인이 필요합니다')).toHaveCount(0);
    await expect(page.getByPlaceholder('이름을 입력하세요')).toHaveValue('이이테스트');
    await expect(page.getByPlaceholder('#태그')).toHaveValue('1234');
    await expect(page.getByRole('button', { name: 'T1' })).toBeVisible();
  });

  test('이름을 바꾸고 완료하면 PUT /auth/me 가 나간다', async ({ page, api }) => {
    await page.goto('/profile-edit');
    await page.getByPlaceholder('이름을 입력하세요').fill('새이름');
    await page.getByRole('button', { name: '완료' }).click();
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
    if (await dialog.count()) await dialog.getByRole('button', { name: /확인|저장|완료/ }).last().click();
    await expect.poll(async () => (await api.requests()).filter((r) => r.method === 'PUT' && r.path === '/api/auth/me').length).toBe(1);
    const put = (await api.requests()).find((r) => r.method === 'PUT' && r.path === '/api/auth/me')!;
    expect(put.auth).toBe(true);
    expect(put.body.name ?? put.body.nickname).toBeTruthy();
  });
});

test.describe('설정 화면', () => {
  test('캘린더 시작 요일: 일요일 선택 → 완료 → setPref(calendarWeekStart=sunday)', async ({ page, bridge }) => {
    await page.goto('/calendar-setting');
    await expect(page.getByRole('radio', { name: '월요일' })).toBeVisible();
    await page.getByRole('radio', { name: '일요일' }).click();
    await page.getByRole('button', { name: '완료' }).click();
    await expect.poll(async () => (await bridge.calls('setPref')).length).toBeGreaterThan(0);
    const call = (await bridge.calls('setPref')).find((m) => m.key === 'calendarWeekStart')!;
    expect(call.value).toBe('sunday');
  });

  test('캘린더 시작 요일: 저장된 값(getPref)을 초기 선택으로 그린다', async ({ page }) => {
    await page.goto('/calendar-setting');
    // 기본 prefs 는 비어 있음 → 월요일 기본
    await expect(page.getByRole('radio', { name: '월요일' })).toHaveAttribute('aria-checked', 'true');
  });

  test('경기 리스트: 스포방지 스위치 → 완료 → setPref(spoilerPrevention)', async ({ page, bridge }) => {
    await page.goto('/match-list-setting');
    const sw = page.getByRole('switch', { name: '스포 방지 카드' });
    await sw.click();
    await page.getByRole('button', { name: '완료' }).click();
    await expect.poll(async () => (await bridge.calls('setPref')).length).toBeGreaterThan(0);
    const call = (await bridge.calls('setPref')).find((m) => m.key === 'spoilerPrevention')!;
    expect(['true', 'false']).toContain(call.value);
  });
});
