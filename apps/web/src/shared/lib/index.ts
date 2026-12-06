// 웹 전용 순수 함수. `export *` 를 쓰지 않는다 — 무엇이 공개되는지 이 파일만
// 보고 알 수 있어야 하고, 내부 구현이 늘 때 조용히 새지 않는다.

export { formatDate } from './time/formatDate';
export { timeAgo } from './time/timeAgo';
export {
  DEFAULT_UTC_OFFSET_MINUTES,
  UTC_OFFSET_COOKIE,
  dateKeyAt,
  isSameDayAt,
  normalizeUtcOffset,
  parseUtcOffset,
  shiftToOffset,
  timeKeyAt,
} from './time/utcOffset';
export { UtcOffsetProvider, useUtcOffset } from './time/UtcOffsetProvider';
export { positionLabel, timeAgoLocalized } from './localizedLabels';
export type { Translate } from './time/timeAgo';
export { useDismissKeyboard } from './useDismissKeyboard';

export { cloudinaryScaled } from './cloudinary';

export {
  laneIconPath,
  positionFromRole,
  sideFromTeamSide,
  starFills,
} from './rating';

export { championIconUrl, championSplashUrl, championToEn } from './champion';

export { resolveImageUrl } from './imageUrl';

export { resizeImage } from './resizeImage';
export type { ResizeResult } from './resizeImage';

export { uploadToCloudinary } from './uploadImage';
export type { CloudinarySignature } from './uploadImage';

export { MAX_DRAFTS, deleteDraft, loadDrafts, saveDraft } from './postDraft';
export type { PostDraft, PostDraftInput } from './postDraft';
