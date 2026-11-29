// 평점·한줄평 작성 UI — 평점 페이지와 선수 페이지(응원 한마디)가 쓴다.
//
// **`_pages/player-rating` 에서 올린 이유**: 두 화면 슬라이스가 같은 시트를 써야 하는데 `_pages` 끼리는
// import 하지 않는다. 올리면서 저장 로직(서버 액션)은 호출부에 남겼다 — 위젯은 틀만 안다.
// **`packages/ui` 가 아닌 이유**: Dart 원본이 `features/player_rating/` 안이다(기능 폴더 안 위젯은 올리지 않는다).
export { RatingComposeSheet } from './ui/RatingComposeSheet';
export { StarInput } from './ui/StarInput';
