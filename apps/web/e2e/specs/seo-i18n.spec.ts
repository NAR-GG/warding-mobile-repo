import { expect, test } from '../support/test';

const head = (page: import('@playwright/test').Page) =>
  page.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    alternates: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => l.getAttribute('hreflang')),
  }));

test.describe('SEO 영어 URL', () => {
  test('/en 은 영어 랜딩이고 canonical·hreflang 이 짝을 이룬다', async ({ page }) => {
    await page.goto('/en');
    const h = await head(page);
    expect(h.lang).toBe('en');
    expect(h.title).toMatch(/^Warding/);
    expect(h.canonical).toBe('https://warding.kr/en');
    expect(h.alternates).toEqual(expect.arrayContaining(['ko-KR', 'en', 'x-default']));
  });

  test('/vi 는 베트남어 랜딩이고 canonical·hreflang 이 짝을 이룬다', async ({ page }) => {
    await page.goto('/vi');
    const h = await head(page);
    expect(h.lang).toBe('vi');
    expect(h.canonical).toBe('https://warding.kr/vi');
    expect(h.alternates).toEqual(expect.arrayContaining(['ko-KR', 'en', 'vi', 'x-default']));
  });

  test('/ 는 한국어 랜딩이다', async ({ page }) => {
    await page.goto('/');
    const h = await head(page);
    expect(h.lang).toBe('ko');
    expect(h.canonical).toBe('https://warding.kr');
  });

  test('/en/player/[id] 는 영어 제목과 영어 canonical 을 갖는다', async ({ page }) => {
    await page.goto('/en/player/339');
    const h = await head(page);
    expect(h.lang).toBe('en');
    expect(h.title).toMatch(/player profile \| Warding$/);
    expect(h.canonical).toBe('https://warding.kr/en/player/339');
  });

  test('없는 상세는 noindex 다(소프트 404 방지)', async ({ page }) => {
    for (const path of ['/player/999999', '/community/post/999999', '/notice/999999', '/match/999999']) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    }
  });

  test('개인 화면은 noindex, 공개 화면은 index 다', async ({ page }) => {
    await page.goto('/mypage');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.goto('/schedule');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/);
  });

  test('사이트맵은 영어·베트남어 URL 을 담는다', async ({ page }) => {
    const xml = await (await page.request.get('/sitemap.xml')).text();
    expect(xml).toContain('https://warding.kr/en</loc>');
    expect(xml).toContain('https://warding.kr/vi</loc>');
    expect(xml).toContain('hreflang="en"');
    expect(xml).toContain('hreflang="vi"');
  });
});
