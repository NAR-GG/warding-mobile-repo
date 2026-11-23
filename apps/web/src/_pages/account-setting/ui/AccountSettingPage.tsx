import { getTranslations } from 'next-intl/server';
import { fetchMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { WebLink } from '@/shared/ui';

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
        <p className="activity-empty">{t('loginRequired')}</p>
      </>
    );
  }

  const result = await fetchMyProfile({ token, cache: 'no-store' });
  if (!result.ok) {
    return (
      <>
        <AccountSettingHeader />
        <p className="activity-empty">
          {result.failure.kind === 'unauthorized' ? t('loginRequired') : t('loadFailed')}
        </p>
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
          <span aria-hidden="true">›</span>
        </WebLink>
      </section>
      <LogoutButton email={email ?? ''} />
    </>
  );
}
