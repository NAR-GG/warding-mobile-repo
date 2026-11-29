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
  상태로 갖는다. 본문은 현재 탭의 `WebViewTabScreen`(셸 모드) **하나만** 마운트한다.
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
- `reloadOnEnter` — 실시간 응원·솔랭 상태를 보여 주므로 들어올 때마다 다시 받는다.

## 선정 근거와 버린 대안

| 대안 | 판단 |
|---|---|
| `IndexedStack` 으로 탭 동시 마운트 | 플랫폼뷰(WKWebView) 여러 개가 동시에 살고 브리지 채널이 겹친다. `WebViewWarmup` 이 탭별 컨트롤러를 이미 보관하므로 본문 교체는 즉시라서 이득이 없다 → 버림 |
| 바에 `Hero` | 라우트 전환이 있어야 동작하는데 전환 시간이 0 이다. 바가 하나로 유지되는 구조가 근본 해결 → 버림 |
| 탭마다 바 유지 + 바 State 를 전역 보관 | 숨은 전역 상태가 생기고 화면 수명과 어긋난다 → 버림 |
| 활성 칸마다 배경을 크로스페이드 | pill 이 "이동" 하지 않고 사라졌다 나타난다 → 바가 pill 한 장을 따로 그려 위치·폭을 보간 |

## 동작 규칙

- **계측.** `bottom_nav_tab_click`(재탭 포함)은 기존대로 `handleNavTabSelected` 가 찍는다. 라우트가 안
  바뀌므로 탭 전환 시 `AnalyticsRouteObserver.trackPage` 로 `page_view` 를 직접 찍는다(`prev_page` 규칙 동일).
  셸 위 화면이 닫혀 셸로 돌아올 때는 라우트에 박힌 진입 탭이 아니라 **지금 탭**이 기록된다
  (`bindTabShell`). 스택 정리 중의 pop 은 `runMuted` 로 `page_view` 를 내지 않는다.
- **`reloadOnEnter`.** 탭 본문이 탭 전환마다 새로 마운트되므로(`initState`) 그대로 "들어올 때마다" 다.
  탭 밖에서 같은 탭으로 건너오면(`force`) 본문을 새로 마운트해 예전의 `pushReplacement` 와 같게 한다.
- **뒤로가기.** 탭 화면에는 `PopScope` 가 없고 탭 전환은 라우트를 쌓지 않았다(교체). 그대로다 — 탭
  루트에서 시스템 뒤로가기는 앱 종료. 상세에서 탭을 요청하면 셸까지 되돌아간다.
- **네이티브 폴백.** `kHomeUseWeb=false` 의 `HomeScreen` 등은 자기 바를 그린다. 이 화면에서 탭을
  누르면 셸이 만들어지고, 셸에서 홈(네이티브)으로 가면 셸을 네이티브 홈으로 교체한다.
- 마이구독(바에 없는 탭)은 셸 안의 탭이다. pill 은 그 자리에서 사라진다.

## 한계

- 실기기·Android·성능은 확인하지 못했다.
- `resetToHome` 처럼 스택을 비우며 새 셸을 만드는 경로는, 옛 셸이 같은 탭 웹뷰를 쥔 채 잠시 겹친다
  (옛 `WebViewTabScreen.dispose` 가 새 브리지를 떼는 기존 위험 그대로). 현재 호출처가 없다.
