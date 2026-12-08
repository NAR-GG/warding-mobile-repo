import { expect, test } from '../support/test';

/**
 * 하단 네비가 떠 있을 때(`hasBottomNav`) 바닥까지 스크롤한 마지막 콘텐츠가 네비에 가려지지 않는지.
 * 세로 가운데 정렬 안내문(`.search-message`)은 화면 전체 높이를 차지하므로 제외한다.
 */
import { ROUTES } from '../support/routes';

test.use({ bridgeOptions: { hasBottomNav: true } });

for (const path of ROUTES) {
  test(`nav-audit ${path}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'webkit-iphone' && path === '/community');
    await page.goto(path);
    await page.waitForTimeout(1200);
    const r = await page.evaluate(async () => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:var(--nav-clear)';
      document.body.appendChild(probe);
      const clear = probe.getBoundingClientRect().height;
      probe.remove();
      // 스크롤 컨테이너 전부 바닥으로. 무한 스크롤 목록(`LoadMore`)은 바닥에 닿으면 다음 페이지를 붙여
      // 문서가 길어진다 — 한 번만 내리고 재면 붙는 도중의 중간 상태를 잰다(느린 CI 웹킷에서 실제로 그랬다).
      // 문서 높이가 두 번 연속 같을 때까지 다시 내린다.
      const scrollToBottom = () => {
        for (const el of Array.from(document.querySelectorAll<HTMLElement>('*'))) {
          if (el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight;
        }
        window.scrollTo(0, document.documentElement.scrollHeight);
      };
      let stable = 0;
      let prevHeight = -1;
      for (let i = 0; i < 30 && stable < 2; i++) {
        scrollToBottom();
        await new Promise((r) => setTimeout(r, 400));
        const h = document.documentElement.scrollHeight;
        stable = h === prevHeight ? stable + 1 : 0;
        prevHeight = h;
      }
      const all = Array.from(document.querySelectorAll<HTMLElement>('*'));
      const vh = window.innerHeight;
      const navTop = vh - clear;
      let worst: { bottom: number; desc: string } | null = null;
      for (const el of all) {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.position === 'sticky' || cs.visibility === 'hidden' || cs.display === 'none') continue;
        if (el.closest('dialog,[hidden],[aria-hidden="true"]')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0 || rect.width === 0) continue;
        const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '') || el.tagName === 'IMG' || el.tagName === 'BUTTON' || el.tagName === 'A';
        if (!own) continue;
        if (rect.top > vh) continue;
        if (!worst || rect.bottom > worst.bottom) worst = { bottom: rect.bottom, desc: `${el.tagName}.${(el.className || '').toString().slice(0, 40)} "${(el.textContent || '').trim().slice(0, 20)}"` };
      }
      return { clear, navTop, vh, worst };
    });
    const covered = r.worst && r.worst.bottom > r.navTop + 1 && r.worst.bottom <= r.vh + 1;
    const centered = r.worst?.desc.includes('search-message') ?? false;
    expect(covered && !centered, `${path} 마지막 콘텐츠(${r.worst?.desc})가 네비에 가려짐 — bottom ${r.worst?.bottom} > ${r.navTop}`).toBeFalsy();
  });
}
