---
type: Feature
title: 홈
description: 앱 진입 화면. 구독 선수 솔랭·오늘 경기·순위표·커뮤니티·콘텐츠·평점 한줄평 6개 섹션과 내 선수 화면. 솔랭·뉴스·평점 모두 실제 API(HOME_MOCKS=true면 목업).
tags: [home, mvvm, mock]
timestamp: 2026-10-01T00:00:00Z
---

# 개요

홈은 앱의 진입 화면이다. 스플래시(로그인 상태)·로그인(온보딩 완료 계정)·온보딩 완료 후 모두 탭 셸(`buildHomeScreen()` → `MainTabShell`, 초기 탭 홈)로 들어오며 본문은 웹 `/home` 이 그린다. **네이티브 `HomeScreen` 과 `features/home/presentation/widgets/` 전부, `kHomeUseWeb` 되돌리기 플래그는 2026-12-07 에 지웠다.** `HomeViewModel`·`home_models`·`GetPreferredTeam` 과 각 기능의 홈 소스는 웹에 대응 규칙이 확인되지 않아 남겨 뒀다. 홈 팝업(가이드·응원 광고)은 웹 `_pages/home/ui/HomePopups.tsx` 가 그리고, 네이티브 `guide_popup`·`cheer_ad_popup` 위젯은 2026-12-07 에 지웠다(노출 상태는 `web_prefs.dart` 의 `guidePopupSeen`·`cheerAdPopupDismissedToday` 가 네이티브 preference repository 를 부른다). 아래 섹션별 서술의 네이티브 클래스·위젯 이름은 지워진 구현의 기록이고, 현재 화면은 `apps/web/src/_pages/home` 이다. 기준 spec은 v29다.

솔랭 상태·평점 한줄평·뉴스는 `SoloRankSource`·`ReviewSource`·`NewsSource` 인터페이스 뒤에
있다. 2026-11-16 리팩터링에서 **홈이 모아 들고 있던 소스를 각 기능으로 내렸다** — 홈은
섹션 ViewModel 을 구독만 한다.

| 인터페이스 | 선언 | API 구현체 |
|---|---|---|
| `SoloRankSource` | `features/solo_rank/domain/repositories/solo_rank_sources.dart` | `features/solo_rank/data/api_solo_rank_sources.dart` |
| `ReviewSource` | `features/player_rating/data/review_source.dart` | `features/player_rating/data/api_review_source.dart` |
| `NewsSource` | `features/news/data/news_source.dart` | `features/news/data/api_news_source.dart` |

경로는 모두 `apps/mobile/lib/` 아래다. 평점 한줄평은 백엔드 nar-back-repo#542(선수
이름·챔피언 한글명) 배포 후 `GET /api/mobile/ratings/recent`로 연결했다(2026-10-01).
`HOME_MOCKS` 스위치로 목업을 켠다(아래 "목업 게이트").

# 화면 구성

위에서 아래 순서다.

1. **구독 선수 솔랭** - 진행 중·끝난 솔랭 카드. 구독 0명이면 점선 빈 카드를 보인다. 구독은 있는데 진행 중인 선수도 오늘 끝난 경기도 없으면 한 줄 조용한 행(구독 선수 사진 4명이 겹쳐 놓이고, 구독이 더 많으면 "+N", 글은 구독 수 한 줄)이다. **진행 중인 선수가 0명이어도 오늘 끝난 경기가 있으면, 위쪽 큰 카드(스와이프) 자리에 그 조용한 행을 그대로 보여주고 그 아래에 끝난 경기 줄("구독 N명 전체" 포함)을 잇는다**(2026-09-29 결정, spec.md 반영 — 처음엔 조용한 행을 끝난 경기 줄로 통째로 대체했다가, "조용한 행이 사라지면 안 된다"는 피드백으로 둘 다 보이게 수정). 끝난 경기 줄에는 실제로 끝난 경기가 있는 선수 칩만 보이고, 나머지(소식 없음 포함)를 위한 "+N명" 칩은 없다 — 원형 아바타는 팀 로고가 아니라 선수 사진(`_Face`, 없으면 이름 이니셜)이다. "구독 N명 전체"를 누르면 내 선수 화면을 연다. 솔랭 항목은 실제 구독 목록에 있는 선수만 보인다. 분류 규칙(이름 매칭, 진행 중 선수는 끝난 경기에서 제외, 선수당 최신 1건)은 `apps/mobile/lib/features/solo_rank/domain/solo_rank_rules.dart` 하나를 홈과 내 선수 화면이 함께 쓴다. 끝난 경기 최대 8명은 홈만의 상한이다. 큰 카드의 경과 시간은 서버가 준 `startedAt`을 기기 시계로 매초 다시 계산해 카운트업한다(`HomeSoloRankSection`의 1초 타이머). **이 타이머는 진행 중(`soloLive`) 카드가 있을 때만 돌고, 앱이 백그라운드로 가면 멈춘다.** 틱은 `ValueNotifier`로 경과 시간 텍스트만 갱신한다 — 예전엔 `setState(() {})`로 섹션 전체(챔피언 스플래시·선수 사진·`PageView`·끝난 경기 칩 줄)를 매초 다시 그렸고, 조건이 `soloState == active`라 끝난 경기만 있어 카운트업할 대상이 없을 때도 돌았다(실측: 10초에 섹션 빌드 10회 → 0회, 2026-10-02 수정). 카드 테두리는 챔피언 스플래시·선수 사진 위에 `foregroundDecoration`으로 맨 위에 그려, 사진이 모서리까지 닿아도 끊겨 보이지 않는다. 카드 안 "솔로 랭크"·"OO 플레이 중" 배지의 점은 오늘 경기 LIVE 배지와 같은 `NarLiveDot`(1.2초 주기 깜박임, 동작 줄이기 설정 시 고정)을 색만 `narSoloDot`으로 바꿔 재사용한다. **응원 버튼(2026-10-09, warding-docs `features/cheer/spec.md`):** 진행 중 카드 하단에 `SoloCheerCard`(`home_solo_cheer.dart`)가 응원 영역(74)을 이어 붙인다 — `🔥이 판 응원` + 총 숫자 + `+N`(내가 보탠 수), 우측 `응원하기` 버튼. 탭 한 번 = +1(`onPointerDown` 한 번, 길게 눌러도 연타 없음)이고 숫자는 즉시 오른다. 서버에는 `SoloCheerController`(`solo_cheer_controller.dart`)가 선수별로 모아 `POST /api/mobile/solo-rank/players/{playerId}/cheers`(`count` 1..30)로 보낸다 — 마지막 탭 1초 뒤 또는 첫 미전송 탭 3초 뒤, 앱 백그라운드·카드 소멸·뷰모델 dispose 때 flush. 실패해도 숫자는 되돌리지 않고 다음 flush 에 재시도하며, 409·400 은 버린다. 폴링의 `cheerTotal`·`cheerMine` 은 내 낙관적 수와 max 로 합쳐 줄지 않는다. 눌린 만큼 카드 테두리가 달아오르고(heat 0.2~1, 탭 +0.07, 400ms 마다 -0.035) `+1`·불꽃 조각은 모션 줄이기 설정이면 생략한다. 끝난 경기 칩에는 `🔥 합계`만 붙는다(0 이면 숨김). 전송 대상 `playerId` 는 솔랭 응답에 있으면 쓰고 없으면 구독 목록에서 이름으로 찾는다.
2. **오늘 경기** - 오늘 일정 카드(폭 172·높이 110, 팀 로고 24·코드 14·점수 16. 끝난 경기의 진 팀은 흐리게, 이긴 팀 점수는 빨강, LIVE 배지에는 깜박이는 점). 일정 탭으로 가는 길은 헤더의 "일정 전체" 링크 하나뿐이다 — 스트립 끝에 같은 링크의 카드를 또 두면 한 화면에 두 번 보여서 뺐다. 경기가 없으면 섹션 전체를 그리지 않는다. 마지막 카드에서 일정 탭으로 이동한다. 모든 리그를 보여주는 `league=ALL` 요청은 클라이언트가 실제 리그 코드로 펼쳐 보낸다(`ApiConfig.allRealLeagueCodes`). 이 목록은 **`/mobile/schedules/filters` 응답으로 갱신**되므로(`ApiConfig.updateLeagueCodes`), 백엔드에 새 리그가 추가되면 앱이 자동으로 따라간다 — `ApiConfig.fallbackLeagueCodes` 는 첫 실행·오프라인처럼 아직 목록을 못 받았을 때만 쓰는 폴백이라 여기에 리그를 더하는 것으로 대응을 끝내지 않는다. 예전엔 이 목록이 하드코딩이라 손으로 맞춰야 했고, `ASIAN_GAMES` 를 빠뜨려 그 리그만 있는 날 섹션 전체가 조용히 사라졌다(2026-09-29). 같은 목록을 쓰는 iOS 홈 위젯에는 App Group(`widget_all_league_codes`)으로 내려보낸다 — 위젯 Swift 사본이 앱보다 뒤처져 `ASIAN_GAMES`·`DEMACIA_CUP` 이 빠진 채였고, 그 리그만 있는 날 위젯이 "경기 없음" 으로 비었다(2026-10-02 수정).
3. **순위표** - 리그 칩은 서버(`/mobile/schedules/filters` 의 `LeagueOption.standings`, 백엔드 nar-back-repo#548)가 정한다(2026-10-05): `null`=칩 없음, `false`=점선 비활성, `true`=선택 가능. `true` 여도 순위표 응답이 `supported: false`(예: DEMACIA_CUP `UNAVAILABLE`)면 점선으로 처리한다(`HomeViewModel._isStandingsSupported`, 10분 캐시). 지금 서버 값으로는 LCK·ASIAN_GAMES 가 선택 가능하고 LPL·LEC·LCS·월즈 칩은 사라진다(spec 미결 "칩을 지울지"를 "지운다"로 정함). **칩의 순서·라벨·기본 선택도 서버 값 그대로다**(2026-10-06): 순서는 서버가 준 배열 순서를 그대로 쓰고(ALL·`standings: null` 만 걸러낸다), 라벨은 `LeagueOption.name` 을 쓰며(비었을 때만 코드로 폴백), 처음 선택되는 리그는 `defaultLeague` 를 따른다. 기본값이 고를 수 없는 칩이면(점선이거나 목록에 없으면) 첫 번째 live 칩으로 떨어뜨린다 — 앱이 `'LCK'` 를 박아 두던 탓에 서버가 LCK 칩을 안 주면 **선택된 칩이 목록에 없어 순위표가 빈 채로 열리는** 상태가 가능했다. 사용자가 칩을 직접 고른 뒤에는(`_leagueTouched`) 칩 목록을 다시 받아도 그 선택을 덮지 않는다. 예전엔 LCK·LPL·LEC·LCS·월즈를 앞으로 당기는 고정 순서(`_chipOrder`)와 코드 기반 라벨(`_chipLabel`)이 있어, 백엔드가 순서나 표시명을 바꿔도 앱 배포 전엔 반영되지 않았다. 응답 전에는 LCK 칩 하나만 두고, 서버가 메타를 안 주거나(구버전) 조회에 실패하면 예전 하드코딩 5칩(LCK만 live)으로 폴백한다. 행의 팀 로고·순위·승-패·세트 득실 컬럼 사이 간격은 mockup CSS 그리드(`gap:8px`)와 맞춰 모든 컬럼 사이에 8px을 둔다. 헤더 우측 "전체 경기" 링크는 선택한 리그와 무관하게 항상 보이고 누르면 경기 리스트 화면을 연다(오늘 경기 섹션의 "일정 전체"와 같은 패턴). 첫 그룹만 펼쳐 두고 나머지 그룹은 카드 하단 "더보기"(`HomeViewModel.toggleStandingsExpanded`) 뒤에 둔다 — **라벨의 그룹 이름은 서버 응답(`StandingGroup.name`)에서 가져온다**(2026-10-06): 숨은 그룹이 하나면 "〈그룹 이름〉 N팀 더보기", 둘 이상이면 이름을 나열하는 대신 "M개 그룹 N팀 더보기"로 줄인다(버튼 한 줄을 넘기지 않으려고). 예전엔 "라이즈 그룹 N팀 더보기"로 박혀 있어 LCK 외 리그에서 틀린 이름이 떴다. **서버가 주는 그룹 이름은 표시 문구가 아니라 코드다**(실측: LCK `LEGEND`·`RISE`, ASIAN_GAMES `A`·`B`) — `standingsGroupLabel`(`apps/mobile/lib/features/standings/domain/standings_group_label.dart`)이 아는 코드는 한국어 그룹명으로, 한두 글자 기호(`A`·`B`)는 "그룹 A"로 바꾸고, 처음 보는 값은 그대로 둔다(빈칸보다 서버 값이 낫다). 빈 문자열이면 기존 폴백(레전드/라이즈 그룹)을 쓴다. 이 매핑 전에는 LCK 헤더에 "LEGEND"가 그대로 떴다. **표인지 대진인지는 리그 코드가 아니라 응답이 정한다**(2026-10-06): `/api/standings` 응답에 **`bracket` 이 실려 왔는지로만** 판단한다(`StandingsResult.hasBracket` → `HomeViewModel.standingsIsBracket`). 실려 오면 `toWorldsStandings()` 로 옮겨 기존 대진 UI를 그대로 재사용하고, 아니면 리그 테이블이다. 예전엔 `selectedLeague == 'WORLDS'` 하드코딩이라 월즈 말고는 어떤 리그도 대진을 못 그렸고, 그 월즈 칩마저 꺼져 있어 대진 UI가 죽은 코드였다. **`reason: "BRACKET_ONLY"` 로 판단하지 않는다** — 백엔드 소스(`StandingsService`) 확인 결과 그 값은 포맷 신호가 아니라 `SCOPES`(현재 LCK·ASIAN_GAMES·DEMACIA_CUP)에 **없는 리그 전부**에 붙는 기본값이라, 그걸 믿으면 LPL·LEC·EWC 처럼 대진 UI 와 무관한 리그까지 대진으로 오해한다. 데이터의 존재 자체를 신호로 삼으면 백엔드가 reason 체계를 바꿔도 앱이 흔들리지 않는다. 서버는 아직 `bracket` 을 안 주므로(형식은 warding-docs spec 에 선제시, 회신 대기) 지금 동작은 기존과 같다. 스위스·녹아웃 중 한쪽만 있으면 전환 버튼을 숨긴다(`worldsHasBothViews`). 월즈는 리그 테이블과 형식이 달라(`WorldsStandings` — 스위스 스테이지 전적 버킷 + 토너먼트 대진, warding-docs `features/home/mockup.html`의 `bodySwiss()`/`bodyTree()` 시안) 전용 카드(`_WorldsStandingsCard`)와 뷰 전환(`HomeViewModel.toggleWorldsView`)까지 구현해 뒀지만, 칩은 출시 보류로 다시 비활성(`live: false`)이다 — 백엔드가 월즈를 지원하지 않고(스위스+토너먼트 포맷이라 리그 테이블 API로도 못 받는다) 목업만 있는 채로 내보내지 않기로 했다. 코드는 그대로 남겨 뒀으니 칩의 `live` 값만 켜면 바로 다시 보인다(`HOME_MOCKS=true`에서만 데이터가 옴).
4. **커뮤니티** - 글 목록(기본 최신순). 인기순 칩은 커뮤니티가 활성화될 때까지 뺐다(백엔드 `sort=hot`은 남아 있고 `HomeCommunitySort.hot`도 남겨 뒀다). 평점 한줄평은 2026-10-01부터 이 섹션의 탭이 아니라 바로 아래 독립 섹션(5번)이다.
5. **평점 한줄평** - 커뮤니티 섹션 바로 아래 독립 섹션(`HomeReviewSection`). 커뮤니티 섹션과 같은 레이아웃(헤더 + 부제 "최신순" + 둥근 목록 상자, `HomeListBox`)을 쓰고 최대 5건만 보여준다(`HomeViewModel.reviews`). 탭 전환은 없고(부제는 고정 텍스트) 한줄평이 없으면 섹션 전체(헤더 포함)를 그리지 않는다.
6. **콘텐츠** - 뉴스·쇼츠 탭. 기본은 뉴스이고, 뉴스가 없으면 뉴스 탭을 숨겨 쇼츠만 보인다. 쇼츠는 10개 팀 공식 채널 + LCK 공식 채널만, 순수 최신순으로 카드 10개를 보이고 "전체/내 팀" 하위 필터 칩을 둔다. "내 팀"은 마이페이지 응원팀(없으면 로컬 캐시)이고 LCK 영상은 "전체"에만 나온다. 필터를 바꾼 직후 응원팀·영상을 다시 받는 동안은(`HomeViewModel.shortsLoading`) 안내 문구 대신 카드 자리를 그대로 차지하는 스켈레톤 덱을 보여준다 — 응원팀 조회가 끝나기 전의 중간 상태가 "응원팀 미설정" 안내로 잘못 보였다가 실제 결과로 바뀌는 깜빡임을 막기 위해서다(2026-10-01). 응원팀이 정말 없으면 설정 안내, 0건이면 "전체 보기" 버튼을 보인다. 필터 칩은 다른 칩 줄(간격 8)보다 좁은 간격(6, `NarChipMultiSelect.gap`)을 쓴다. 썸네일은 9:16 세로 `oardefault.jpg`를 먼저 시도하고 없으면(약 25%) 서버 썸네일로 폴백한다. 좌상단 배지는 채널 팀 로고 이미지(`TeamLogo`)다. 카드를 탭하면 전체화면 세로 피드(`ShortsFeedScreen`)가 열린다 — `youtube_player_iframe`의 `enableFullScreenOnVerticalDrag`/`autoFullScreen`을 꺼서 패키지 자체 전체화면 기능과 피드의 세로 스와이프·닫기가 충돌하지 않게 했다(2026-10-01).

공지 배너와 알림 미읽음 배지도 홈 상단에 있다.

**알림 배지 범위는 벨 목적지와 같아야 한다.** 배지는 `HomeViewModel.refreshUnreadNotifications`가 알림 API의 `unreadCount`로 세는데, 이 범위가 벨이 여는 화면의 읽음 처리 범위와 어긋나면 사용자가 배지를 지울 방법이 없어진다. 2026-09-29에 벨 목적지를 알림함에서 마이구독 탭으로 바꿨는데 배지는 `group=COMMUNITY`로 남아 있어, 마이구독에서 알림을 다 읽어도 배지가 그대로 남는 버그가 있었다(2026-10-01 수정). 마이구독 피드(`SubscriptionFeedViewModel`)는 `group` 없이 전체를 읽으므로 배지도 전체로 센다. 벨 목적지를 또 바꾸면 이 범위도 함께 맞춘다.

**벨로 열린 목록을 눈으로 확인하면 배지가 사라진다**(2026-10-07). 마이구독 화면을 나갈 때 `SubscriptionFeedViewModel.markAllReadOnExit`가 그 범위를 전부 읽음으로 넘긴다. 예전에는 카드를 **개별로 탭할 때만** 읽음 처리(`markRead`)가 돼서, 알림을 다 보고 나와도 탭하지 않은 건이 미읽음으로 남아 배지가 그대로였다.

**읽음 처리는 진입이 아니라 이탈 시점이다** — 진입 즉시 넘기면 머무는 동안 미읽음 강조(보라색 오버레이+점)가 사라져 "무엇이 새로 왔는지"를 볼 수 없다. 그래서 `markAllReadOnExit`는 목록 상태를 낙관적으로 고치지 않고 서버만 호출한다.

**이탈 처리는 `dispose`가 아니라 화면 전환 직전(네이티브 구독 화면의 `_leaveTo`(화면은 2026-12-07 에 지워졌고 웹 `subscription-feed` 가 대체한다))에 `await`로 끝낸다.** 홈은 진입하면서 `HomeViewModel` 생성자가 미읽음 수를 조회하는데(`refreshAll`), 읽음 처리(POST)를 기다리지 않고 전환하면 그 조회(GET)가 먼저 끝나 **옛 미읽음 수**를 받아 배지가 그대로 남는다. `dispose`는 `pushReplacement`가 새 화면을 만든 **뒤에** 불리므로 거기서 띄우면 이미 늦다(CodeRabbit 지적, 2026-10-07). `dispose` 쪽 호출은 그 전환을 거치지 않는 이탈(안드로이드 뒤로가기 등)을 받는 보완책으로 남겨 뒀다. 응답이 느릴 때 탭이 먹통으로 느껴지지 않게 2초에서 끊고 전환한다.

**건너뛰는 조건은 "첫 조회가 끝났고 그 결과가 0건"일 때뿐이다.** `_unreadCount`는 0에서 시작하고 생성자의 `load()`는 `await`되지 않으므로, 그 값만 보면 아직 응답이 안 온 초기값 0까지 "읽을 게 없다"로 오해해 목록이 뜨기 전에 나간 사용자의 알림이 미읽음으로 남는다(`_loadedOnce` 플래그로 구분).

알림함(웹 `/notifications`, `group=COMMUNITY`)에는 적용하지 않았다 — 거기는 수동 "모두 읽음" 버튼을 유지한다. 네이티브 `NotificationScreen` 은 웹이 대체해 지웠다.

앱이 포그라운드로 돌아오면 마지막 새로고침에서 30초 넘게 지났을 때만 전 섹션을 다시 불러온다(`HomeViewModel.refreshOnResume`). 섹션 로더마다 세대 번호가 있어 겹친 요청 중 늦게 도착한 옛 응답은 버린다. "커뮤니티 전체"는 다른 탭 전환처럼 `pushReplacement`로 커뮤니티 탭을 연다.

하단 네비는 홈을 포함한 모든 탭 화면에서 스크롤하면 `BottomNavShrinkController`로 축소된다(다른 탭과 동일한 동작으로 홈에도 연결). 활성 탭 칩은 최소 폭 없이 아이콘·라벨·패딩(수직 12·수평 16)만큼만 차지하고, 웹뷰 탭에서는 바가 탭 셸에 하나만 있어 탭을 바꾸면 활성 pill 이 새 위치로 이동한다([탭 셸](/architecture/tab-shell.md)).

**내 선수** 화면은 구독 전체를 보여주는 목록 화면이다(네이티브 `features/my_players/` 는 2026-12-07 에 지웠고 웹 `/my-players` 가 대체한다). 홈의 "구독 N명 전체"에서 push하며, 뒤로 가면 홈으로 돌아온다. **행을 누르면 하단 네비 "내 선수" 탭에서 그 선수의 페이지가 열린다**(웹이 `navigate('tab-myPlayer?id=<선수 id>')` 를 보내고 네이티브가 탭을 바꾼 뒤 그 탭의 웹을 `/my-player?id=` 로 새로 받는다). 브라우저·`navigate` 능력이 없는 환경은 선수 상세 `/player/<id>` 로 폴백하고, 이 기능이 없는 구앱은 탭만 바뀌어 기본 선수가 보인다.

# 데이터 출처

| 영역 | 출처 | 상태 |
|------|------|------|
| 오늘 경기 | 일정 API | 실데이터 |
| 순위표(LCK) | `/api/standings` | 실데이터 |
| 순위표(월즈) | 백엔드 미지원 — `worldsStandingsMock` 코드는 있으나 칩 비활성(출시 보류) | 미노출 |
| 커뮤니티 글 | 커뮤니티 글 목록 (홈은 `sort=latest`) | 실데이터 |
| 공지 배너 | 공지 API | 실데이터 |
| 쇼츠 | `/api/story/videos` (홈은 `sort=latest&size=10`, 내 팀은 `teamCode`·`size=30`, 리포지토리는 `latest\|views\|likes` 지원) | 실데이터 |
| 구독 선수 목록·수 | 구독 API | 실데이터 |
| 알림 미읽음 배지 | 알림 API (전체 — 벨 목적지와 같은 범위) | 실데이터 |
| 솔랭 상태 | `GET /api/mobile/me/solo-rank` (`ApiSoloRankSource`, 로그인 필수) | 실데이터 |
| 평점 한줄평 | `GET /api/mobile/ratings/recent` (`ApiReviewSource`, 인증 불필요) | 실데이터 |
| 뉴스 | `GET /api/home/news` (`ApiNewsSource`, 최신 TOP 5, 썸네일 이미지 표시) | 실데이터 |

**목업 게이트:** `kHomeMocks = bool.fromEnvironment('HOME_MOCKS')`(기본 꺼짐)가 켜져 있으면 `defaultSoloRankSource()`·`defaultReviewSource()`·`defaultNewsSource()`가 목업을 준다. 꺼져 있으면 셋 다 API 소스다. `HomeViewModel`·`MyPlayersViewModel`의 기본값이 이 함수들이다. 목업 화면은 `--dart-define=HOME_MOCKS=true`로만 본다. 월즈 순위표의 네이티브 repository 는 웹이 대체해 지웠다.

솔랭 API 매핑 규칙:

- 로그인하지 않았으면(토큰 없음) 요청하지 않고 빈 결과를 준다. 서버는 토큰이 없으면 401이다.
- `live.elapsedSeconds`는 `now − startedAt`, `finished.minutesAgo`는 `now − endedAt`, `durationMinutes`는 `durationSeconds / 60`이다.
- `win`이 null인 판(결과를 못 받음)은 승/패를 그릴 수 없어 끝난 경기에서 뺀다.
- 오프셋 없는 시각(뉴스 `createdAt`)은 KST로 해석한다(`parseServerTime`).
- 큰 카드 배경 챔피언 이미지는 `championName`으로 만든 Data Dragon 배경(웹 `championBackground`)을 먼저 쓰고, 이름으로 못 만들 때만 응답의 `championImageUrl`(정사각 아이콘)을 쓴다. 선수 페이지 솔랭 카드·구독 시트 배너·평점 화면 '플레이한 챔프' 카드도 같은 함수를 쓴다. 기본은 가로 스플래시(`/splash/`)이고, 크롭은 솔랭 카드·배너가 `50% 35%`, 평점 카드가 `center 40%` 다. **기본 스플래시에 다른 챔피언이 함께 그려진 챔피언(`SPLASH_SHARED_CHAMPIONS`, 지금은 자야·라칸)만** 세로 로딩 아트(`/loading/`, 308×560, 챔피언 단독)를 쓰고, 얼굴 쪽 크롭(`--portrait` 클래스, `50% 18%`, 평점 카드는 `center 22%`)으로 자른다. 자야·라칸 기본 스플래시는 같은 그림이라(라칸이 가운데) 자야를 하면 라칸이 보였다. 2026-12-15 에 잠시 모든 챔피언을 로딩 아트로 바꿨다가(#494) 얼굴만 크게 확대돼(예: 이즈리얼) 두 챔피언만 예외로 남겼다. 같은 문제가 있는 챔피언이 더 나오면 `apps/web/src/shared/lib/champion.ts` 의 `SPLASH_SHARED_CHAMPIONS` 에 Data Dragon 키를 더한다. 이름으로 URL을 만들 때는 표시명이 아니라 Data Dragon **키**를 넣어야 한다(공백·아포스트로피·`.`·`&` 제거 + `오공`→`MonkeyKing` 같은 예외표) — 웹 `shared/lib/champion.ts`, Dart `ChampionImage.ddragonKeyOf`가 같은 표를 가진다.

**팀 배지:** 팀 표시 원형(`TeamCodeBadge`, 네이티브 위젯은 2026-12-07 에 지웠고 웹은 `TeamBadge`)은 로고 이미지를 그린다. 오늘 경기(`teamImageUrl`)는 응답의 로고를 바로 쓰고, 팀 코드만 오는 솔랭·한줄평·내 선수는 `TeamLogoDirectory`(온보딩 팀 목록 캐시 기반 코드→로고 사전)에서 찾는다. 로고를 못 구했거나 불러오는 중이면 팀 코드 텍스트로 대신한다.

순위표·커뮤니티는 **사전을 먼저 보고, 사전에 코드가 없을 때만** 응답 이미지로 받친다(`TeamCodeBadge.fallbackImageUrl`, `TeamLogo` 도 같은 파라미터, 2026-10-06). 두 소스가 서로 다른 원본(여백·비율)을 줘서 프로팀은 사전 값으로 통일해야 로고 크기가 들쭉날쭉해지지 않는데(기존 결정), 사전은 온보딩 **팀** 목록이라 **국가대표가 없다** — ASIAN_GAMES 는 국기(`/images/flags/kor.png`)가 순위표 응답에만 있어서 사전만 보면 배지가 전부 빈 원이었다. 폴백 순서를 이렇게 두면 프로팀 통일성은 그대로 두면서 사전에 없는 팀(국가대표·신규 팀)은 백엔드가 준 이미지로 뜬다. 커뮤니티 작성자 배지도 같은 규칙으로 `CommunityAuthor.teamImageUrl`(작성 시점 스냅샷)을 받친다.

비회원(JWT 없음)은 어느 쪽이든 구독 0명으로 취급하되, 점선 빈 카드 대신 **구독했을 때 나오는 솔랭 큰 카드(`HeroCard`+`CheerCard`)를 더미 데이터로 그려 블러 처리**하고, 그 위에 "로그인해 응원하는 선수의 솔랭 현황을 확인해보세요" 문구와 "로그인하기" 버튼을 얹어 네이티브 로그인 화면으로 보낸다(2026-12-07, 웹 `GuestSoloPreview`·`LoginLock`). 콘텐츠의 쇼츠 "응원 팀" 탭도 같다 — 비회원이면 "전체" 쇼츠 카드를 블러 배경으로 깔고 같은 버튼을 보인다. 로그인한 사용자의 빈 카드("선수 구독하기")와 응원팀 미설정 안내는 그대로다.

쇼츠 참고:

- spec은 `/api/videos`, `popular`로 적었지만 백엔드 코드 기준은 `/api/story/videos`, `views`다.
- "내 선수" 필터와 제목·채널명 문자열 매칭은 제거했다(2026-09-30). 팀은 응답의 `teamCode`로 거르고 서버 `teamCode` 쿼리(nar-back-repo#545, 머지 대기)가 머지되기 전에는 클라이언트가 30건을 받아 응답 `teamCode`로 거른다.
- 카드를 누르면 앱 안 전체화면 세로 피드(`apps/mobile/lib/features/shorts/presentation/screens/shorts_feed_screen.dart`, `ShortsFeedViewModel`)가 열린다. 유튜브 공식 IFrame 임베드(`youtube_player_iframe`, 네이티브 WebView라 **스토어 릴리스 필요**)로 항상 무음 재생한다. 탭한 영상부터 시작하고 끝 3개 안쪽에서 다음 페이지(`page` 파라미터)를 이어 받는다. WebView는 현재 ±1 페이지만(최대 3개). 임베드 오류면 자동 스킵, 연속 3건이면 "재생할 수 없어요"+유튜브에서 열기. 정보(채널·제목·조회수·"유튜브에서 보기")는 플레이어 바깥 하단에 둔다. iOS 시뮬레이터에서 재생·자동 다음·오류 153 없음을 확인했고 Android·실기기(프레임 드롭·메모리)는 미확인. 활성화 시 `playVideo`만으론 미리 로드된 플레이어가 시작하지 않아 `loadVideoById`로 다시 로드한다.

# 진입·내비게이션

- 스플래시: JWT가 있으면 홈 탭 셸(`buildHomeScreen()`), 없으면 로그인.
- 로그인: 온보딩을 마친 계정은 홈 탭 셸, 아니면 온보딩.
- 온보딩 완료: 홈 탭 셸.
- 다른 탭의 '홈' 탭은 셸의 탭 전환(`showTab`)이다([탭 셸](/architecture/tab-shell.md)). 홈에서는 '홈'을 뺀 탭을 누르면 해당 화면으로 전환한다.

# 미결·후속

- 끝난 솔랭 카드의 KDA와 "경기 결과" 진입점은 미구현이다. 솔랭 DTO(직전 결과·`gameStartTime`)가 백엔드에 필요하다.
- 진행 중 솔랭 카드의 경과 시간 카운트업도 `gameStartTime`을 기다린다.
- 핀 고정 최대 인원이 정해지지 않아 인원 제한 없이 로컬 상태로만 둔다.
- 첫 응답이 오기 전에는 섹션마다 스켈레톤을 그린다(2026-10-02): 솔랭 큰 카드+끝난 경기 칩 줄·오늘 경기·순위표·커뮤니티·평점 한줄평·뉴스(쇼츠 덱은 기존). `HomeViewModel`의 `*Loading` 플래그(첫 응답이 성공이든 실패든 해제)로 판단하고, 이후 새로고침(5초 폴링 포함)은 마지막 값을 유지하며 스켈레톤을 다시 띄우지 않는다. 오늘 경기·평점은 첫 로드 뒤 비어 있으면 섹션이 통째로 사라지고, 뉴스는 비어 있으면 쇼츠만 남는다(뉴스 대기 중엔 뉴스 탭을 둔다). 공통 펄스는 `NarSkeleton`/`NarSkeletonBox`(`apps/mobile/lib/core/ui/nar_skeleton.dart`), 섹션 모양은 `home_skeletons.dart`.
- 새 `narSolo*` 핑크 색 토큰은 디자인 확인이 필요하다.
- 시뮬레이터 스크린샷 수동 확인이 남았다.
- 오늘 경기 카드의 리그 배지는 백엔드 `leagueInfo`/`leagueName` 문자열을 그대로 보여준다. LCK 등은 짧은 표시 이름이 오지만 `ASIAN_GAMES`처럼 새 리그는 원본 코드가 그대로 와서 배지에서 "ASIAN_GAMES..."로 잘린다(2026-09-29 확인) — 백엔드가 표시용 이름을 내려주거나 클라이언트에 리그 코드→표시 이름 매핑이 필요하다.
- spec의 API 표에서 "새로"로 표시된 항목 중 평점 최근순(`/api/mobile/ratings/recent`)은 연결했다(2026-10-01). 솔랭 DTO·`/api/mobile/home`·한글 활동명은 이번 범위 밖이다.

# 관련

- 기준 spec: `warding-docs/features/home/spec.md` (별도 레포)
- 계획: `docs/superpowers/plans/2026-09-24-home-screen-v29.md`
- 코드: `apps/mobile/lib/features/home/presentation/screens/`, `apps/web/src/_pages/my-players`(네이티브 `features/my_players/` 는 삭제), `apps/mobile/lib/features/home/presentation/viewmodels/home_viewmodel.dart`, `apps/mobile/lib/features/standings/data/`, `apps/mobile/lib/features/shorts/data/`
- 일정은 [경기](/features/matches.md), 솔랭 알림은 [솔랭 알림](/features/solo-rank-alarm.md).

# Citations

[1] [CLAUDE.md](../../CLAUDE.md)
