'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { notifyScroll, onBroadcast, setNavVisible } from '@/shared/bridge';

/**
 * 웹과 네이티브 하단 네비를 잇는다 — 탭 웹뷰에서만 의미가 있다(네비가 없는 화면은 앱이 무시한다).
 *
 * 1. **스크롤 → 네비 축소.** 본문 스크롤 위치를 앱에 알린다(Stage A `scroll`). 앱이 같은 규칙
 *    (`BottomNavShrinkController`: 같은 방향 12px 누적이면 뒤집고, 맨 위면 원래 크기)으로 네비를 줄이고 되돌린다.
 *    화면이 바뀌면(경로 변경) 맨 위에서 다시 시작하므로 위치를 한 번 더 알린다.
 * 2. **시트·다이얼로그 → 네비 숨김.** 열린 `<dialog>` 가 있는 동안 네비를 숨긴다(Stage A `navVisible`) —
 *    바닥 버튼이 주인공인 화면(광고 안내·AI 광고 만들기 등)도 `data-hide-nav` 요소를 그려 같은 방법으로 숨긴다 —
 *    네이티브 모달은 네비 위를 덮는다. 앱이 숨겨 줬을 때만 `data-nav-hidden` 을 세워 바닥 여백
 *    (`--nav-clear`)을 0 으로 한다. 구앱은 메시지를 모르므로(능력 `navVisible` 없음) 기존 여백 폴백이다.
 *
 * 둘 다 능력(`scroll`·`navVisible`)을 앱이 선언했을 때만 나간다 — 웹은 즉시 배포되고 앱은 업데이트를
 * 기다리므로 구앱은 아무 일도 일어나지 않는다.
 */
export function NavBridge() {
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    let last = -1;
    let pendingY = 0;
    const flush = () => {
      frame = 0;
      if (document.documentElement.dataset.nav !== '1') return;
      if (pendingY === last) return;
      last = pendingY;
      notifyScroll(pendingY);
    };
    // 문서 스크롤뿐 아니라 안쪽 세로 스크롤 영역(일정 목록 등)도 듣는다 — scroll 은 버블링하지 않아 캡처로 받는다.
    // 가로 스크롤러(칩 줄·대진표)는 세로로 넘치지 않으므로 거른다 — 그 `scrollTop`(0)이 네비를 되돌리지 않게.
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof Element) {
        if (t.scrollHeight <= t.clientHeight) return;
        pendingY = t.scrollTop;
      } else {
        pendingY = window.scrollY;
      }
      if (frame === 0) frame = requestAnimationFrame(flush);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, []);

  // 새 화면은 맨 위에서 시작한다 — 네비를 원래 크기로 되돌린다.
  useEffect(() => {
    if (document.documentElement.dataset.nav === '1') notifyScroll(window.scrollY);
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    let hidden = false;

    const sync = () => {
      const open = document.querySelector('dialog[open], [data-hide-nav]') !== null;
      if (open === hidden) return;
      // 앱이 받아 줬을 때만 상태를 바꾼다 — 아직 능력을 모르면(env 도착 전) 다음 변화 때 다시 시도한다.
      if (!setNavVisible(!open)) return;
      hidden = open;
      if (open) root.dataset.navHidden = '1';
      else delete root.dataset.navHidden;
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'data-hide-nav'] });
    sync();

    // 능력 목록이 늦게 와서 첫 sync 가 못 보냈을 수 있다 — env 를 받은 직후 다시 맞춘다.
    const offEnv = onBroadcast('env', sync);

    // 페이지가 사라질 때(뒤로가기·이동) 열린 채였으면 네비를 되돌린다.
    const restore = () => {
      if (!hidden) return;
      hidden = false;
      setNavVisible(true);
      delete root.dataset.navHidden;
    };
    window.addEventListener('pagehide', restore);

    // 탭 복귀: 네이티브는 탭을 바꿀 때 네비를 되살린다(`main_tab_shell.dart` `_select`). 웹이 기억한 숨김을
    // 버리고 다시 맞춘다 — 광고 화면(`data-hide-nav`)이나 열린 시트면 숨김을 다시 보낸다.
    const onVisible = () => {
      if (document.hidden || !hidden) return;
      hidden = false;
      delete root.dataset.navHidden;
      sync();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      observer.disconnect();
      offEnv();
      window.removeEventListener('pagehide', restore);
      document.removeEventListener('visibilitychange', onVisible);
      restore();
    };
  }, []);

  return null;
}
