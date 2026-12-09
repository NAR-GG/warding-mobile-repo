---
type: Concept
title: 공용 컴포넌트
description: lib/core/ui/ 의 앱 전역 공용 위젯 — 버튼·탭·배지·다이얼로그. 화면마다 같은 모양을 다시 만들지 않는다.
tags: [design, components, ui]
timestamp: 2026-10-26T00:00:00Z
---

# 원칙

화면에 같은 모양이 두 번째로 필요해지면, 그 화면 폴더에 복사하지 말고 `apps/mobile/lib/core/ui/` 로
올려서 둘 다 그걸 쓴다. 색은 [색상 토큰](color-tokens.md), 수치는
[UI 스케일](ui-scaling.md) 규칙을 따른다(모든 공용 위젯이 `scale` 파라미터를 받는다).

변형이 필요하면 **새 위젯을 만들지 말고 기존 위젯에 variant/size 를 더한다.** 한 곳에서만
쓰는 모양(예: 선수 페이지 한줄평의 33×21 평점 배지)은 올리지 않고 그 화면에 둔다 — 호출부가
하나뿐인 공용 컴포넌트는 재사용이 아니라 겉도는 층이다.

# 주요 공용 위젯

| 위젯 | 파일 | 쓰임 |
|------|------|------|
| `RatingDistributionSection` | `screens/player_rating/component/` | 평균·별점·점수별 분포. 선수 평점 상세와 선수 페이지 팬 평점이 공유 |
| `NarButton` | `nar_button.dart` | 디자인 토큰 버튼(type1·type2·set1·구독) |
| `NarTabBar` | `nar_tab_bar.dart` | 페이지 상단 탭(page) / 섹션 내부 콤팩트 탭(compact) |
| `NarSelectDropdownField` | `nar_select_dropdown_field.dart` | 셀렉트 박스 + 펼침 체크박스 드롭다운. 경기 일정 필터와 경기 리스트 필터가 공유한다. `LabeledField` 로 감싸 쓴다 |
| `NarDetailHeader` | `nar_detail_header.dart` | 상세 화면 상단 바(뒤로·제목·trailing) |
| `NarBadge` 외 | `nar_badge.dart` | 시간·진영(BLUE/RED)·LIVE 배지 |

# 지운 것

2026-12-07 에 네이티브 화면이 웹(`apps/web`, `packages/ui`)으로 옮겨가면서 쓰는 곳이 없어진 공용 위젯을 `core/ui/` 에서 지웠다:
`NarCard`·`NarMoreButton`·`NarSectionTitle`·`NarStatBox`·`NarProgressBar`·`NarInput`·`NarRadio`·`NarSearchBar`·`NarSettingHeader`·`NarWordBreakText`·`BoardBadge`·`SearchSelectBox`·`SettingsCardSection`.
같은 날 홈·경기 일자·공지 네이티브 화면이 지워지면서 `BottomActionBar`·`DashedBorder`·`NarChip`·`NarChipMultiSelect`·`NarSkeleton`·`SoloFace`·`TeamCodeBadge`·`TeamLogo` 도 지웠다(남은 `team_logo_directory` 는 URL 캐시). `SubscribeBell`·`WinLossText` 는 선수 페이지의 위젯이었고 그 화면과 함께 지워졌다. 웹에는 `packages/ui` 의 `Card`·`Chip`·`SettingHeader`·`BoardBadge` 등이 짝을 이룬다.

# 관련

- [색상 토큰](color-tokens.md), [UI 스케일](ui-scaling.md)
- [파일 생성 규칙](/architecture/file-conventions.md)
- [선수 페이지](/features/player-page.md)

## 컴포넌트 토큰

웹과 쌍이 있는 컴포넌트의 수치는 `packages/design-tokens/source/common.json` 의 `component.*` 에 있다(375 기준 원시값, `scale` 곱은 소비 쪽). 현재 목록: `badge`·`button`·`commonButton`·`detailHeader`·`confirmDialog`(`NarAlertDialog`↔`ConfirmDialog`)·`tabBar`(`NarTabBar` page·compact)·`selectField`(`LabeledField`·`AppSelectBox`↔`.nsf`)·`bottomNav`(높이 72·바닥 간격 26, 웹은 `--nav-clear`). Dart 는 `AppDimens.component*`, 웹은 `--component-*` 로 읽는다. `badge` 의 Dart 쪽 `NarBadge` 는 네이티브 일정 화면 삭제 때 지워질 예정이다.
