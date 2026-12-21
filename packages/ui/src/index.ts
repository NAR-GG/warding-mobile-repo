// 웹뷰 화면이 쓰는 공용 컴포넌트.
//
// 각 컴포넌트는 Flutter `core/ui/` 의 대응 위젯과 **수치를 맞춘다.** 파일 머리
// 주석에 어느 Dart 파일에서 왔는지 적어 두었으니, 한쪽을 고칠 때 다른 쪽도 본다.
// 색·간격은 `warding-design-tokens` 가 단일 출처다.

export { Badge, BadgeLive, BadgeSide } from './Badge';
export type { BadgeSideValue } from './Badge';

export { BoardBadge } from './BoardBadge';
export type { BoardBadgeProps } from './BoardBadge';

export { CommonButton } from './CommonButton';
export type { CommonButtonProps, CommonButtonVariant } from './CommonButton';

export { Button } from './Button';
export type { ButtonProps, ButtonVariant } from './Button';

export { DetailHeader } from './DetailHeader';
export type { DetailHeaderProps } from './DetailHeader';

export { SettingHeader } from './SettingHeader';
export type { SettingHeaderProps } from './SettingHeader';

export { StarRating } from './StarRating';
export type { StarRatingProps } from './StarRating';

export { UiLabelsProvider, useUiLabels } from './labels';
export type { ReportSheetLabels, UiLabels } from './labels';

export { Sheet } from './Sheet';
export { Switch } from './Switch';
export { FadeImg } from './FadeImg';
export { SkeletonBox } from './SkeletonBox';
export { SkeletonLine } from './SkeletonLine';
export { PrefCardSkeleton } from './PrefCardSkeleton';
export { useSnackBar } from './SnackBar';
export { useSnack } from './Toast';
export { usePullToRefresh } from './usePullToRefresh';
export { PullToRefresh } from './PullToRefresh';
export { RouterPullRefresh } from './RouterPullRefresh';
export { RetryButton } from './RetryButton';
export { CircularProgress } from './CircularProgress';
export { SelectDropdownField } from './SelectDropdownField';
export type { SelectOption } from './SelectDropdownField';
export { ReportSheet } from './ReportSheet';
export type { ReportReason } from './ReportSheet';

export { ConfirmDialog } from './ConfirmDialog';
export type { ConfirmDialogProps } from './ConfirmDialog';

export { Chip, ChipRow } from './Chip';
export type { ChipProps } from './Chip';

export { SegmentedControl } from './SegmentedControl';
export type { SegmentedControlProps, SegmentedOption } from './SegmentedControl';
export { FilterChip, FilterBar } from './FilterChip';
export type { FilterChipProps } from './FilterChip';
export { DropdownMenu } from './DropdownMenu';
export type { DropdownMenuItem, DropdownMenuProps } from './DropdownMenu';

export { Card } from './Card';
export type { CardProps } from './Card';
export { HAPTIC_EVENT, requestHaptic } from './haptic';
export type { HapticRequest } from './haptic';
