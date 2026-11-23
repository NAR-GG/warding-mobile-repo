import { getTranslations } from 'next-intl/server';

import { TabLink } from './TabLink';

/**
 * 로고 + 알림 벨 — Flutter `home_screen.dart` 의 `_TopBar`. 배지는 알림함 **전체**
 * 미읽음 수이고 0 이면 숨긴다(99 초과는 `99+`).
 *
 * 벨은 네이티브처럼 **마이구독 탭**으로 간다(2026-09-29 에 하단 네비에서 그 탭을 뺀 자리를
 * 대신하도록 바꿨다). 마이구독 피드가 웹으로 와서 탭 전환(`TabLink`)으로 연다.
 */
export async function HomeHeader({ unreadCount }: { unreadCount: number }) {
  const t = await getTranslations('home');
  return (
    <header className="hm-top">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hm-top__logo" src="/images/warding.svg" alt="Warding" />
      <TabLink
        tab="subscription"
        className="hm-top__bell"
        label={unreadCount > 0 ? t('bellAriaUnread', { count: unreadCount }) : t('bellAria')}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hm-top__bell-icon" src="/icons/bell.svg" alt="" />
        {unreadCount > 0 ? (
          <span className="hm-top__badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        ) : null}
      </TabLink>
    </header>
  );
}
