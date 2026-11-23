import { getTranslations } from 'next-intl/server';
import { fetchMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { Lines } from '@/shared/i18n';

import { WithdrawButton } from './WithdrawButton';
import { WithdrawHeader } from './WithdrawHeader';

/** 고객센터 문의 폼. Dart `WithdrawScreen` 과 같은 주소다. */
const CUSTOMER_SERVICE_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSf66NkvON3YrFR0n_CSbnzyjXlEEfO8eiIc9W_2TBYulvihMA/viewform';

/**
 * 회원 탈퇴 — 열한 번째 웹뷰 전환 화면. 안내를 SSR 로 그리고 탈퇴 실행만
 * 네이티브(Stage C `withdraw`)에 맡긴다. 고객센터는 구글폼이라 `<a>` 로 두면
 * 네이티브 호스트 판정이 바깥 브라우저로 보낸다.
 */
export async function WithdrawPage() {
  const t = await getTranslations('withdraw');
  const token = await readAuthToken();
  if (token === null) {
    return (
      <>
        <WithdrawHeader />
        <p className="activity-empty">{t('loginRequired')}</p>
      </>
    );
  }

  // 닉네임은 헤드라인에만 쓴다 — 못 받아도 화면은 그린다(Dart 도 빈 값이면 '닉네임').
  const result = await fetchMyProfile({ token, cache: 'no-store' });
  const nickname =
    result.ok && result.value.nickname !== '' ? result.value.nickname : t('nicknameFallback');

  return (
    <>
      <WithdrawHeader />
      <div className="withdraw-body">
        <h1 className="withdraw-headline">
          <Lines text={t('headline', { nickname })} />
        </h1>
        <p className="withdraw-warning">{t('warningData')}</p>
        <p className="withdraw-warning">{t('warningImmediate')}</p>
      </div>
      <div className="withdraw-feedback">
        <p>
          <Lines text={t('feedback')} />
        </p>
        <a className="account-row account-row--link" href={CUSTOMER_SERVICE_URL}>
          <span className="account-row__label">{t('customerService')}</span>
          <span aria-hidden="true">›</span>
        </a>
      </div>
      <WithdrawButton />
    </>
  );
}
