import { fetchMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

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
  const token = await readAuthToken();
  if (token === null) {
    return (
      <>
        <WithdrawHeader />
        <p className="activity-empty">로그인이 필요합니다</p>
      </>
    );
  }

  // 닉네임은 헤드라인에만 쓴다 — 못 받아도 화면은 그린다(Dart 도 빈 값이면 '닉네임').
  const result = await fetchMyProfile({ token, cache: 'no-store' });
  const nickname = result.ok && result.value.nickname !== '' ? result.value.nickname : '닉네임';

  return (
    <>
      <WithdrawHeader />
      <div className="withdraw-body">
        <h1 className="withdraw-headline">
          {nickname}님<br />
          와딩을 떠나시는건가요.. 다시 돌아오실거죠?..
        </h1>
        <p className="withdraw-warning">
          계정을 탈퇴하면 구독,알림,평점 등 모든 데이터가 삭제되며 되돌릴 수 없습니다.
        </p>
        <p className="withdraw-warning">완료를 누를시 즉시 탈퇴됩니다.</p>
      </div>
      <div className="withdraw-feedback">
        <p>
          와딩은 소중한 피드백으로 매일 성장하고 있어요.
          <br />
          아쉬웠던 점을 알려주시면 바로 해결해 드릴게요.
        </p>
        <a className="account-row account-row--link" href={CUSTOMER_SERVICE_URL}>
          <span className="account-row__label">고객센터</span>
          <span aria-hidden="true">›</span>
        </a>
      </div>
      <WithdrawButton />
    </>
  );
}
