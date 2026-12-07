declare global {
  interface Window {
    __wardingRefresh?: () => void;
  }
}

type RefreshWindow = { __wardingRefresh?: () => void };

export function installSoftRefresh(
  refresh: () => void,
  win: RefreshWindow = window,
): () => void {
  win.__wardingRefresh = refresh;
  return () => {
    if (win.__wardingRefresh === refresh) delete win.__wardingRefresh;
  };
}
