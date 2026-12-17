'use client';

import { useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from 'warding-ui';

import { APP_ONLY_EVENT } from '@/shared/bridge';

/**
 * 앱에서만 되는 동작(로그인 등)을 브리지 없는 브라우저에서 부르면 앱 설치 QR 을 띄운다.
 *
 * 브리지 클라이언트가 `APP_ONLY_EVENT` 를 쏘면 여기서 받는다. QR 이 가리키는 곳은
 * 이 사이트의 스마트 링크(`/download`, `app/download/route.ts`)다 —
 * 기기를 보고 App Store·Play 로 보낸다. 다른 링크 서비스를 쓰게 되면 `NEXT_PUBLIC_APP_INSTALL_URL` 로 덮는다.
 */
export function AppOnlyDialog() {
  const t = useTranslations('appOnly');
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const open = () => setUrl(process.env.NEXT_PUBLIC_APP_INSTALL_URL || `${window.location.origin}/download`);
    window.addEventListener(APP_ONLY_EVENT, open);
    return () => window.removeEventListener(APP_ONLY_EVENT, open);
  }, []);

  return (
    <ConfirmDialog
      open={url !== null}
      title={t('title')}
      message={t('sub')}
      hideCancel
      wideConfirm
      onCancel={() => setUrl(null)}
      onConfirm={() => setUrl(null)}
    >
      {url === null ? null : (
        <>
          <div className="ao-qr">
            <QRCodeSVG value={url} size={150} level="M" marginSize={0} />
          </div>
          <p className="ao-scan">{t('scan')}</p>
        </>
      )}
    </ConfirmDialog>
  );
}
