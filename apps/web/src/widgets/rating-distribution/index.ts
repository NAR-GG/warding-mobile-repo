// 평균 평점 + 점수별 분포 — 선수 평점 상세와 선수 페이지 피드 탭(팬 평점)이 함께 쓴다.
//
// **`_pages` 가 아니라 여기 있는 이유**: 두 화면(슬라이스)이 같은 UI 를 쓰는데 `_pages` 끼리는
// import 할 수 없다. 이 UI 는 서버 응답 타입(`RatingDistribution`)을 알아 `shared` 에도 둘 수 없다.
//
// **`packages/ui` 가 아닌 이유**: Dart 원본이 `features/player_rating/presentation/widgets/` 안이다
// (기능 폴더 안의 위젯은 공용 자리에 두지 않는다).
export { RatingDistribution } from './ui/RatingDistribution';
