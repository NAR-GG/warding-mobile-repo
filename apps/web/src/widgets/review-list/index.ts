// 평점·코멘트 목록 틀 — 평점 페이지(`ReviewList`, 무한 스크롤)와 선수 페이지 응원 한마디가 쓴다.
//
// **`_pages/player-rating` 에서 올린 이유**: 두 화면 슬라이스가 같은 타일을 써야 하는데 `_pages` 끼리는
// import 하지 않는다. 데이터 불러오기·스크롤 같은 화면 로직은 호출부에 남기고 모양만 올렸다.
export { ReviewSection } from './ui/ReviewSection';
export { ReviewTile } from './ui/ReviewTile';
