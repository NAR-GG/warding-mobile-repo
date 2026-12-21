'use client';

import { SkeletonBox } from 'warding-ui';

import { NotificationSettingsHeader } from './NotificationSettingsHeader';

export function NotificationSettingsSkeleton() {
  return (
    <>
      <NotificationSettingsHeader />
      <div className="ns-page">
        <SkeletonBox w="full" h={148} r={12} />
        <SkeletonBox w="full" h={104} r={12} />
      </div>
    </>
  );
}
