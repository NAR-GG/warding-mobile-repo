import { getTranslations } from 'next-intl/server';
import { fetchMyProfile } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';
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
        <AuthRecover reason="missing">
          <p className="activity-empty">{t('loginRequired')}</p>
        </AuthRecover>
      </>
    );
  }

  // 닉네임은 헤드라인에만 쓴다 — 못 받아도 화면은 그린다(Dart 도 빈 값이면 '닉네임').
  const result = await fetchMyProfile({ token, cache: 'no-store' });
  const nickname =
    result.ok && result.value.nickname !== '' ? result.value.nickname : t('nicknameFallback');

  // 네이티브처럼 안내 본문만 스크롤하고, 피드백·고객센터·탈퇴 버튼은 아래에 붙는다.
  return (
    <div className="withdraw-page">
      <WithdrawHeader />
      <div className="withdraw-body">
        <h1 className="withdraw-headline">
          <Lines text={t('headline', { nickname })} />
        </h1>
        <WarningRow text={t('warningData')} />
        <WarningRow text={t('warningImmediate')} />
      </div>
      <div className="withdraw-feedback">
        <p className="withdraw-feedback__text">
          <Lines text={t('feedback')} />
        </p>
        <a className="account-row account-row--link account-row--strong" href={CUSTOMER_SERVICE_URL}>
          <span className="account-row__label">{t('customerService')}</span>
          {/* chevron-right.svg — 네이티브와 같은 경로 */}
          <span className="account-row__chevron" aria-hidden="true">
            <svg viewBox="0 0 18 18" fill="none">
              <path
                d="M6.75 13.5L11.25 9L6.75 4.5"
                stroke="#A6A7AB"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </a>
      </div>
      <WithdrawButton />
    </div>
  );
}

/** 경고 한 줄 — triangle-alert 아이콘(18) + gap 9 + 문구(14/400). Dart `_WarningRow`. */
function WarningRow({ text }: { text: string }) {
  return (
    <div className="withdraw-warning">
      <svg className="withdraw-warning__icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path
          d="M8.99983 6.75017V9.75017M8.99983 12.7502H9.00733M16.2973 13.5002L10.2973 3.00017C10.1665 2.76932 9.97678 2.57731 9.74752 2.44372C9.51826 2.31013 9.25767 2.23975 8.99232 2.23975C8.72698 2.23975 8.46639 2.31013 8.23713 2.44372C8.00787 2.57731 7.81815 2.76932 7.68733 3.00017L1.68733 13.5002C1.55509 13.7292 1.48575 13.9891 1.48633 14.2536C1.48692 14.518 1.55741 14.7776 1.69066 15.006C1.82391 15.2345 2.01519 15.4236 2.2451 15.5543C2.47501 15.685 2.73538 15.7525 2.99983 15.7502H14.9998C15.263 15.7499 15.5215 15.6804 15.7493 15.5486C15.9771 15.4169 16.1662 15.2275 16.2977 14.9995C16.4292 14.7715 16.4984 14.513 16.4983 14.2498C16.4982 13.9866 16.4289 13.7281 16.2973 13.5002Z"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="withdraw-warning__text">{text}</p>
    </div>
  );
}
