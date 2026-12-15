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

export { cloudinaryScaled } from './image/cloudinary';

export {
  laneIconPath,
  positionFromRole,
  sideFromTeamSide,
  starFills,
} from './rating';

export { championBackground, championIconUrl, championLoadingUrl, championSplashUrl, championToEn, SPLASH_SHARED_CHAMPIONS } from './champion';
export type { ChampionBackground } from './champion';

export { resolveImageUrl } from './image/imageUrl';

export { resizeImage } from './image/resizeImage';
export type { ResizeResult } from './image/resizeImage';

export { uploadToCloudinary } from './image/uploadImage';
export type { CloudinarySignature } from './image/uploadImage';
export { DEFAULT_OG_IMAGES, INDEX_ROBOTS, NOINDEX_METADATA, RSS_TYPES, englishPath, failureMetadata, stripLocalePrefix, vietnamesePath } from './seo';
