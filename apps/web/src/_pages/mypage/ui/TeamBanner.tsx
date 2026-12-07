'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { pushWebDepth, usePref } from '@/shared/bridge';

/**
 * 응원팀 자동 설정 안내 배너. 사용자가 **눌러 볼 때까지** 마이페이지에 들어올
 * 때마다 뜨고, 누르면 '봤음'을 저장해 다시 뜨지 않는다(Dart `MypageViewModel`).
 *
 * '봤음' 은 네이티브 secure storage 에 있어 `getPref` 로 읽는다. 읽기 전
 * (`value === null`)·읽기 실패에는 **그리지 않는다** — 이미 본 사용자에게
 * 깜빡이며 뜨는 것보다 늦게 뜨는 쪽이 낫다. 회원 전용 안내라 비회원에게는 호출부가
 * 그리지 않는다.
 */
export function TeamBanner() {
  const { value, save } = usePref('mypageTeamBannerTapped');
  const t = useTranslations('mypage');
  const router = useRouter();

  if (value !== 'false') return null;

  async function open() {
    await save('true');
    pushWebDepth();
    router.push('/profile-edit');
  }

  return (
    <button type="button" className="mpg-banner" onClick={() => void open()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/mypage/heart.svg" alt="" width={24} height={24} />
      <span className="mpg-banner__text">{t('teamBanner')}</span>
    </button>
  );
}
