import { getTranslations } from 'next-intl/server';
import { fetchMyProfile } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';
import { readAuthToken } from '@/shared/auth/index.server';
import { WebLink } from '@/shared/web-link';

import { AccountSettingHeader } from './AccountSettingHeader';
import { LogoutButton } from './LogoutButton';

/**
 * 마이페이지 '계정 설정' — 열 번째 웹뷰 전환 화면.
 *
 * **로그인 필수이고 캐시하지 않는다**(사용자마다 다른 응답). 닉네임·이메일은
 * SSR 로 그리고, 로그아웃만 네이티브(Stage C)에 맡긴다. '회원탈퇴' 는 같은
 * 웹의 `/withdraw` 라 `<WebLink>` 다(웹 깊이를 기록해 뒤로가기가 웹뷰를 닫지 않게).
 */
export async function AccountSettingPage() {
  const t = await getTranslations('accountSetting');
  const token = await readAuthToken();
  if (token === null) {
    return (
      <>
        <AccountSettingHeader />
        <AuthRecover reason="missing">
          <p className="activity-empty">{t('loginRequired')}</p>
        </AuthRecover>
      </>
    );
  }

  const result = await fetchMyProfile({ token, cache: 'no-store' });
  if (!result.ok) {
    return (
      <>
        <AccountSettingHeader />
        {result.failure.kind === 'unauthorized' ? (
          <AuthRecover reason="rejected">
            <p className="activity-empty">{t('loginRequired')}</p>
          </AuthRecover>
        ) : (
          <p className="activity-empty">{t('loadFailed')}</p>
        )}
      </>
    );
  }

  const { nickname, email } = result.value;
  return (
    <>
      <AccountSettingHeader />
      <section className="account-card">
        <div className="account-row">
          <span className="account-row__label">{t('nickname')}</span>
          <span className="account-row__value">{nickname === '' ? t('nickname') : nickname}</span>
        </div>
        <div className="account-row">
          <span className="account-row__label">{t('email')}</span>
          <span className="account-row__value">{email ?? ''}</span>
        </div>
        <WebLink href="/withdraw" className="account-row account-row--link">
          <span className="account-row__label">{t('withdraw')}</span>
          {/* chevron-right.svg(18 뷰박스, #A6A7AB) — 네이티브와 같은 경로 */}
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
        </WebLink>
      </section>
      <LogoutButton email={email ?? ''} />
    </>
  );
}
