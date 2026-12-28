// 브리지 공개 API. 규약(`protocol.ts`)은 Dart 쪽과 짝을 이룬다.

export {
  CHANNEL,
  EVENT_PREFIX,
} from './protocol';
export type {
  BroadcastMessage,
  CallRequest,
  CallResponse,
  NativeEnv,
  NotifyMessage,
  HapticStyle,
  OutgoingMessage,
} from './protocol';

export {
  call,
  getNativeEnv,
  getNotificationPermission,
  getPref,
  goBack,
  goBackFromSwipe,
  haptic,
  hasWebDepth,
  setBackOverride,
  installBridgeReceiver,
  isInWebView,
  isSupported,
  markSiteNavigation,
  notifyHeight,
  notifyReady,
  notifyScroll,
  onBroadcast,
  openPhotoViewer,
  pushWebDepth,
  refreshAuth,
  APP_ONLY_EVENT,
  requestNavigate,
  requestNotificationPermission,
  setNavVisible,
  setPref,
  signOut,
  startSiteSession,
  track,
  withdraw,
} from './client';

export { RECOVER_WINDOW_MS, claimRecoverAttempt } from './recoverGate';
export { usePref } from './usePref';

export { ROUTE_EVENT, canAnimatePageTransition, runPageTransition } from './pageTransition';
export type { PageDirection } from './pageTransition';
export { useNotificationPermission } from './useNotificationPermission';
export { installTabActive } from './tabActive';
export { installSoftRefresh } from './softRefresh';
export { installSwipeBack } from './swipeBack';
export { ANALYTICS_EVENT, ANALYTICS_PAGE, ANALYTICS_PROP } from './analyticsNames';
export type {
  AnalyticsEventName,
  AnalyticsPageName,
  AnalyticsPropName,
  TrackProps,
  TrackValue,
} from './analyticsNames';
