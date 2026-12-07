// 알림 카드와 스와이프 행 — 커뮤니티 알림함과 마이구독 피드가 같이 쓴다.
//
// **`shared` 가 아니라 여기 있는 이유**: 카드가 `MemberNotification` 을 안다.
// `shared` 는 도메인을 모르는 레이어다. 화면 2개가 쓰므로 `_pages` 안에
// 둘 수도 없다(슬라이스끼리 import 금지).
//
// **`packages/ui` 가 아닌 이유**: Dart 원본이
// `features/subscription/presentation/widgets/notification_card.dart` 라
// 기능 폴더 안의 위젯이다.
export { NotificationCard } from './ui/NotificationCard';
export { NotificationSwipeRow } from './ui/NotificationSwipeRow';
export { formatAbsolute, formatRelative, particleEuro, toView } from './lib/present';
