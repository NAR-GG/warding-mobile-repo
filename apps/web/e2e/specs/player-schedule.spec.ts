import { expect, test } from '../support/test';

/**
 * 선수 페이지 일정 탭 — 실제 API 연결(`GET /api/mobile/players/{id}/schedule`, `POST .../schedule-reports`).
 * 목 API(`mock-api/scheduleRoutes.mjs`)는 오늘 기준 상대 날짜로 경기 1건·팬 일정·내 제보를 준다.
 * 제보는 웹 서버(서버 액션)가 목으로 보내므로 `api.requests()` 로 본문을 단언한다.
 */
const SCHEDULE = '/player/339?tab=schedule';
const SCHEDULE_PATH = '/api/mobile/players/339/schedule';

const kstDay = (offset: number) => new Date(Date.now() + 9 * 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);

test.describe('선수 일정 탭(로그인)', () => {
  test('경기는 공식 카드(팀·리그 · 라운드), 팬 일정과 함께 날짜별로 그려지고 종류 필터가 걸러 낸다', async ({ page }) => {
    await page.goto(SCHEDULE);
    const match = page.locator('.ps-ev', { hasText: 'MKOI vs KC' });
    await expect(match).toBeVisible();
    await expect(match.getByText('LEC · 1주 차')).toBeVisible();
    await expect(match.getByText('공식')).toBeVisible();
    await expect(match.getByText('17:00')).toBeVisible();
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();

    await page.getByRole('button', { name: '방송', exact: true }).click();
    await expect(page.getByText('월즈 응원 상영회')).toBeHidden();
    await expect(page.getByText('방송 게스트 출연')).toBeVisible();

    await page.getByRole('button', { name: '경기', exact: true }).click();
    await expect(match).toBeVisible();
    await expect(page.getByText('방송 게스트 출연')).toBeHidden();

    await page.getByRole('button', { name: '전체', exact: true }).click();
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
  });

  test('서버가 본인에게 준 검토 중 일정이 보이고, 기간 밖은 더 보기, 지난 일정은 접혀 있다', async ({ page }) => {
    await page.goto(SCHEDULE);
    const mine = page.locator('.ps-ev', { hasText: '브랜드 팬사인회' });
    await expect(mine.getByText('내 제보 · 검토 중')).toBeVisible();
    await expect(page.getByText('시즌 개막 팬 페스티벌')).toBeHidden();
    await page.getByRole('button', { name: /주 뒤 일정 1개 더 보기/ }).click();
    await expect(page.getByText('시즌 개막 팬 페스티벌')).toBeVisible();

    await expect(page.getByText('팬 사인회', { exact: true })).toBeHidden();
    await page.getByRole('button', { name: '지난 일정 보기' }).click();
    await expect(page.getByText('팬 사인회', { exact: true })).toBeVisible();
  });

  test('일정 API 는 한 번만 부르고, 기간은 지난 2주부터 서버 상한(62일) 안이다', async ({ page, api }) => {
    await page.goto(SCHEDULE);
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
    const reads = (await api.reads()).filter((r) => r.path === SCHEDULE_PATH);
    expect(reads.length).toBe(1);
    const { from, to } = reads[0]!.query;
    expect(from).toBe(kstDay(-14));
    expect((Date.parse(to!) - Date.parse(from!)) / 86_400_000).toBeLessThanOrEqual(62);
    expect(await api.misses()).not.toContain(SCHEDULE_PATH);
  });

  test('제보: 필수를 채워야 제출되고, 서버로 보내 접수되면 내 카드로 얹힌다', async ({ page, api }) => {
    await page.goto(SCHEDULE);
    await page.getByRole('button', { name: '일정 제보' }).click();
    const sheet = page.getByRole('dialog', { name: '일정 제보' });
    const submit = sheet.getByRole('button', { name: '제보하기' });
    await expect(submit).toBeDisabled();

    await sheet.getByRole('radio', { name: '팬 서포트·생일카페' }).click();
    await sheet.getByLabel(/제목/).fill(' 생일카페 오픈 ');
    const d = kstDay(5);
    await sheet.getByLabel(/날짜/).fill(d);
    await expect(submit).toBeDisabled(); // 출처 링크가 아직 없다(서버 필수)
    await sheet.getByLabel('시간').fill('14:30');
    await sheet.getByLabel(/장소/).fill('홍대');
    await sheet.getByLabel(/출처 링크/).fill('example.com/notice');
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(sheet).toBeHidden();
    await expect(page.getByText('제보했어요. 검토 후 공개돼요')).toBeVisible();
    await expect(page.locator('.ps-ev', { hasText: '생일카페 오픈' }).getByText('내 제보 · 검토 중')).toBeVisible();

    const writes = (await api.requests()).filter((w) => w.path === `${SCHEDULE_PATH}-reports`);
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      method: 'POST',
      auth: true,
      body: {
        category: 'FAN_SUPPORT',
        title: '생일카페 오픈',
        date: d,
        time: '14:30',
        place: '홍대',
        sourceUrl: 'https://example.com/notice',
      },
    });
  });

  test('제보: 시간·장소를 비우면 본문에 싣지 않고, 새로고침하면 서버가 준 내 제보가 보인다', async ({ page, api }) => {
    await page.goto(SCHEDULE);
    await page.getByRole('button', { name: '일정 제보' }).click();
    const sheet = page.getByRole('dialog', { name: '일정 제보' });
    await sheet.getByRole('radio', { name: '인터뷰' }).click();
    await sheet.getByLabel(/제목/).fill('팬 인터뷰 공개');
    await sheet.getByLabel(/날짜/).fill(kstDay(6));
    await sheet.getByLabel(/출처 링크/).fill('https://example.com/i');
    await sheet.getByRole('button', { name: '제보하기' }).click();
    await expect(sheet).toBeHidden();

    const [w] = (await api.requests()).filter((x) => x.path === `${SCHEDULE_PATH}-reports`);
    expect(w?.body).toEqual({
      category: 'INTERVIEW',
      title: '팬 인터뷰 공개',
      date: kstDay(6),
      sourceUrl: 'https://example.com/i',
    });

    await page.reload();
    await expect(page.locator('.ps-ev', { hasText: '팬 인터뷰 공개' }).getByText('내 제보 · 검토 중')).toBeVisible();
  });
});

test.describe('선수 일정 탭(비회원)', () => {
  test.use({ auth: 'none' });

  test('내 제보가 없고, 제보를 누르면 로그인으로 보낸다(서버 요청 없음)', async ({ page, bridge, api }) => {
    await page.goto(SCHEDULE);
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
    await expect(page.getByText('내 제보 · 검토 중')).toBeHidden();
    await page.getByRole('button', { name: '일정 제보' }).click();
    await expect.poll(async () => (await bridge.calls('navigate')).map((m) => m.route)).toContain('login');
    expect((await api.requests()).filter((w) => w.path.endsWith('schedule-reports'))).toEqual([]);
  });
});
