---
type: Feature
title: 경기 (일정·상세·라이브)
description: 경기 일정/상세 화면, 라이브 기준 스코어·세트 연동, 챔피언 픽/밴 탭.
tags: [matches, live, schedule]
timestamp: 2026-06-21T00:00:00Z
---

# 상태

✅ 경기 페이지 구현 완료(이슈 #8). 일부 UI·필터 후속 작업 진행 중.

# 구현됨

- **경기일정 + 경기리스트를 한 화면으로 통합** (2026-10-29). 하단 네비 탭 2개가 `경기` 탭
  하나가 됐다. 위쪽 캘린더는 목록 스크롤에 따라 **월간(6주) → 주간(1주)** 으로 줄어든다
  (40px, 350ms ease-in-out). **월간으로 펴는 건 맨 위에 닿거나 캘린더 아래 손잡이
  화살표로만** 한다 — 목록을 조금 올렸다고 6주가 펼쳐지면 보던 자리가 밀려나서다.
  네이티브에 있던 주간 → **숨김** 단계(추가 160px)는 2026-12-10 에 없앴다 — 관성 스크롤까지 세서
  한 번 휙 쓸기만 해도 캘린더가 통째로 사라졌다. 아래쪽은 기존 경기 리스트가 그대로 이어진다. 캘린더 날짜를
  탭하면 아래 목록이 그 날짜로 스크롤한다. 시즌·리그·팀 필터와 정렬은 헤더 필터 버튼 뒤
  시트로, 스포방지 토글은 헤더로 옮겼다. 네이티브 `MatchListScreen` 은 2026-12-07 에 지웠고
  웹 `/schedule` 이 대체한다.
- **경기 상세는 웹 `/match/:id` 가 그린다(2026-12-07).** 네이티브 `MatchDetailScreen`·`match_detail/presentation/widgets/` 20개·`gold_format` 과 `MatchDetailRouter.useWeb` 네이티브 분기는 지웠고 `MatchDetailRouter.open()` 은 웹 상세만 연다. 웹 `match-detail/lib/derive.ts` 에 Dart 규칙을 옮겼다 — 넥서스 이벤트 합성(`synthesizeNexusEvent`), 새로고침 때 사라진 세트를 기본 규칙으로 되돌리는 `reselectSet`, 딥링크 세트·탭 판단(`deepLinkSet`), 재방문 세트 비우기(`withoutSet`), 골드 표기(`formatGold`) — 이들은 `viewmodel.parity.test.ts`·`derive.parity.test.ts` 가 Dart 테스트 입력값으로 같은 결과를 확인한다. **의도된 차이(결정됨): 앱은 보지 않은 탭의 데이터를 받지 않는 지연 로딩이고, 웹은 세트마다 픽·이벤트(종료 세트는 평점)를 미리 받는다(3요청 선로딩). 화면 결과는 같고 요청 수만 다르다.** 웹 SSR 이 첫 화면을 한 번에 그리는 구조라 지연 로딩을 옮기지 않기로 했고, `api/actions.parity.test.ts` 의 지연 로딩 `todo` 는 이 결정의 표시다. 네이티브 `match_detail_viewmodel` 과 그 테스트는 정리 대기 중이다.
- 경기 페이지 구현 (#8).
- 경기 상세 헤더 **스코어/세트를 라이브 기준으로 연동** (#14).
- 경기 리스트 **커서 페이지네이션을 단일 호출로 교체** (성능, #19).
- 챔피언 픽 탭: 밴 챔피언 컬러·테두리 표시 수정 (#23, #32).
- 라이브 이벤트 탭 '경기 진행 중' 라벨이 종료 경기에 고정 표시되던 버그 수정 (#24).
- **기기 시간대 기준 일정**: 일정 API 3종(`/mobile/schedules`, `/calendar`, `/mobile/matches`)에
  `utcOffset`(기기 UTC 오프셋, 분)을 보낸다. 서버가 그 기준으로 날짜를 묶고 `scheduledTime` 을
  내려준다(없으면 KST). 앱은 IANA 시간대 이름을 못 읽어(네이티브 플러그인 필요) 오프셋을 쓴다 —
  한 달 안에 서머타임이 바뀌면 경계 경기 하나가 1시간 어긋날 수 있다.
- **웹도 기기 시간대를 쓴다(2026-12-07)**: 웹은 SSR 이라 브라우저 시간대를 모르므로 네이티브가 쿠키
  `warding_utc_offset`(분, 정수 문자열 — 예 KST `540`·미국 서부 겨울 `-480`·네팔 `345`)을 심고
  (`bridge_protocol.dart` `kUtcOffsetCookieName`), 서버가 그 값으로 일정 API 의 `utcOffset` 쿼리·"오늘"
  판정·날짜 표기를 한다. 클라이언트 컴포넌트는 루트 레이아웃의 `UtcOffsetProvider` 로 같은 값을 받아 SSR 과 같은
  문자열을 낸다(`apps/web/src/shared/lib/time/`). **쿠키는 신뢰할 수 없는 입력이라 정수·`[-720, 840]` 범위만
  받고, 없거나 이상하면 KST(540)** 다. 일정 캘린더(`revalidate: 60`)의 Next 캐시는 URL(= 오프셋)별로
  갈라진다 — 한국 540 이 거의 전부라 실질 영향은 작고, 값은 15분 배수만 받으므로(실제 시간대는 전부 15분 배수) 캐시 키 종류의 상한은 105종이다(검증 없이 정수 전체를 받으면 1,561종). 경기 목록·하루치는
  `no-store`. **한계**: 오프셋 하나라 서머타임 경계 앞뒤의 과거·미래 날짜가 1시간 어긋날 수 있고, 서버가 준
  오프셋 없는 시각(`serverDate`)은 여전히 KST 로 해석한다(서버 계약). 응원 광고 '오늘 하루 보지 않기' 날짜는
  네이티브가 KST 로 저장하는 비즈니스 규칙이라 바꾸지 않았다.

# 후속 작업 (열린 이슈)

- 경기 상세 진행도에 따른 스코어·뱃지 UI 수정 (#34).
- 경기일정 필터에 '리그 전체 선택' 추가 (#33).
- 라이브 탭 자동 새로고침 도입 검토 (#16).

# 관련

- 라이브 경기 알림은 [라이브 알림](/features/live-notifications.md).
- 선수 평점은 [선수 평점](/features/player-ratings.md).
- 현황은 [GitHub 프로젝트 보드](/references/github-project.md).

# Citations

[1] [GitHub 프로젝트 보드 / 이슈](/references/github-project.md)
[2] [CLAUDE.md](../../CLAUDE.md)
