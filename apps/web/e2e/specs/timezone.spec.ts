import { expect, test } from '../support/test';

// 기기 시간대 — 네이티브가 쿠키 `warding_utc_offset`(분)을 심는다(`bridge_protocol.dart` 의 `kUtcOffsetCookieName`).
// 서버 시계는 Playwright 로 못 고정하므로 ① 웹이 일정 API 에 보내는 `utcOffset` 쿼리, ② 서버 시계와 무관하게
// 고정된 공지 날짜(`2026-10-15T14:17:56` 은 KST → UTC 05:17Z), ③ 26시간 차이가 나는 두 오프셋의 '오늘' 이
// 항상 다른 날이라는 점으로 검증한다.
const WEB = 'http://127.0.0.1:4300';
const setOffset = (context: import('@playwright/test').BrowserContext, value: string) =>
  context.addCookies([{ name: 'warding_utc_offset', value, url: WEB }]);

const offsetQueries = async (api: { reads(): Promise<{ path: string; query: Record<string, string> }[]> }) =>
  (await api.reads())
    .filter((r) => /\/mobile\/(schedules|matches)/.test(r.path) && !r.path.endsWith('/filters') && 'utcOffset' in r.query)
    .map((r) => r.query.utcOffset);

test.describe('기기 시간대(쿠키 warding_utc_offset)', () => {
  test('쿠키가 없으면 일정 API 에 KST(540)를 보낸다', async ({ page, api }) => {
    await page.goto('/schedule?month=2026-11&date=2026-11-04');
    await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();
    const q = await offsetQueries(api);
    // 두 프로젝트가 한 서버의 fetch 캐시를 나눠 써서 먼저 돈 쪽이 채우면 목이 못 볼 수 있다 — 다른 케이스와 같이
    // "읽힌 것은 전부 540" 으로 단언한다. 쿠키 없음 → 540 은 단위 테스트(index.server.test.ts)가 URL 로 못박는다.
    for (const v of q) expect(v).toBe('540');
  });

  for (const off of ['-480', '345', '840', '-720', '0']) {
    test(`쿠키 ${off} 이면 일정 API(캘린더·목록)에 그 값을 보낸다`, async ({ page, context, api }) => {
      await setOffset(context, off);
      await page.goto('/schedule?month=2026-11&date=2026-11-04');
      await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();
      const q = await offsetQueries(api);
      // 두 프로젝트(chromium·webkit)가 한 서버의 fetch 캐시를 나눠 써서, 먼저 돈 쪽이 채운 캘린더는 목이 못 볼 수 있다.
      // 그래서 "읽힌 것은 전부 그 오프셋" 으로 단언한다(캐시 키가 오프셋별이라 다른 값이 섞이면 실패).
      for (const v of q) expect(v).toBe(off);
    });
  }

  // 공백이 낀 값은 브라우저가 쿠키로 못 심는다(단위 테스트가 본다).
  for (const bad of ['540abc', '99999', '5.5', '', '-721', 'abc', '541', '-479', '1']) {
    test(`이상한 쿠키 ${JSON.stringify(bad)} 는 KST 로 폴백한다(쿼리에 그대로 실리지 않는다)`, async ({ page, context, api }) => {
      await setOffset(context, bad);
      await page.goto('/schedule?month=2026-11&date=2026-11-04');
      await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible();
      // 일정 캘린더는 fetch 캐시(revalidate 60)가 있어 앞선 테스트가 540 을 채웠다면 목이 읽기를 못 볼 수 있다.
      // 그래서 "540 만 있거나 아예 없음" 으로 단언한다(540 이외의 값이 실리면 실패).
      for (const q of await offsetQueries(api)) expect(q).toBe('540');
    });
  }

  test('"오늘" 칸이 오프셋을 따른다 — UTC+14 와 UTC-12 는 26시간 차이라 항상 다른 날이다', async ({ page, context }) => {
    const todayOf = async (off: string) => {
      await context.clearCookies({ name: 'warding_utc_offset' });
      await setOffset(context, off);
      await page.goto('/schedule');
      const href = await page.locator('.sc-day--today').first().getAttribute('href');
      return /date=(\d{4}-\d{2}-\d{2})/.exec(href ?? '')?.[1] ?? '';
    };
    const east = await todayOf('840');
    const west = await todayOf('-720');
    expect(east).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(west).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(east).not.toBe(west);
    // 26시간 차이라 달력상 하루 또는 이틀 차이다(실행 시각에 따라 갈린다). 하루로 못박으면 시각 의존 테스트가 된다.
    const gapDays = (Date.parse(`${east}T00:00:00Z`) - Date.parse(`${west}T00:00:00Z`)) / 86_400_000;
    expect([1, 2]).toContain(gapDays);
  });

  test('공지 날짜가 오프셋을 따른다(없으면 KST) — 서버 렌더', async ({ page, context }) => {
    const dateOf = async (id: number) => {
      await page.goto('/notice');
      const card = page.locator(`a[href="/notice/${id}"]`).first();
      return (await card.textContent()) ?? '';
    };
    // 공지 8: 2026-10-15 14:17:56 KST = 05:17:56Z
    expect(await dateOf(8)).toContain('2026.10.15'); // 기본 KST
    await setOffset(context, '-480'); // 10-14 21:17
    expect(await dateOf(8)).toContain('2026.10.14');
    await context.clearCookies({ name: 'warding_utc_offset' });
    await setOffset(context, '840'); // 10-15 19:17
    expect(await dateOf(8)).toContain('2026.10.15');
    // 공지 6: 2026-09-02 23:27:02 KST = 14:27:02Z → UTC+14 는 다음 날
    expect(await dateOf(6)).toContain('2026.09.03');
    await context.clearCookies({ name: 'warding_utc_offset' });
    await setOffset(context, '-720');
    expect(await dateOf(6)).toContain('2026.09.02');
  });

  test('하이드레이션 불일치 없이 그려진다(서버·클라이언트가 같은 오프셋)', async ({ page, context }) => {
    await setOffset(context, '-480');
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && /hydrat|did not match|mismatch/i.test(m.text())) errors.push(m.text());
    });
    page.on('pageerror', (e) => {
      if (/hydrat/i.test(e.message)) errors.push(e.message);
    });
    for (const path of ['/schedule?month=2026-11&date=2026-11-04', '/subscription-feed', '/notice', '/home']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }
    expect(errors).toEqual([]);
  });
});
