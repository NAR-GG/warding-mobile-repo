/**
 * 화면 전환 애니메이션 — 네이티브 `MaterialPageRoute`(iOS 에서는 Cupertino 슬라이드)의 웹 구현.
 *
 * 같은 탭 웹뷰 안에서 `WebLink` 로 이동하면 네이티브 push 와 같은 모양으로 새 화면이 오른쪽에서
 * 들어오고 이전 화면이 1/3 왼쪽으로 밀린다. 뒤로가기는 역방향이다(`globals.css` 의 `vt-*`).
 *
 * **View Transitions API 를 쓴다.** 라우트가 바뀌는 순간 문서 전체를 스냅샷으로 떠서 두 장을
 * 움직이므로 Next 라우터·`loading.tsx` 스켈레톤과 충돌하지 않는다(스켈레톤이 새 화면으로 찍힌다).
 * 지원하지 않는 웹뷰(iOS 18 미만)나 '동작 줄이기'에서는 전환 없이 즉시 이동한다 — 기능은 같다.
 */

/** 라우트(경로)가 바뀐 직후 `NavClearProvider` 가 쏘는 이벤트. 전환이 새 화면이 그려진 뒤에 시작하게 한다. */
export const ROUTE_EVENT = 'warding:route';

export type PageDirection = 'forward' | 'back';

type ViewTransitionLike = {
  finished: Promise<unknown>;
  ready?: Promise<unknown>;
  updateCallbackDone?: Promise<unknown>;
  skipTransition?: () => void;
};
type DocWithVT = Document & { startViewTransition?: (cb: () => Promise<void> | void) => ViewTransitionLike };

/**
 * 새 화면이 이 안에 커밋되지 않으면 애니메이션을 포기한다. 라우트가 안 바뀌거나 이벤트를 놓쳐도
 * 전환이 멈추지 않게 하는 상한을 겸한다.
 *
 * 전환 콜백이 도는 동안 브라우저는 **렌더링을 멈추고 이전 화면 스냅샷을 그대로 보여 준다.** 서버가
 * 느리면 그 시간 내내 이전 화면이 얼어 있어 — `loading.tsx` 스켈레톤이 있어도 — 사용자는 아무 일도
 * 일어나지 않는 것으로 본다. 그래서 짧게만 기다리고, 늦으면 전환을 건너뛰어(`skipTransition`)
 * 렌더를 풀어 준다. 이동은 이미 시작돼 있으므로 스켈레톤이 바로 뜨고 도착하면 평소처럼 바뀐다.
 * 값은 빠른 응답에서는 애니메이션이 유지되고 느린 응답에서는 멈춘 구간이 짧도록 잡았다 —
 * 실기기에서 조정할 수 있다.
 */
const COMMIT_WAIT_MS = 250;

let running = false;

/** 이 웹뷰가 전환 애니메이션을 낼 수 있고 사용자가 막지 않았는가. */
export function canAnimatePageTransition(): boolean {
  if (typeof document === 'undefined') return false;
  if (running || document.hidden) return false;
  if (typeof (document as DocWithVT).startViewTransition !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * [navigate] 를 전환 안에서 실행한다. 지원하지 않으면 그냥 실행한다.
 *
 * [navigate] 는 라우트를 바꾸는 호출(`router.push`, `history.back`)이다. 라우트가 바뀌고 새 화면이
 * 커밋될 때까지 기다린 뒤 전환이 끝난다.
 */
export function runPageTransition(direction: PageDirection, navigate: () => void): void {
  if (!canAnimatePageTransition()) {
    navigate();
    return;
  }
  const root = document.documentElement;
  running = true;
  root.dataset.vt = direction;

  let transition: ViewTransitionLike | undefined;
  try {
    transition = (document as DocWithVT).startViewTransition!(
      () =>
        new Promise<void>((resolve) => {
          let done = false;
          // 커밋이 늦다 — 전환을 건너뛰어 렌더를 풀고 스켈레톤이 보이게 한다(이동은 이미 진행 중).
          const giveUp = () => {
            if (done) return;
            done = true;
            window.removeEventListener(ROUTE_EVENT, finish);
            clearTimeout(timer);
            resolve();
            transition?.skipTransition?.();
          };
          const finish = () => {
            if (done) return;
            done = true;
            window.removeEventListener(ROUTE_EVENT, finish);
            clearTimeout(timer);
            // 새 화면 DOM 이 반영된 뒤에 스냅샷을 뜬다. 콜백이 도는 동안 렌더링이 멈춰 있어서
            // `requestAnimationFrame` 은 쓸 수 없다(안 불려서 전환이 시간 상한까지 멈춘다) — 타이머로 한 틱만 양보한다.
            setTimeout(() => resolve(), 30);
          };
          const timer = setTimeout(giveUp, COMMIT_WAIT_MS);
          window.addEventListener(ROUTE_EVENT, finish);
          navigate();
        }),
    );
  } catch {
    running = false;
    delete root.dataset.vt;
    navigate();
    return;
  }

  const swallow = () => undefined;
  transition.ready?.catch(swallow);
  transition.updateCallbackDone?.catch(swallow);

  const end = () => {
    running = false;
    delete root.dataset.vt;
  };
  transition.finished.then(end, end);
}
