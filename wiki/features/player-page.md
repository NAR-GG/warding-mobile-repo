---
type: Feature
title: 선수 페이지
description: 선수 한 명의 솔랭 상태·다음 경기·월즈 성적·솔랭 기록. 홈 솔랭 카드·끝난 경기 칩·월즈 솔랭 타일에서 진입.
tags: [player, solo-rank, worlds, cheer]
timestamp: 2026-10-25T00:00:00Z
---

# 상태

🚧 PR #409(네이티브 구현 — 지워짐, 위 "구현됨" 참고). API 3개는 prod 배포됨(nar-back-repo #587). `metPlayers` 는 nar-back-repo #588 배포 대기 — 그전엔 섹션이 숨겨지고, `HOME_MOCKS=true` 로 목업을 본다.

# 구현됨 / 관련 코드

- **하단 네비 '내 선수' 탭(웹 `/my-player`, 2026-11-30).** 구독 목록(`/my-players`)의 행을 누르면 `navigate('tab-myPlayer?id=')` 로 이 탭을 그 선수로 연다(2026-12-07, 네이티브 `tabEntryQuery` 가 양의 정수 `id` 만 받는다). 구독 선수 중 `?id=`(없으면 목록의 첫 선수)의 선수
  페이지를 탭 루트로 그린다. `_pages/player` 의 `PlayerPage` 를 `tabRoot` 로 재사용한다 — 뒤로가기 없음, 내 선수
  줄의 칩은 `/my-player?id=` 로 **replace** 이동(히스토리·웹 깊이를 쌓지 않는다), `?tab=` 전환은 `id` 를 보존한다.
  구독 0명(로그인)은 구독 안내 빈 상태(`MyPlayerEmpty`)다. **비회원은 선수 페이지 로딩 틀(`PlayerSkeleton`)을 블러 처리하고 "로그인해 응원하는 선수의 콘텐츠 및 경기 현황을 확인해보세요" 문구와 "로그인하기" 버튼을 얹는다**(`PlayerLock`, 2026-12-07). 서버가 토큰을 거절하면 `AuthRecover` 가 복구를 시도한다.
  상세 push(`/player/[id]`)는 그대로다. 같은 슬라이스 안에 둔 이유: 다른 `_pages` 슬라이스를 import 하면 FSD(steiger)
  위반이고, 선수 페이지를 복제하면 두 벌이 어긋난다. 구독 목록은 `MyPlayerTabPage` 가 한 번만 받아 `PlayerPage` 에 넘긴다.

- API 3개(비로그인 가능, 로그인 시 개인화 필드): `GET /api/mobile/players/{id}`, `/worlds`, `/solo-rank`.
- **구독 벨은 히어로 오른쪽 위, "+ 관리" 는 내 선수 줄 맨 앞 칸(2026-12-12).** 헤더 줄에 벨 하나만 남아 한 줄을 쓰던 것을 없앴다 — 탭 루트(`/my-player`)는 헤더를 그리지 않고, 다른 화면에서 들어온 `/player/:id` 는 뒤로가기만 있는 헤더를 둔다. 벨(`SubscribeBell`)은 반투명 원이고 누르면 같은 구독 시트를 연다. "+ 관리" 는 목록 밖 오른쪽 고정(선수 칸이 하나 줄었다)에서 가로 스크롤 목록의 칸으로 옮겼다. 처음엔 맨 끝(밀어서 닿음)이었다가 같은 날 맨 앞으로 바꿨다 — 처음 열 때 항상 보이게(인스타 스토리의 "내 스토리" 자리).
- **히어로를 좌우로 밀면 "내 선수" 줄의 이전·다음 선수로 넘어간다(2026-12-10).** `HeroSwipe` 가 히어로를 손가락만큼 끌고, 70px 이상 밀고 놓으면 그 방향으로 빠지며 `router.replace` 한다(선수마다 뒤로가기가 쌓이지 않게 줄 링크와 같은 방식, 켜 둔 `?tab=` 유지). 왼쪽 = 다음, 오른쪽 = 이전, 양 끝은 되감지 않고 저항만 준다. 지금 선수가 줄에 없으면(구독 안 한 선수) 스와이프가 없다. 이웃 계산은 `lib/neighbors.ts`. 탭 스와이프(`useTabSwipe`)와 겹치지 않게 히어로에 `data-no-tab-swipe` 를 붙였다.
- **탭 전환은 서버를 부르지 않고 옆으로 민다(2026-12-08, 경기 상세와 같은 방식).** 예전에는 탭을 누를 때마다 `router.replace(?tab=)` 로 서버가 선수 상세·내 선수 줄·응원 수·탭 데이터를 전부 다시 받아 그렸다(로그인 상태는 `no-store` 라 매번 API 왕복 — 응답 한 번에 ~250ms 씩 겹쳐 로딩이 길었다). 지금은 `PlayerPage` 가 **다섯 탭 내용을 첫 렌더에 모두 내려 보내고**(탭마다 `Suspense` + `TabPending` 이라 느린 탭이 첫 화면·다른 탭을 막지 않는다) `TabSlide` 가 켜진 탭만 보이게 한다(`hidden`). 탭 선택은 `TabSelection`(클라이언트 상태)이 쥐고 URL `?tab=` 은 `history.replaceState` 로만 맞춘다(새로고침·공유용, 기록 안 쌓임; 서버는 `?tab=` 으로 **처음 켤 탭**을 정한다). 슬라이드는 경기 상세 `md-slide` 와 같은 250ms easeOut(모션 줄이기면 즉시). 좌우 스와이프로도 넘어간다(`useTabSwipe`, 경기 상세 규칙: 손을 뗄 때 방향·속도로 한 칸, 양 끝은 무시, 손가락을 따라 끌리지는 않는다). 가로 스크롤 영역·`data-no-tab-swipe`·`dialog`·입력 위에서 시작한 제스처와 왼쪽 가장자리 24px 시작(시스템 뒤로가기)은 무시한다. **대가:** 기록 탭의 솔랭·월즈 응답도 탭을 안 열어도 페이지를 열 때 함께 받는다(+2 호출), 숨은 탭도 하이드레이션된다. 새 데이터는 당겨서 새로고침(`router.refresh`)에서 다섯 탭이 함께 갱신된다.
- **웹 연결 현황(2026-12-08 스펙 동기화 기준, 159→175 경로).** 목은 없다 — 실서비스라 예시·샘플 폴백을 두지 않고, 데이터가 없으면 섹션을 숨기거나 빈 상태를 그린다. 연결됨: 상세·`/solo-rank`·구독·알림 토글, **응원**(주간 응원 수·랭킹 `loadCheerSummary`, 한마디 목록·작성·삭제·공감, 항상 응원 전송은 800ms 모아 보낸다), **일정**(`GET /schedule` 한 번, 오늘 2주 전부터 최대 62일, 제보 `reportPlayerSchedule`), **위키**(조회·구간 저장·정보 수정 요청·이력/상세, 409 는 최신 내용으로 다시 불러온다), **기록 탭 "경기" = `/worlds` 의 `games`**, **피드 탭 팬 평점 = `GET /players/{id}/ratings`**(2026-12-08 배포, 리그·시즌 구분 없는 전체 평균·분포·최신 한줄평 3개 — `/worlds` 의 `rating` 과 같은 모양이라 매퍼를 공유한다. 한줄평 항목에 `leagueName` 이 붙어 라벨이 "리그 · 스테이지 · vs 상대" 가 된다. 평점 수·분포는 전체를, 한줄평 수·목록은 내가 차단한 회원 글을 뺀 값이라 두 수가 다를 수 있다. 평가 수가 0 이면 섹션을 숨긴다). 한줄평 전체 목록 `/ratings/reviews`(`fetchPlayerRatingReviews`)는 API 만 있고 쓰는 화면은 아직 없다. `loadWorlds` 는 기록 탭 전용이다. 쓰기는 서버 액션(`'use server'`)이고 403 은 `unauthorized` 로 매핑되므로 `playerFailureCode` 가 실패 본문에서 `PLAYER_WIKI_CONFLICT`·`PLAYER_FAN_EDIT_BLOCKED`·`PLAYER_INFO_REQUEST_PENDING` 을 찾는다. **아직 못 한 것:** 신고(한마디·위키 이력)는 대응 API 가 없어 클라이언트에서만 처리한다. 실서버로 확인하지 못한 것: 일정 제보 `time` 형식("HH:mm" 가정), 한마디 작성·공감 응답의 키 이름(첫 숫자 값을 읽는다), 위키 이력 `status` 값(`REVERTED` 가정), 429 본문. 히어로의 주간 응원 수는 탭에서 응원해도 즉시 갱신되지 않는다(새로고침에서 갱신).
- **네이티브 선수 페이지(`features/player/` 의 화면·ViewModel·repository·목업 소스, 라우트 `player_detail`)는 2026-12-07 에 지웠다.** 웹 `apps/web/src/_pages/player` 가 대체한다. 아래 "구현됨" 항목 중 네이티브 클래스(`HomeSoloHeroCard`·`NarCard`·`PlayerSectionTitle`·`player_parts.dart` 등)를 가리키는 서술은 지워진 구현의 기록이다.
- 솔랭 중이면 홈 큰 카드(`HomeSoloHeroCard`)+`SoloCheerCard` 를 그대로 쓴다. 홈에서 들어오면
  **홈의 `SoloCheerController` 를 넘겨** 응원 수가 함께 움직인다(키는 선수 이름). 월즈 솔랭에서
  들어오면 자기 컨트롤러를 만든다.
- 쉬는 중이면 프로필 줄 + 마지막 솔랭 한 판.
- 경기 알림은 경기 카드와 같은 `runMatchAlarmFlow`: 미구독이면 시트 → 확인으로 구독, 구독 중이면
  현재 설정으로 시트를 열어 변경하거나 "알림 끄기"로 해제(바로 끄지 않는다).
- 상단 벨은 월즈 솔랭 벨과 같은 선수 구독 시트(`showWorldsPlayerSheet`)를 연다 — 두 VM 이
  `PlayerSheetSource` 를 구현한다. 바로 토글하지 않는다.
- 팬 평점: 한줄평을 누르면 그 판 평점 상세(웹 `PlayerRatingPage`, highlightRatingId)로. 네이티브 `PlayerRatingScreen` 은 2026-12-07 에 지웠다.
  목록은 `/worlds/reviews?page=` 로 20개씩, 바닥에 닿으면 버튼 없이 이어 붙인다.
- 진입: 홈 큰 카드·끝난 경기 칩(`finished[].playerId`)·월즈 큰 카드, 월즈 솔랭 **타일**(벨은 기존 알림 시트).
- 라우트 이름 `player_detail`.
- UI 는 [공용 컴포넌트](/design/shared-components.md)로 짠다 — 카드는 `NarCard`,
  "더 보기"는 `NarMoreButton`, 챔피언 정렬 칩은 `NarChipMultiSelect.single`, 섹션 제목은
  `PlayerSectionTitle`(= `NarSectionTitle` + 선수 페이지 간격), 상단 바는 `NarDetailHeader`,
  월즈/솔랭 탭은 `NarTabBar`, 팬 평점은 선수 평점 상세의 `RatingDistributionSection`.
  `player_parts.dart` 에는 이 페이지에서만 쓰는 조각
  (`playerText`·`ChampionIcon`·`PlayerResultRow`·`kdaSpan`)만 남는다.
- 목록 방식은 데이터 출처를 따른다. **한줄평만 무한 스크롤**(서버가 20개씩 주는 페이징 —
  처음 6개, 바닥 300 안쪽에서 이어 받는다). **최근 솔랭·챔피언 표·경기별 기록은
  "더 보기" 버튼** — 이미 전부 받아 둔 목록이라 한 번에 펼치는 게 편하다.
  첫 로딩은 `PlayerSkeleton`. 콘텐츠가 화면보다 짧으면 스크롤이 없어 리스너가 안 불리므로,
  매 프레임 뒤에 재서 스크롤 여지가 없으면 바로 다음 장을 당긴다.

# 빈 상태·결정

- 월즈 `games` 가 비면 "경기 기록 집계 중"(상류 CSV 지연). 지표 그리드는 시안대로 3열.
- 해외 팀은 상대 코드·로고가 null 일 수 있어 `opponentTeamName` 으로 대체. stage 는 블록명 그대로.
- `bestOf == 1` 이면 "단판".
- 솔랭 계정 티어가 null 이면 생략. 티어 엠블럼은 앱 에셋(`assets/images/tiers/*.webp`,
  `rankedCrestAsset`)이라 네트워크를 안 탄다 — 모르는 티어는 `unranked` 로 폴백한다.
- "솔랭에서 만난 선수"(`/solo-rank` 의 `metPlayers`, 최근 7일 최대 10명): 빈 배열이면 섹션을 숨긴다.
  `nextMatch.opponent.teamCode` 와 팀이 같으면 "다음 상대" 태그를 붙인다. 승패는 이 페이지 선수 기준이고, 시안대로 0패는 생략한다.
  카드를 누르면 그 선수의 페이지로 간다(응원 컨트롤러는 그대로 넘긴다).
- 라이브 응원 수 폴링은 없다(당겨서 새로고침).

# 관련

- [홈](/features/home.md), [솔랭 알림](/features/solo-rank-alarm.md), [선수 평점](/features/player-ratings.md)
