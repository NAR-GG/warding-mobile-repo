'use client';

import { useTranslations } from 'next-intl';

import { useNotificationPermission } from '@/shared/bridge';

/**
 * 알림 권한 미허용 안내 배너 — Dart `subscription_screen.dart` 의 `NarBanner`(벨 아이콘 + 안내 문구).
 *
 * 온보딩을 건너뛰었거나 '허용 안 함'을 눌러 권한이 없는 동안 계속 보이고, 누르면 권한을 요청한다
 * (영구 거부 상태면 네이티브가 앱 설정을 연다). 허용이면 아무것도 그리지 않는다 — 앱이 이 기능을
 * 모르는 구버전이거나 브라우저면 허용으로 보므로 배너가 뜨지 않는다(웹 폴백).
 * 위 여백 14 는 Dart 의 `Padding(top: 14 * scale)` 이다.
 */
export function NotificationPermissionBanner() {
  const t = useTranslations('subscriptionFeed');
  const { granted, request } = useNotificationPermission();
  if (granted) return null;
  return (
    <div className="sf-perm">
      <button type="button" className="hm-banner sf-perm__banner" onClick={request}>
        <img className="sf-perm__icon" src="/icons/bell.svg" alt="" />
        <span className="hm-banner__text">{t('enableNotificationPermission')}</span>
      </button>
    </div>
  );
}
