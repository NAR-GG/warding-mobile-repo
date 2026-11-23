import { WebLink } from '@/shared/ui';

/**
 * 로고 + 알림 벨 — Flutter `home_screen.dart` 의 `_TopBar`. 배지는 알림함 **전체**
 * 미읽음 수이고 0 이면 숨긴다(99 초과는 `99+`).
 *
 * **벨의 목적지가 네이티브와 다르다.** 네이티브는 마이구독 탭으로 보내는데(2026-09-29
 * 에 하단 네비에서 그 탭을 뺀 자리를 대신하도록 바꿨다) 마이구독 피드는 아직 웹에 없다.
 * 그동안 웹 알림함(`/notifications`)으로 보낸다 — 홈 진입을 웹으로 바꾸기 전에 마이구독
 * 피드를 옮기면 이 링크를 되돌린다.
 */
export function HomeHeader({ unreadCount }: { unreadCount: number }) {
  return (
    <header className="hm-top">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hm-top__logo" src="/images/warding.svg" alt="Warding" />
      <WebLink
        className="hm-top__bell"
        href="/notifications"
        aria-label={unreadCount > 0 ? `알림 ${unreadCount}건 안 읽음` : '알림'}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hm-top__bell-icon" src="/icons/bell.svg" alt="" />
        {unreadCount > 0 ? (
          <span className="hm-top__badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        ) : null}
      </WebLink>
    </header>
  );
}
