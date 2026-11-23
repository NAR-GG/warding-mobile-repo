'use client';

import { useEffect, useState } from 'react';

import { onBroadcast } from '@/shared/bridge';

/**
 * 앱정보 행. 버전은 네이티브가 Stage B `env` 로 알려 준다(`appVersion`,
 * `1.0.42+92`). **표시용으로만 쓴다** — 기능 판정은 `isSupported` 가 한다.
 * 빌드 번호(`+92`)는 Dart 마이페이지와 같이 떼어 낸다. 아직 못 받았으면 빈 줄이다.
 *
 * '최신 버전입니다.' 는 네이티브도 판정 없이 고정 문구로 보인다(같은 동작).
 */
export function AppInfo() {
  const [version, setVersion] = useState('');

  useEffect(
    () =>
      onBroadcast('env', (m) => {
        const v = m.env.appVersion;
        if (v) setVersion(v.split('+')[0]);
      }),
    [],
  );

  return (
    <div className="mpg-appinfo">
      <span className="mpg-appinfo__title">앱정보</span>
      <span className="mpg-appinfo__ver">
        <span>최신 버전입니다.</span>
        <span>{version === '' ? '' : `(현재 버전 ${version})`}</span>
      </span>
    </div>
  );
}
