---
type: Reference
title: 네이티브가 직접 부르는 API
description: Flutter 앱(api_config.dart)이 부르는 서버 경로의 단일 출처 표와, 그 경로를 웹·OpenAPI 스펙과 맞추는 대조 테스트.
tags: [reference, api, native, parity]
timestamp: 2026-12-08T00:00:00Z
---

# 네이티브가 직접 부르는 API

웹으로 간 화면의 호출은 `packages/api`(TS)로 옮겨 갔고, 네이티브에는 아래 경로만 남는다. 경로 문자열은 `apps/mobile/lib/core/config/api_config.dart` 와 `packages/api/src/**/index.server.ts` 에 따로 있다(코드 생성 없음). 어긋나지 않게 하는 장치는 아래 "대조 테스트"다.

## 경로 표 (api_config.dart 기준, 57개)

| 묶음 | 경로 | 부르는 곳 |
|---|---|---|
| 인증 | `/auth/mobile/{kakao,naver,google,apple}` · `/auth/refresh` · `/auth/me` | `auth_service` |
| 기기 | `/mobile/me/devices[/{id}]` | `device_repository` (FCM) |
| 라이브 액티비티 | `/mobile/me/live-activities[/start-token]` | `live_activity_push_token_repository` |
| 온보딩 | `/auth/onboarding[/leagues·teams·players]` | `onboarding_repository_impl` |
| 일정·경기 목록 | `/mobile/schedules[/calendar·filters]` · `/mobile/matches` · `/categories/tree` | `schedule_repository_impl` · `category_repository_impl` (홈 위젯·일정 화면) |
| 구독 | `/mobile/me/{player-subscriptions,notification-subscriptions,match-subscriptions}` | `subscription_repository_impl` · `match_subscription_repository_impl` |
| 알림 피드 | `/mobile/me/notifications[...]` | `member_notification_repository_impl` |
| 커뮤니티 | `/mobile/community/{posts,comments,reports,blocks,link-preview}` · `/auth/me/community-image/signature` | `community_*_repository` (푸시로 여는 글 상세·글쓰기) |
| 공지·광고·쇼츠 | `/notices[...]` · `/ads` · `/story/videos` | `notice_repository_impl` · `ad_repository` · `shorts_repository_impl` |
| 경기 상세 | `/mobile/matches/{id}[/games]` · `/mobile/live/games/{id}/{champions,events}` | `match_detail_repository_impl` |
| 호스트 | `API_HOST` · `WEBVIEW_HOST`(웹뷰 13곳) · `nar.kr/{terms,privacy}` | 로그인 동의 문구 · 웹뷰 컨테이너 |

이 표는 2026-12-08 `api_config.dart` 를 기준으로 쓴 것이고, 경로가 늘거나 줄면 이 표를 함께 고친다(대조 테스트는 표가 아니라 `api_config.dart` 를 읽는다).

## 대조 테스트 — `packages/api/src/endpoints.parity.test.ts`

`pnpm test`(PR마다 `ci-web-build.yml`)가 `api_config.dart`·`packages/api` 소스·`wiki/references/openapi_spec.json` 세 곳에서 경로를 읽어 정규화한 뒤 아래를 단언한다. 정규화는 쿼리 제거, `/api` 접두사 제거, 경로 파라미터(`$id`·`${expr}`·`{id}`)를 `{}` 로 통일하는 것이다. 읽기 코드는 `endpoints.parity.helpers.ts` 에 있다.

1. 추출기가 두 쪽에서 충분히 읽어 냈다(Dart 50개·TS 45개·겹침 35개 이상). 형식이 바뀌어 추출이 깨지면 이 단언이 먼저 실패한다.
2. 한쪽에만 있는 경로가 다른 쪽에만 있는 경로와 편집거리 2 이하이면 오타로 보고 실패한다(`/community/link-preview` ↔ `/community/link-previews` 같은 것).
3. Dart 경로와 TS 경로가 각각 스펙에 있다. 스펙에 없는 경로는 테스트 안의 `UNDOCUMENTED_IN_SPEC` 목록과 정확히 같아야 한다. **목록에 없는 경로가 생기면 실패하고, 목록의 경로가 스펙에 생기거나 아무도 안 부르게 돼도 실패한다**(예외가 조용히 남지 않게).

### 스펙에 없는 경로(알려진 예외 5개)

| 경로 | 누가 부르나 |
|---|---|
| `/ads` | Dart·웹 |
| `/notices/by-slug/{slug}` | Dart·웹 |
| `/mobile/players/{id}` · `/mobile/players/{id}/solo-rank` | 웹(선수 페이지) |
| `/mobile/solo-rank/players/{id}/cheers` | 웹(솔랭 응원) |

스펙 스냅샷(`openapi_spec.json`)이 서버보다 뒤처졌다는 신호다. 2026-11-17 커밋 이후 갱신되지 않았다. 최신 스펙은 `tools/fetch_api_spec.py` 로 받는데 Basic Auth 자격 증명이 필요해 이 문서를 쓸 때는 받지 못했다.

### 한계

- 경로 문자열만 본다. HTTP 메서드·쿼리 키·요청 본문·응답 형태는 보지 않는다.
- Dart 는 `'$apiBaseUrl...'` 로 시작하는 문자열 리터럴만 읽는다. 다른 방식으로 URL 을 만들면(예: `Uri.https`) 보이지 않는다.
- TS 는 `index.server.ts` 의 템플릿 리터럴과 `const x = \`...\`` 바인딩을 정규식으로 읽는다. 함수 인자로 경로 조각을 받는 헬퍼(`meCommunityUrl(path)`)는 그 조각을 `{}` 로 보므로 스펙 대조가 약하다. `+` 로 이어 붙인 문자열은 합치지만, 그 밖의 문자열 조립(배열 `join` 등)은 못 읽는다.
- 경로 파라미터 `{}` 는 스펙의 어떤 구간과도 맞는 것으로 본다(스펙 쪽 `{}` 는 `{}` 에만 맞는다). 그래서 파라미터 자리에 엉뚱한 리터럴이 와도 통과할 수 있다.
