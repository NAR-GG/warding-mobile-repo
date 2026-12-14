// 라우트는 화면을 re-export 만 한다 — 조립은 `_pages` 레이어가 맡는다.
// FSD 공식 Next 가이드가 쓰는 패턴이다.
export { CommunityPostPage as default, generatePostMetadata as generateMetadata } from '@/_pages/community-post';
