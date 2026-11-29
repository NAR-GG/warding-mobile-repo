import { expect, test } from '../support/test';

/**
 * 선수 페이지 일정·응원 탭. 두 탭의 쓰기(제보·응원·한마디·신고)는 백엔드 설계 전이라 **서버로 나가지 않는다** —
 * 화면 상태만 바뀌는 것과 쓰기 요청이 0건인 것을 같이 확인한다.
 * 데이터는 `lib/{schedule,cheer}/source.ts` 의 예시 데이터라 목 API 에 새 엔드포인트가 필요 없다.
 */
const SCHEDULE = '/player/339?tab=schedule';
const CHEER = '/player/339?tab=cheer';

test.describe('선수 일정 탭', () => {
  test('날짜별 일정이 그려지고 종류 필터가 걸러 낸다', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
    await expect(page.getByText('○○ 브랜드 팬사인회')).toBeVisible();

    await page.getByRole('button', { name: '방송', exact: true }).click();
    await expect(page.getByText('월즈 응원 상영회')).toBeHidden();
    await expect(page.getByText('○○ 방송 게스트 출연')).toBeVisible();

    await page.getByRole('button', { name: '전체', exact: true }).click();
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
  });

  test('내 제보(검토 중)가 보이고, 기간 밖 일정은 더 보기로 연다', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.getByText('내 제보 · 검토 중')).toBeVisible();
    await expect(page.getByText('시즌 개막 팬 페스티벌')).toBeHidden();
    await page.getByRole('button', { name: /주 뒤 일정 1개 더 보기/ }).click();
    await expect(page.getByText('시즌 개막 팬 페스티벌')).toBeVisible();
  });

  test('제보 시트: 필수를 채워야 제출되고, 제출하면 내 카드로만 얹힌다(서버 요청 없음)', async ({ page, api }) => {
    await page.goto(SCHEDULE);
    await page.getByRole('button', { name: '일정 제보' }).click();
    const sheet = page.getByRole('dialog', { name: '일정 제보' });
    const submit = sheet.getByRole('button', { name: '제보하기' });
    await expect(submit).toBeDisabled();

    await sheet.getByRole('radio', { name: '팬 서포트·생일카페' }).click();
    await sheet.getByLabel(/제목/).fill('생일카페 오픈');
    const d = new Date(Date.now() + 9 * 3_600_000 + 5 * 86_400_000).toISOString().slice(0, 10);
    await sheet.getByLabel(/날짜/).fill(d);
    await expect(submit).toBeDisabled(); // 출처 링크가 아직 없다
    await sheet.getByLabel(/출처 링크/).fill('example.com/notice');
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(sheet).toBeHidden();
    await expect(page.getByText('생일카페 오픈')).toBeVisible();
    await expect(page.getByText('내 제보 · 검토 중')).toHaveCount(2);
    expect(await api.requests()).toEqual([]);
  });

});

test.describe('선수 응원 탭', () => {
  test('응원하기가 이번 주 응원 수를 올린다', async ({ page, api }) => {
    await page.goto(CHEER);
    const n = page.locator('.pc-week__n');
    const before = Number((await n.innerText()).replace(/,/g, ''));
    await page.getByRole('button', { name: '응원하기' }).click();
    await expect(n).toHaveText((before + 1).toLocaleString('en-US'));
    expect(await api.requests()).toEqual([]);
  });

  test('한마디: 40자 제한, 등록하면 맨 위에 "나" 로 붙고 삭제할 수 있다', async ({ page }) => {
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
    const mine = page.locator('.comment-tile', { hasText: '오늘도 화이팅' });
    await expect(mine).toBeVisible();
    await expect(mine.locator('.review-card__nickname')).toHaveText('나');

    await mine.getByRole('button', { name: '더보기' }).click();
    await page.getByRole('button', { name: '삭제하기' }).click();
    await expect(mine).toBeHidden();
  });

  test('남의 한마디 ⋯ → 신고 → 사유 선택 → 접수되면 접힌다. 기타는 상세가 있어야 제출된다', async ({ page, api }) => {
    await page.goto(CHEER);
    const msg = page.locator('.comment-tile', { hasText: '스위스 3승 가즈아' });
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

  test('일정: 내 제보가 없고, 제보를 누르면 로그인으로 보낸다', async ({ page, bridge }) => {
    await page.goto(SCHEDULE);
    await expect(page.getByText('월즈 응원 상영회')).toBeVisible();
    await expect(page.getByText('내 제보 · 검토 중')).toBeHidden();
    await page.getByRole('button', { name: '일정 제보' }).click();
    await expect.poll(async () => (await bridge.calls('navigate')).map((m) => m.route)).toContain('login');
  });

  test('응원: 응원하기를 누르면 로그인으로 보내고 수는 그대로다', async ({ page, bridge }) => {
    await page.goto(CHEER);
    const n = page.locator('.pc-week__n');
    const before = await n.innerText();
    await page.getByRole('button', { name: '응원하기' }).click();
    await expect.poll(async () => (await bridge.calls('navigate')).map((m) => m.route)).toContain('login');
    await expect(n).toHaveText(before);
  });
});
