declare global {
  interface Window {
    __wardingSwipeBack?: () => void;
  }
}

type SwipeBackWindow = { __wardingSwipeBack?: () => void };

export function installSwipeBack(
  back: () => void,
  win: SwipeBackWindow = window,
): () => void {
  win.__wardingSwipeBack = back;
  return () => {
    if (win.__wardingSwipeBack === back) delete win.__wardingSwipeBack;
  };
}
