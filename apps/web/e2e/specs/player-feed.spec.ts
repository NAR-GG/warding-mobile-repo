import { expect, expectNoBrokenImages, test } from '../support/test';

test.describe('선수 페이지 피드 탭 — 공용 UI', () => {
  test('팬 평점은 선수 전체 평점(/ratings) 요약으로 평점 화면과 같은 분포·한줄평 UI 를 그리고 상세로 링크한다', async ({ page }) => {
    await page.goto('/player/339');
    await expect(page.getByText('하이라이트')).toBeVisible();
    await expect(page.getByText('팬 평점')).toBeVisible();
    await expect(page.getByText(/전체 경기 · 29명/)).toBeVisible();
    // 평점 상세와 같은 공용 컴포넌트(클래스)가 그려진다.
    await expect(page.locator('.rating-dist')).toBeVisible();
    // 서버가 작성자를 주지 않아 닉네임 자리는 스테이지·상대다.
    const tiles = page.locator('#pl-tabpanel-feed .comment-tile');
    await expect(tiles).toHaveCount(2);
    await expect(tiles.first()).toContainText('WORLDS · 스위스 3라운드 · vs T1');
    await expect(tiles.first()).toContainText('한타 이니시 좋았다');
    await expect(page.getByRole('link', { name: /한줄평 전체 5개/ })).toHaveAttribute(
      'href',
      '/rating/115660540726095137/8',
    );
    await expectNoBrokenImages(page);
  });

  test('평점이 없는 선수는 팬 평점 빈 상태 문구를 보인다 — 예시 데이터를 지어내지 않는다', async ({ page }) => {
    await page.goto('/player/3784');
    await expect(page.locator('.pl-feed')).toBeAttached();
    await expect(page.getByText('아직 팬 평점이 없어요')).toBeVisible();
    await expect(page.getByText(/예시 데이터/)).toHaveCount(0);
  });

  test('하이라이트는 공용 쇼츠 카드(hm-shorts)이고 본문 거터와 겹치지 않는다', async ({ page }) => {
    await page.goto('/player/339');
    // 카드는 SSR 에서 `<a>` 로 그려지고, 마운트 뒤 앱 웹뷰로 판정되면(`ShortsRail` 의 `inApp`) `<button>` 으로 **노드가 교체된다**.
    // 그 전에 잡은 요소는 detach 되어 `boundingBox` 가 null 이 된다 — 최종 형태(`button`)가 보일 때까지 기다린다.
    const first = page.locator('button.hm-shorts__card').first();
    await expect(first).toBeVisible();
    const box = await first.boundingBox();
    expect(box, '카드가 레이아웃에 있어야 한다').not.toBeNull();
    // 홈과 같은 좌우 20(= 402/375*20 ≈ 21.4px) — 거터가 이중으로 쌓이면 40 이상이 된다.
    expect(box!.x).toBeLessThan(30);
  });
});
