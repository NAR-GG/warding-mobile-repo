import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('선수 페이지 피드 탭 — 공용 UI', () => {
  test('팬 평점은 최근 평점의 실데이터로 평점 화면과 같은 분포·한줄평 UI 를 그리고 상세로 링크한다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByText('하이라이트')).toBeVisible();
    await expect(page.getByText('팬 평점')).toBeVisible();
    // 평점 상세와 같은 공용 컴포넌트(클래스)가 그려진다.
    await expect(page.locator('.rating-dist')).toBeVisible();
    await expect(page.locator('.comment-tile').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /한줄평 전체/ })).toHaveAttribute(
      'href',
      '/rating/115660540726095137/8',
    );
    await expectNoBrokenImages(page);
  });

  test('최근 평점에 없는 선수는 예시 데이터라고 표시한다', async ({ page }) => {
    await page.goto('/player/3784');
    await expect(page.getByText('팬 평점')).toBeVisible();
    await expect(page.getByText(/예시 데이터/)).toBeVisible();
  });

  test('하이라이트는 공용 쇼츠 카드(hm-shorts)이고 본문 거터와 겹치지 않는다', async ({ page }) => {
    await page.goto('/player/339');
    const first = page.locator('.hm-shorts__card').first();
    await expect(first).toBeVisible();
    const box = await first.boundingBox();
    // 홈과 같은 좌우 20(= 402/375*20 ≈ 21.4px) — 거터가 이중으로 쌓이면 40 이상이 된다.
    expect(box!.x).toBeLessThan(30);
    await page.screenshot({ path: '/private/tmp/claude-501/-Volumes-Extreme-SSD-Projects-teamProject-warding/92ef97cd-0ab0-4794-8ff9-0e23a3cc204f/scratchpad/feed/feed-after.png', fullPage: true });
  });
});
