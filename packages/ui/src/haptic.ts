// 햅틱 요청. `packages/ui` 는 브리지를 모르므로 이벤트만 쏘고, 앱(`BridgeProvider`)이 받아 네이티브로 넘긴다.
// 브라우저·구앱에서는 아무도 안 받거나 브리지가 조용히 건너뛴다.

export const HAPTIC_EVENT = 'warding:haptic';

export type HapticRequest = 'selection' | 'light' | 'medium';

export const requestHaptic = (style: HapticRequest = 'selection'): void => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<HapticRequest>(HAPTIC_EVENT, { detail: style }));
};
