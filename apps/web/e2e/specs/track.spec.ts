import { expect, test } from '../support/test';

type TrackMessage = { stage: 'a'; type: 'track'; event: string; props: Record<string, string | number | boolean> };

async function tracks(bridge: { messages(): Promise<unknown[]> }): Promise<TrackMessage[]> {
  return (await bridge.messages()).filter((m): m is TrackMessage => (m as { type?: string }).type === 'track');
}

test.describe('분석 이벤트(브리지 track)', () => {
  test('문서 첫 로드는 page_view 를 보내지 않는다', async ({ page, bridge }) => {
    await page.goto('/community');
    await expect(page.getByRole('link', { name: /Thank you Dice/ })).toBeVisible();
    expect(await tracks(bridge)).toEqual([]);
  });

  test('커뮤니티 글 카드를 누르면 post_card_click 과 이동한 화면의 page_view 가 나간다', async ({ page, bridge }) => {
    await page.goto('/community');
    await page.getByRole('link', { name: /Thank you Dice/ }).click();
    await expect(page).toHaveURL(/\/community\/post\/194$/);
    await expect.poll(async () => (await tracks(bridge)).map((t) => t.event)).toContain('page_view');
    const sent = await tracks(bridge);
    const click = sent.find((t) => t.event === 'post_card_click');
    expect(click?.props).toMatchObject({ location_page: 'community', post_id: 194 });
    expect(typeof click?.props.position).toBe('number');
    const view = sent.find((t) => t.event === 'page_view');
    expect(view?.props).toEqual({ location_page: 'post_detail' });
  });
});

test.describe('track 능력이 없는 앱', () => {
  test.use({
    bridgeOptions: {
      supports: ['height', 'ready', 'navigate', 'back', 'scroll', 'navVisible', 'getPref', 'setPref'],
    },
  });

  test('아무 track 도 보내지 않는다', async ({ page, bridge }) => {
    await page.goto('/community');
    await page.getByRole('link', { name: /Thank you Dice/ }).click();
    await expect(page).toHaveURL(/\/community\/post\/194$/);
    expect(await tracks(bridge)).toEqual([]);
  });
});
