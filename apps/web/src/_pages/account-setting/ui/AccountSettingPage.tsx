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
  const token = await readAuthToken();
  if (token === null) {
    return (
      <>
        <AccountSettingHeader />
        <p className="activity-empty">로그인이 필요합니다</p>
      </>
    );
  }

  const result = await fetchMyProfile({ token, cache: 'no-store' });
  if (!result.ok) {
    return (
      <>
        <AccountSettingHeader />
        <p className="activity-empty">
          {result.failure.kind === 'unauthorized'
            ? '로그인이 필요합니다'
            : '계정 정보를 불러오지 못했어요.'}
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
          <span className="account-row__label">닉네임</span>
          <span className="account-row__value">{nickname === '' ? '닉네임' : nickname}</span>
        </div>
        <div className="account-row">
          <span className="account-row__label">이메일</span>
          <span className="account-row__value">{email ?? ''}</span>
        </div>
        <WebLink href="/withdraw" className="account-row account-row--link">
          <span className="account-row__label">회원탈퇴</span>
          <span aria-hidden="true">›</span>
        </WebLink>
      </section>
      <LogoutButton email={email ?? ''} />
    </>
  );
}
