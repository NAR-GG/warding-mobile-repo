export const ROUTE_EVENT = 'warding:route';

export type PageDirection = 'forward' | 'back';

const SLIDE_MS = 280;
const COMMIT_WAIT_MS = 400;

let running = false;

export function canAnimatePageTransition(): boolean {
  if (typeof document === 'undefined') return false;
  if (running || document.hidden) return false;
  if (typeof document.body?.animate !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function runPageTransition(direction: PageDirection, navigate: () => void): void {
  if (direction === 'back' || !canAnimatePageTransition()) {
    navigate();
    return;
  }
  running = true;
  const end = () => {
    running = false;
  };
  const slide = () => {
    clearTimeout(timer);
    window.removeEventListener(ROUTE_EVENT, slide);
    const animation = document.body.animate(
      { transform: ['translateX(40%)', 'none'], opacity: [0, 1] },
      { duration: SLIDE_MS, easing: 'cubic-bezier(0.18, 0.9, 0.2, 1)' },
    );
    animation.finished.then(end, end);
  };
  const timer = setTimeout(() => {
    window.removeEventListener(ROUTE_EVENT, slide);
    end();
  }, COMMIT_WAIT_MS);
  window.addEventListener(ROUTE_EVENT, slide);
  navigate();
}
