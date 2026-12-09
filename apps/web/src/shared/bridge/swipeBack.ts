declare global {
  interface Window {
    __wardingSwipeBack?: () => boolean;
  }
}

type SwipeBackWindow = { __wardingSwipeBack?: () => boolean };

export function installSwipeBack(
  back: () => boolean,
  win: SwipeBackWindow = window,
): () => void {
  win.__wardingSwipeBack = back;
  return () => {
    if (win.__wardingSwipeBack === back) delete win.__wardingSwipeBack;
  };
}
