---
type: Architecture Pattern
title: 하단 네비 탭 셸
description: 하단 네비를 탭 화면 밖의 공통 셸(MainTabShell)로 올려 탭 전환 때 활성 pill 이 이어서 움직이게 한 구조.
tags: [architecture, navigation, bottom-nav, webview]
timestamp: 2026-11-29T00:00:00Z
---

# 하단 네비 탭 셸

## 문제

탭 전환이 `Navigator.pushReplacement` 로 화면을 통째로 교체했고 각 탭 화면이 자기 `AppBottomNav` 를
그렸다. 탭마다 바가 새로 만들어져, 활성 pill 이 이전 위치에서 새 위치로 움직일 방법이 없었다
(`State` 가 매번 새로 생긴다).

## 구조

- `app/navigation/main_tab_shell.dart` — `MainTabShell` 이 `AppBottomNav` 를 **하나만** 들고 현재 탭을
  상태로 갖는다. 본문은 방문한 탭의 `WebViewTabScreen`(셸 모드)을 `Offstage` 로 살려 두고 다시 마운트하지 않는다(아래 "선정 근거와 버린 대안" 표의 `IndexedStack` 항목 참고).
  `TabShellController` 가 앱 전역 접근 창구다(셸은 하나뿐).
- `app/navigation/tab_navigation.dart` — `showTab(nav, tab)` 이 단일 창구. 셸이 있으면 스택을 셸까지
  `popUntil` 하고 탭만 고른다. 없으면(콜드 스타트 딥링크·네이티브 폴백에서 출발) 셸을 만든다.
  `handleNavTabSelected`(바 클릭, 계측 포함)·`replaceWithTabScreen`(탭 밖에서 건너오기)이 이를 쓴다.
- `core/ui/app_bottom_nav.dart` — 활성 pill 한 장을 칸 위치·폭에서 보간해 옮긴다(280ms, easeOutCubic).
  전환 중 다시 눌러도 지금 보이는 상태에서 이어 간다.
- `core/ui/app_bottom_nav_dock.dart` — 바를 얹는 공통 장치(웹 시트가 열리면 숨김, 스크롤 축소).
  셸과 자기 바를 그리는 폴백 화면이 같이 쓴다.
- `WebViewTabScreen(shell: ...)` — 바를 그리지 않고 스크롤·`navVisible` 만 셸에 알린다. 네비 축소
  (`BottomNavShrinkController`)와 숨김 상태는 셸이 소유하고, 탭이 바뀌면 `reset` 한다.

## 탭 구성 — 5개 (2026-11-30 '내 선수' 추가)

홈 · 경기 · **내 선수** · 커뮤니티 · 마이페이지(기획 목업 `nav()` 순서). 마이구독·경기리스트는 enum 만 남은
셸 안의 탭이다(바에 없다).

- `AppNavTab.myPlayer` → 분석 값 `my_player`(`AnalyticsPage.myPlayer`). **`tab_name` 과 `page_view` 이름이
  같아야 한다** — 재탭을 `location_page == tab_name` 으로 판별하기 때문이다(테스트가 모든 탭을 대조한다).
  홈 '구독 N명 전체'가 여는 구독 선수 목록(`my_players`, `/my-players`)은 **다른 화면**이라 그대로 두었다.
- 본문은 웹 `/my-player`(`myPlayerRoute`) — 구독 선수의 선수 페이지를 탭 루트로 그린다. 상세는
  [선수 페이지](/features/player-page.md).
- 5탭 폭: 바 안쪽 311·scale 에서 활성 칸만 라벨 폭이고 나머지는 40 고정이라, 가장 긴 라벨(ko 마이페이지·
  en My Players)이 활성이어도 320~430 에서 칸이 겹치거나 넘치지 않는다(`app_bottom_nav_test` 가 탭×폭×언어로 확인).
- 아이콘은 기존 `empty-heart.svg`(목업의 heart 와 같은 윤곽 하트).
- `reloadOnEnter`(`app/navigation/tab_reload_policy.dart`) — 일정·경기·마이구독만 true 이고 홈·내 선수·커뮤니티·마이페이지는 false 다(웹이 가시성 변화로 스스로 갱신한다). 30초 유예(`staleAfter`)는 일정·경기에만 걸려 있고 마이구독은 들어올 때마다 다시 받는다.
  다시 받는 방식은 `WebViewWarmup.enter` 가 웹의 `window.__wardingRefresh`(`_app/layout/BridgeProvider.tsx` 가 `router.refresh()` 로 등록)를 먼저 부르는 소프트 새로고침이다. 문서를 교체하면 웹 스켈레톤이 한 번 더 그려져 "화면 → 스켈레톤 → 화면" 이 되기 때문이다(실측: 일정 탭). 함수가 없는 구버전 웹이면 `controller.reload()` 로 폴백한다.

## 선정 근거와 버린 대안

| 대안 | 판단 |
|---|---|
| `IndexedStack` 으로 탭 동시 마운트 | 탭별 브리지·훅이 겹친다 → 버림. 대신 방문한 탭만 `Offstage`+`TickerMode` 로 살리고 각 `Offstage` 에 `ValueKey(tab)` 을 단다(키가 없으면 새 탭을 열 때 위치가 밀려 떠 있던 탭이 다시 마운트된다). 탭을 떼었다 붙이면 플랫폼뷰가 빈 프레임을 그려 검은 화면이 보였다. 재진입은 `WebViewWarmup.enter(reload, staleAfter)` 로 부르고, 일정·경기는 마지막 로드 30초 안이면 다시 받지 않는다(홈·내 선수는 `reloadOnEnter` 가 false 라 애초에 다시 받지 않는다). iOS 는 미확인. 숨긴 탭은 `WebViewWarmup.setActive(false)` 로 웹에 알려 폴링·타이머를 멈춘다(웹 뷰는 `Offstage` 여도 `visible` 로 보고한다) |
| 바에 `Hero` | 라우트 전환이 있어야 동작하는데 전환 시간이 0 이다. 바가 하나로 유지되는 구조가 근본 해결 → 버림 |
| 탭마다 바 유지 + 바 State 를 전역 보관 | 숨은 전역 상태가 생기고 화면 수명과 어긋난다 → 버림 |
| 활성 칸마다 배경을 크로스페이드 | pill 이 "이동" 하지 않고 사라졌다 나타난다 → 바가 pill 한 장을 따로 그려 위치·폭을 보간 |

## 동작 규칙

- **계측.** `bottom_nav_tab_click`(재탭 포함)은 기존대로 `handleNavTabSelected` 가 찍는다. 라우트가 안
  바뀌므로 탭 전환 시 `AnalyticsRouteObserver.trackPage` 로 `page_view` 를 직접 찍는다(`prev_page` 규칙 동일).
  셸 위 화면이 닫혀 셸로 돌아올 때는 라우트에 박힌 진입 탭이 아니라 **지금 탭**이 기록된다
  (`bindTabShell`). 스택 정리 중의 pop 은 `runMuted` 로 `page_view` 를 내지 않는다.
- **`reloadOnEnter`.** 방문한 탭은 `Offstage` 로 살아 있어 다시 마운트되지 않는다. 재진입 때 다시 받을지는 `tab_reload_policy.dart` 의 `reloadOnEnter`·`reloadStaleAfter` 가 정한다(아래 "탭 구성" 절).
  탭 밖에서 같은 탭으로 건너오면(`force`) 본문을 새로 마운트해 예전의 `pushReplacement` 와 같게 한다.
- **뒤로가기.** 탭 화면에는 `PopScope` 가 없고 탭 전환은 라우트를 쌓지 않았다(교체). 그대로다 — 탭
  루트에서 시스템 뒤로가기는 앱 종료. 상세에서 탭을 요청하면 셸까지 되돌아간다.
- **네이티브 폴백.** 홈의 되돌리기 플래그 `kHomeUseWeb` 와 네이티브 `HomeScreen`, `tab_navigation` 의 `_shellCanShow` 분기는 2026-12-07 에 지웠고 `buildHomeScreen()` 은 항상 `MainTabShell` 이다. 네이티브 `ScheduleScreen` 은 2026-12-09 에 지웠다 — 홈 위젯 딥링크는 이제 웹 `/schedule`(월이 있으면 `scheduleMonthRoute` 로 `?month=YYYY-MM`)을 연다.
- 마이구독(바에 없는 탭)은 셸 안의 탭이다. pill 은 그 자리에서 사라진다.

## 한계

- 실기기·Android·성능은 확인하지 못했다.
- `resetToHome` 처럼 스택을 비우며 새 셸을 만드는 경로는, 옛 셸이 같은 탭 웹뷰를 쥔 채 잠시 겹친다
  (옛 `WebViewTabScreen.dispose` 가 새 브리지를 떼는 기존 위험 그대로). 현재 호출처가 없다.
