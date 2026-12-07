'use client';

import { useCallback, useEffect, useState } from 'react';

import { getNotificationPermission, isSupported, onBroadcast, requestNotificationPermission } from './client';

/**
 * 알림 권한 상태 — 마이 구독 화면의 "알림 권한 안내 배너"가 쓴다(Dart
 * `SubscriptionFeedViewModel.notificationPermissionGranted`).
 *
 * **낙관적으로 허용(true)에서 시작한다** — 최초 확인 전에 배너가 잠깐 나타났다 사라지는 깜빡임을
 * 막는 Dart 와 같은 이유다. 지원하지 않는 앱·브라우저(능력 `getNotificationPermission` 없음)나 조회가
 * 실패하면 허용으로 둔다(배너를 안 띄우는 쪽이 안전한 폴백이다).
 *
 * 진입·복귀(앱 설정을 다녀온 뒤)에 다시 확인한다. `request` 는 권한을 요청하고(영구 거부면
 * 네이티브가 앱 설정을 연다) 허용되면 배너를 걷는다.
 */
export function useNotificationPermission(): { granted: boolean; request: () => void } {
  const [granted, setGranted] = useState(true);

  const refresh = useCallback(() => {
    if (!isSupported('getNotificationPermission')) return;
    getNotificationPermission().then(
      (s) => setGranted(s === 'granted'),
      () => {},
    );
  }, []);

  useEffect(() => {
    refresh();
    // 능력 목록(env)은 로드 뒤에 온다 — 처음 확인 때 아직 몰랐으면 받은 직후 다시 묻는다.
    const offEnv = onBroadcast('env', refresh);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      offEnv();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const request = useCallback(() => {
    if (!isSupported('requestNotificationPermission')) return;
    requestNotificationPermission().then(
      (s) => setGranted(s === 'granted'),
      () => {},
    );
  }, []);

  return { granted, request };
}
