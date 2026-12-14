// 공개 API. 라우트(`app/community/post/[id]/page.tsx`)가 이것만 re-export 한다.
export { CommunityPostPage } from './ui/CommunityPostPage';
export { generatePostMetadata } from './config/metadata';
