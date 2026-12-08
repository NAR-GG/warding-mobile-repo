import { expect, test } from '../support/test';

/**
 * 선수 페이지 응원 탭 — **실제 API 연결**(`GET/POST /api/mobile/players/{id}/cheers`·`cheer-messages`).
 * 데이터·상태는 목 서버의 `cheerRoutes.mjs`(합성 — 실서버 선수 339 는 응원이 비어 있다)이고, 쓰기 요청의 본문은
 * `api.requests()` 로 단언한다. 신고는 아직 서버로 가지 않는다(모바일 신고 엔드포인트가 스펙에 없다).
 */
const CHEER = '/player/339?tab=cheer';
const P = '/api/mobile/players/339';

const num = async (loc: import('@playwright/test').Locator) => Number((await loc.innerText()).replace(/,/g, ''));

test.describe('선수 응원 탭(API)', () => {
  test('서버 값이 그려진다 — 이번 주 응원은 히어로와 같고, 랭킹 3명 + 내 줄(18위)', async ({ page }) => {
    await page.goto(CHEER);
    await expect(page.locator('.pc-week__n')).toHaveText('1,234');
    await expect(page.getByTestId('weekly-cheer')).toHaveText('1,234');
    await expect(page.locator('.pc-rank__row')).toHaveCount(4);
    await expect(page.locator('.pc-rank__row').first()).toContainText('탑신병자');
    const me = page.locator('.pc-rank__row--me');
    await expect(me).toContainText('나');
    await expect(me).toContainText('18');
    await expect(me).toContainText('41');
    await expect(page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '스위스 3승 가즈아' })).toBeVisible();
  });

  test('응원하기 연타는 낙관적으로 올리고 모아서 count 로 한 번 보낸다', async ({ page, api }) => {
    await page.goto(CHEER);
    const n = page.locator('.pc-week__n');
    const button = page.getByRole('button', { name: '응원하기' });
    for (let i = 0; i < 3; i += 1) await button.click();
    await expect(n).toHaveText('1,237'); // 서버 응답을 기다리지 않고 바로 오른다
    await expect.poll(async () => (await api.requests()).filter((r) => r.path === `${P}/cheers`).length).toBe(1);
    const sent = (await api.requests()).filter((r) => r.path === `${P}/cheers`);
    expect(sent).toEqual([expect.objectContaining({ method: 'POST', body: { count: 3 }, auth: true })]);
    await expect(n).toHaveText('1,237'); // 서버 합계(1234+3)와 같다
    await expect(page.locator('.pc-rank__row--me')).toContainText('44'); // 내 응원 41+3
  });

  test('한마디: 40자 제한, 등록하면 서버가 준 글이 맨 위에 "나" 로 붙고 삭제할 수 있다', async ({ page, api }) => {
    await page.goto(CHEER);
    await page.getByRole('button', { name: '한마디 남기기', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: '응원 한마디 남기기' });
    const input = sheet.getByPlaceholder(/한마디 \(40자\)/);
    const submit = sheet.getByRole('button', { name: '등록' });
    await expect(submit).toBeDisabled();
    await input.fill('가'.repeat(50));
    await expect(input).toHaveValue('가'.repeat(40));
    await expect(sheet.locator('.rating-sheet__counter')).toHaveText('40/40');

    await input.fill('오늘도 화이팅');
    await submit.click();
    await expect(sheet).toBeHidden();
    const mine = page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '오늘도 화이팅' });
    await expect(mine).toBeVisible();
    await expect(mine.locator('.review-card__nickname')).toHaveText('나');
    await expect(page.locator('#pl-tabpanel-cheer .comment-tile').first()).toContainText('오늘도 화이팅');
    expect((await api.requests()).filter((r) => r.path === `${P}/cheer-messages`)).toEqual([
      expect.objectContaining({ method: 'POST', body: { body: '오늘도 화이팅' }, auth: true }),
    ]);

    await mine.getByRole('button', { name: '더보기' }).click();
    await page.getByRole('button', { name: '삭제하기' }).click();
    await expect(mine).toBeHidden();
    const del = (await api.requests()).filter((r) => r.method === 'DELETE');
    expect(del.map((r) => r.path)).toEqual([`${P}/cheer-messages/31`]);
  });

  test('편집 차단 회원(403 PLAYER_FAN_EDIT_BLOCKED)은 로그인으로 쫓겨나지 않고 안내만 본다', async ({ page, bridge }) => {
    await page.goto(CHEER);
    await page.getByRole('button', { name: '한마디 남기기', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: '응원 한마디 남기기' });
    await sheet.getByPlaceholder(/한마디 \(40자\)/).fill('차단');
    await sheet.getByRole('button', { name: '등록' }).click();
    await expect(page.getByText('편집이 제한됐어요')).toBeVisible();
    expect((await bridge.calls('navigate')).map((m) => m.route)).not.toContain('login');
    await expect(page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '차단' })).toHaveCount(0);
  });

  test('공감: 누르면 서버에 PUT 하고 개수가 오르며, 다시 누르면 DELETE 로 되돌린다', async ({ page, api }) => {
    await page.goto(CHEER);
    const msg = page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '스위스 3승 가즈아' });
    const like = msg.locator('.pc-like');
    await expect(like).toHaveText('31');
    await like.click();
    await expect(like).toHaveText('32');
    await expect(like).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await api.requests()).length).toBe(1);
    await like.click();
    await expect(like).toHaveText('31');
    await expect(like).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await api.requests()).length).toBe(2);
    expect((await api.requests()).map((r) => [r.method, r.path])).toEqual([
      ['PUT', `${P}/cheer-messages/29/like`],
      ['DELETE', `${P}/cheer-messages/29/like`],
    ]);
  });

  test('한마디가 한 페이지(20개)를 넘으면 더 보기로 이어 받는다', async ({ page, api }) => {
    await page.goto(CHEER);
    await expect(page.locator('#pl-tabpanel-cheer .comment-tile')).toHaveCount(20);
    await expect(page.getByText('23개')).toBeVisible();
    await page.getByRole('button', { name: '한마디 더 보기' }).click();
    await expect(page.locator('#pl-tabpanel-cheer .comment-tile')).toHaveCount(23);
    await expect(page.getByRole('button', { name: '한마디 더 보기' })).toBeHidden();
    const reads = (await api.reads()).filter((r) => r.path === `${P}/cheer-messages`);
    expect(reads.some((r) => r.query.cursor !== undefined)).toBe(true);
  });

  test('남의 한마디 ⋯ → 신고 → 사유 선택 → 접수되면 접힌다(서버로는 아직 가지 않는다)', async ({ page, api }) => {
    await page.goto(CHEER);
    const msg = page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '스위스 3승 가즈아' });
    await msg.getByRole('button', { name: '더보기' }).click();
    await page.getByRole('button', { name: '신고하기' }).click();

    const sheet = page.getByRole('dialog', { name: '신고 사유' });
    const submit = sheet.getByRole('button', { name: '신고하기' });
    await expect(submit).toBeDisabled();
    await sheet.getByRole('radio', { name: '기타' }).click();
    await expect(submit).toBeDisabled();
    await sheet.getByPlaceholder('어떤 점이 문제인지 알려주세요').fill('도배 같아요');
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(page.getByText('신고한 한마디예요')).toBeVisible();
    await expect(page.getByText('스위스 3승 가즈아')).toBeHidden();
    expect(await api.requests()).toEqual([]);
  });
});

test.describe('비회원', () => {
  test.use({ auth: 'none' });

  test('값은 보이고 내 줄은 없다. 응원하기·한마디·공감은 로그인으로 보내고 서버 요청이 없다', async ({ page, api, bridge }) => {
    await page.goto(CHEER);
    const n = page.locator('.pc-week__n');
    await expect(n).toHaveText('1,234');
    await expect(page.locator('.pc-rank__row')).toHaveCount(3);
    await expect(page.locator('.pc-rank__row--me')).toHaveCount(0);

    await page.getByRole('button', { name: '응원하기' }).click();
    await expect.poll(async () => (await bridge.calls('navigate')).map((m) => m.route)).toContain('login');
    expect(await num(n)).toBe(1234);

    await page.locator('#pl-tabpanel-cheer .comment-tile', { hasText: '스위스 3승 가즈아' }).locator('.pc-like').click();
    await page.getByRole('button', { name: '한마디 남기기', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '응원 한마디 남기기' })).toBeHidden();
    expect(await api.requests()).toEqual([]);
  });
});
