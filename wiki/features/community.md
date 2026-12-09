---
type: Feature
title: 커뮤니티
description: 커뮤니티 목록·글 상세·글쓰기는 웹이 그리고, 글쓰기 권한 규칙은 웹 community-list/lib/writePermission.ts 가 가진다.
tags: [community, webview, write-permission]
timestamp: 2026-12-07T00:00:00Z
---

# 상태

목록·검색·글 상세·글쓰기는 웹(`apps/web/src/_pages/community-*`)이 그린다. 2026-12-09 에 네이티브 글 상세·글쓰기 화면과
`features/community` 의 데이터·도메인 코드를 지웠다. 커뮤니티 푸시와 알림함 항목 탭은 웹 `/community/post/:id` 를 웹뷰로 연다.
네이티브에는 웹뷰가 쓰는 사진 뷰어(`community_photo_viewer`)와 목록 스켈레톤만 남는다.

# 글쓰기 권한 (2026-12-07 웹으로 이식)

- 웹 `_pages/community-list/lib/writePermission.ts` 가 Dart `canWriteToBoard`·`CommunityListViewModel.canWrite`·작성 간격 계산을 옮겼다.
  `writePermission.parity.test.ts` 가 Dart `write_permission_test` 의 입력값 11케이스로 같은 결과를 확인한다.
- 글쓰기 자리 판정: 서버의 `boardViewer.canWrite` 가 있으면 그 값이 이기고, 없으면 로컬 규칙으로 떨어진다. 쓸 수 있으면 FAB,
  비로그인이면 잠금 바(`AuthRecover`), 로그인했는데 서버가 못 쓴다고 하면 아무것도 그리지 않는다(예전엔 토큰만 있으면 항상 FAB).
- 작성 간격 남은 초는 `writeCooldownSeconds`(내림 + 1, 지났으면 0) 다. 남은 시간이 1초 미만이면 Dart 처럼 잠금이 풀린다.
- 쓰지 않은 규칙: 새 글 작성 화면의 권한 검사(Dart 도 진입에서만 거른다, 서버가 최종 판정), 댓글의 "팀 게시판은 내 응원팀만"
  (웹은 전체 게시판만 열려 있어 서버 403 에 의존한다 — 팀 게시판이 열리면 필요).

# 관련

- 홈 요약은 [홈](/features/home.md). 분석 이벤트(`post_card_click`)는 CLAUDE.md "웹 ↔ 네이티브 브리지" 참고.
