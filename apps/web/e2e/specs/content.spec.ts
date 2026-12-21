import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('공지·광고', () => {
  test('공지 목록: 고정 공지가 먼저, 링크는 /notice/{id}', async ({ page }) => {
    await page.goto('/notice');
    const first = page.getByRole('link').first();
    await expect(first).toHaveAttribute('href', '/notice/8');
    await expect(first).toContainText('고정');
    // 고정 표시 클래스(스타일 훅)가 고정 공지에만 붙는다 — 반전되면 일반 공지가 고정처럼 그려진다.
    await expect(page.locator('.notice-card--pinned')).toHaveCount(1);
    await expect(page.locator('.notice-card--pinned').first()).toContainText('고정');
  });

  test('공지 상세: 본문과 외부 링크, 뒤로', async ({ page, bridge }) => {
    await page.goto('/notice/8');
    await expect(page.getByText('이벤트 혜택')).toBeVisible();
    await expect(page.getByRole('link', { name: '@warding_lol' })).toHaveAttribute('href', /x\.com/);
    await page.getByRole('button', { name: '뒤로' }).click();
    await expect.poll(async () => (await bridge.calls('back')).length).toBe(1);
  });

  test('존재하지 않는 공지는 오류 안내(500 아님)', async ({ page }) => {
    const res = await page.goto('/notice/99999');
    expect(res?.status()).toBeLessThan(500);
    await expect(page.getByText('삭제되었거나 없는 공지입니다.')).toBeVisible();
  });

  test('광고 안내: 가격표·신청 링크(외부)', async ({ page }) => {
    await page.goto('/ad-guide');
    await expect(page.getByText('가격 (1일 기준)')).toBeVisible();
    await expect(page.getByRole('link', { name: '광고 신청하기' })).toHaveAttribute('href', /docs\.google\.com\/forms/);
    // AI 광고 만들기는 앞단인 응원 광고에만 있다.
    await expect(page.getByRole('link', { name: /AI 광고 만들기/ })).toHaveCount(0);
    await expectNoBrokenImages(page);
  });

  test('AI 광고 만들기: AI 서버 주소가 없으면 준비 중 안내', async ({ page }) => {
    await page.goto('/ads/draft');
    await expect(page.getByText('AI 광고 만들기는 아직 준비 중이에요.')).toBeVisible();
  });

  test.describe('AI 광고 만들기: 비로그인', () => {
    test.use({ auth: 'none' });

    test('입력 폼 대신 로그인 안내만 보인다', async ({ page }) => {
      await page.goto('/ads/draft');
      await expect(page.getByRole('heading', { name: '로그인이 필요해요' })).toBeVisible();
      await expect(page.getByRole('button', { name: '로그인하기' })).toBeVisible();
      await expect(page.getByText('AI 광고 만들기는 아직 준비 중이에요.')).toHaveCount(0);
    });
  });

  test('응원 광고: 3개 지면 가격(50% 할인)과 상세 보기 → ad-guide', async ({ page }) => {
    await page.goto('/cheer-ad');
    for (const price of ['30,000원', '20,000원', '10,000원']) await expect(page.getByText(price).first()).toBeVisible();
    await expect(page.getByRole('link', { name: '상세 보기' })).toHaveAttribute('href', '/ad-guide');
    await expect(page.getByRole('link', { name: /AI 광고 만들기/ })).toHaveAttribute('href', '/ads/draft');
    await expectNoBrokenImages(page);
  });

  // 바닥 버튼이 주인공인 광고 화면은 네이티브 하단 네비를 숨긴다(`data-hide-nav` → Stage A `navVisible`).
  for (const path of ['/cheer-ad', '/ad-guide', '/ads/draft']) {
    test(`${path}: 하단 네비를 숨긴다(navVisible false)`, async ({ page, bridge }) => {
      await page.goto(path);
      await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible).at(-1)).toBe(false);
      await expect(page.locator('html')).toHaveAttribute('data-nav-hidden', '1');
    });
  }

  test('다른 탭에 갔다 돌아오면 숨김을 다시 보낸다(네이티브는 탭 전환 때 네비를 되살린다)', async ({ page, bridge }) => {
    await page.goto('/cheer-ad');
    await expect.poll(async () => (await bridge.calls('navVisible')).length).toBe(1);
    await page.evaluate(() => {
      const w = window as unknown as { __wardingSetTabActive?: (active: boolean) => void };
      w.__wardingSetTabActive?.(false);
      w.__wardingSetTabActive?.(true);
    });
    await expect.poll(async () => (await bridge.calls('navVisible')).map((m) => m.visible)).toEqual([false, false]);
    await expect(page.locator('html')).toHaveAttribute('data-nav-hidden', '1');
  });
});

test.describe('내 선수·선수 상세·평점', () => {
  test('내 선수: 구독한 선수 행과 검색창', async ({ page }) => {
    await page.goto('/my-players');
    await expect(page.getByText('내 선수').first()).toBeVisible();
    await expect(page.getByPlaceholder('선수 검색')).toBeVisible();
    await expectNoBrokenImages(page);
  });

  test('선수 상세: 히어로·탭 5개(기본 피드)', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByRole('heading', { name: 'Canna' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: '선수 페이지 탭' }).getByRole('tab')).toHaveCount(5);
    await expectNoBrokenImages(page);
  });

  test('선수 상세: 구독 → 시트에서 알림 토글 확인 후 구독하기', async ({ page, api }) => {
    await page.goto('/player/339');
    await page.getByRole('button', { name: 'Canna 구독' }).click();
    const sheet = page.getByRole('dialog', { name: 'Canna 구독' });
    await expect(sheet.getByRole('switch', { name: '솔랭 시작 알림' })).toBeVisible();
    await expect(sheet.getByRole('switch', { name: '솔랭 종료 알림' })).toBeVisible();
    await sheet.getByRole('button', { name: '구독하기' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'POST' && r.path.endsWith('/me/player-subscriptions')).length)
      .toBe(1);
    expect((await api.requests()).find((r) => r.method === 'POST')!.body).toEqual({ playerId: 339 });
  });

  test('평점 화면: 분포·남기기 시트(별점 3.5 → 등록 → PUT my-rating {rating:4(정수), comment})', async ({ page, api }) => {
    await page.goto('/rating/117030752644841644/1');
    await expect(page.getByText('GEN Kiin').first()).toBeVisible();
    await page.getByRole('button', { name: '평점 남기기' }).click();
    const sheet = page.getByRole('dialog', { name: '평점·코멘트 남기기' });
    await sheet.getByPlaceholder('선수의 활약에 대한 의견을 남겨보세요.').fill('e2e 한줄평');
    await page.waitForTimeout(400);
    await page.screenshot({ path: process.env.E2E_SHOT_DIR ? `${process.env.E2E_SHOT_DIR}/rating-sheet.png` : '/tmp/rating-sheet.png' });
    await sheet.locator('input[type=range]').fill('3.5');
    await sheet.getByRole('button', { name: '등록하기' }).click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.method === 'PUT' && r.path.includes('my-rating')).length)
      .toBe(1);
    const put = (await api.requests()).find((r) => r.method === 'PUT' && r.path.includes('my-rating'))!;
    // Dart `putMyRating` 은 {rating:int, comment} — 별점 UI 는 0.5 단위지만 저장은 반올림한 정수다(3.5 → 4).
    expect(put.body).toEqual({ rating: 4, comment: 'e2e 한줄평' });
  });
});

test.describe('구독', () => {
  test('마이 구독 피드: 필터 칩·삭제 확인창, 설정 링크', async ({ page }) => {
    await page.goto('/subscription-feed');
    await page.getByRole('button', { name: '알림 메뉴' }).click();
    await expect(page.getByRole('menuitemradio', { name: '알림 설정' })).toBeVisible();
    await expect(page.getByRole('menuitemradio', { name: '알림 삭제' })).toBeVisible();
    await expect(page.getByRole('menuitemradio', { name: '읽지 않은 알림' })).toBeVisible();
    await page.getByRole('button', { name: '알림 메뉴' }).click();
    for (const name of ['전체', '세트 시작', '세트 종료', '라이브 이벤트']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: '전체', exact: true }).click();
    await expect(page.getByRole('menuitemradio')).toHaveCount(3);
    await page.getByRole('menuitemradio', { name: '선수' }).click();
    await expect(page.getByRole('button', { name: '선수', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: '활동' })).toBeVisible();
  });

  test('구독 설정: 팀·선수 탭, 구독/구독중 토글', async ({ page, api }) => {
    await page.goto('/subscription-settings');
    await expect(page.getByRole('tab', { name: '팀' })).toBeVisible();
    await page.getByRole('button', { name: '구독', exact: true }).first().click();
    await expect
      .poll(async () => (await api.requests()).filter((r) => r.path.includes('subscriptions')).length)
      .toBeGreaterThan(0);
    await page.getByRole('tab', { name: '선수' }).click();
    await expect(page.getByRole('tab', { name: '선수' })).toHaveAttribute('aria-selected', 'true');
  });

  test('마이 구독 설정: 팀/선수 탭, 알림 스위치 3개, 완료', async ({ page }) => {
    await page.goto('/my-subscription-setting');
    await expect(page.getByRole('switch', { name: '세트 시작 알림' })).toBeVisible();
    await expect(page.getByRole('switch', { name: '세트 종료 알림' })).toBeVisible();
    await expect(page.getByRole('switch', { name: '라이브 이벤트 알림' })).toBeVisible();
    await page.getByRole('tab', { name: '선수' }).click();
    await expect(page.getByRole('tab', { name: '선수' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('link', { name: /팀\/ 선수 구독 관리/ })).toHaveAttribute('href', '/subscription-settings');
  });

  test('알림 권한이 허용이면 배너가 없고 getNotificationPermission 을 한 번 묻는다', async ({ page, bridge }) => {
    await page.goto('/subscription-feed');
    await expect.poll(async () => (await bridge.calls('getNotificationPermission')).length).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: /알림 권한|권한/ })).toHaveCount(0);
  });
});

test.describe('구독 - 알림 권한 거부', () => {
  test.use({ bridgeOptions: { notificationPermission: 'denied' } });
  test('배너가 보이고 누르면 requestNotificationPermission 호출', async ({ page, bridge }) => {
    await page.goto('/subscription-feed');
    const banner = page.locator('.sf-perm__banner');
    await expect(banner).toBeVisible();
    await banner.click();
    await expect.poll(async () => (await bridge.calls('requestNotificationPermission')).length).toBe(1);
  });
});
