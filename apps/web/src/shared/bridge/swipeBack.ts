// 네이티브 가장자리 스와이프 뒤로가기의 웹 쪽 입구. Dart `web_edge_swipe_back.dart` 가 부른다.
// - `__wardingCanSwipeBack()` — 드래그를 시작하기 전에 되돌아갈 곳이 있는지 묻는다(없으면 화면이 밀리지 않는다).
// - `__wardingSwipeBack({ animate })` — 손을 놓은 뒤 실제로 뒤로 간다. 스와이프는 `animate: false` 로 부른다
//   (화면이 이미 손가락으로 밀려 나갔다). 안드로이드 BACK 은 인자 없이 부른다.

type SwipeBackOptions = { animate?: boolean };

declare global {
  interface Window {
    __wardingSwipeBack?: (opts?: SwipeBackOptions) => boolean;
    __wardingCanSwipeBack?: () => boolean;
  }
}

type SwipeBackWindow = Pick<Window, '__wardingSwipeBack' | '__wardingCanSwipeBack'>;

export function installSwipeBack(
  handlers: { canBack: () => boolean; back: (opts: SwipeBackOptions) => void },
  win: SwipeBackWindow = window,
): () => void {
  const back = (opts: SwipeBackOptions = {}) => {
    if (!handlers.canBack()) return false;
    handlers.back(opts);
    return true;
  };
  const canBack = handlers.canBack;
  win.__wardingSwipeBack = back;
  win.__wardingCanSwipeBack = canBack;
  return () => {
    if (win.__wardingSwipeBack === back) delete win.__wardingSwipeBack;
    if (win.__wardingCanSwipeBack === canBack) delete win.__wardingCanSwipeBack;
  };
}
