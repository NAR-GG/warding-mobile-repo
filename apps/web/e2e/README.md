# 웹앱 e2e (Playwright)

웹뷰로 전환된 화면 전부를 **브라우저에서 실제로 띄워** 검증한다. 네이티브 e2e(`apps/mobile/integration_test/`,
시뮬레이터)와 별개다 — 이쪽은 Linux 러너 하나로 돌고, 외부 네트워크 없이 끝난다.

```bash
pnpm e2e:web                    # 토큰 빌드 → 웹 프로덕션 빌드(.next-e2e) → 목 서버·웹 서버 기동 → 전체 실행
pnpm --filter warding-web e2e   # 빌드를 이미 했다면 실행만 (특정 파일: ... e2e mypage --project=chromium-mobile)
pnpm e2e:web:record             # 공개 GET 응답을 실서버에서 새로 녹화 (아래 "목 API")
```

## 왜 Playwright 인가 (선정 근거)

| 요구 | 이유 |
|---|---|
| **WebKit 을 돌릴 수 있다** | iOS 는 `WKWebView` 다. Chromium 만 보면 사파리 계열 차이(스크롤·`<dialog>`·`100dvh`·타이머)를 놓친다. 실제로 WebKit 에서만 터진 문제가 있었다(→ 발견한 버그 표) |
| **모바일 뷰포트·터치·`isMobile`** | 설계 기준 폭 402×874 + 기기 프로필(`Pixel 7` / `iPhone 14 Pro`)을 프로젝트로 고정한다 |
| **`addInitScript`** | 페이지 JS 가 돌기 전에 가짜 `window.WardingBridge` 를 심는다 — 브리지 호출을 기록·응답하는 하네스의 전제다 |
| **CI 비용** | Linux 러너에서 브라우저만 받으면 된다(시뮬레이터·macOS 러너 불필요). 브라우저 캐시, 실패 시 트레이스·스크린샷 아티팩트가 내장돼 있다 |
| 대안 | Cypress 는 WebKit 이 실험적이고 `addInitScript` 에 해당하는 것이 약하다. Flutter `integration_test` 는 웹뷰 안을 못 본다. 수동 시뮬레이터 확인은 회귀를 못 막는다 |

버전은 `@playwright/test` **1.49.1 고정**이다(브라우저 빌드와 묶인다 — 올릴 때는 `ci-web-e2e.yml` 캐시 키도 같이 바뀐다).

## 구조

```
apps/web/
├── playwright.config.ts       프로젝트(chromium-mobile · webkit-iphone) + webServer 2개
└── e2e/
    ├── mock-api/
    │   ├── server.mjs         목 API (node http). 포트 4200
    │   ├── routes.mjs         로그인 필요·쓰기·상태가 있는 엔드포인트 핸들러
    │   └── recorded/          실서버에서 녹화한 공개 GET 응답(정리본)
    ├── support/
    │   ├── bridge.ts          가짜 `WardingBridge` — 메시지 기록·응답·env 방송
    │   └── test.ts            공용 fixture (쿠키·브리지·외부 이미지 차단·api 로그)
    └── specs/                 화면별 시나리오
```

### 목 API (`mock-api/`)

웹 서버가 **서버에서** API 를 부른다(SSR·서버 액션) — 브라우저 쪽 `page.route` 로는 가로챌 수 없다. 그래서
`packages/api/src/client.ts` 의 `API_HOST` 를 환경변수 **`WARDING_API_HOST`** 로 바꿀 수 있게 했다
(기본값은 운영이라 변수를 빼먹어도 안전하다 — `--dart-define` 규칙과 같다). e2e 만 `http://127.0.0.1:4200` 을 준다.

응답 출처 우선순위: ① `routes.mjs` 핸들러 → ② `recorded/` → ③ 없으면 **404 + `MISS` 로그**.
`smoke.spec.ts` 마지막 테스트가 "목이 모르는 GET 이 하나도 없다"를 단언하므로, 새 화면이 새 엔드포인트를
부르면 CI 가 바로 알려 준다.

- **인증**: `Authorization: Bearer e2e-token` 만 로그인이다. **그 외 토큰은 어디서나 401**(만료·위조 시뮬레이션).
  쿠키가 없으면 웹이 토큰 없이 부른다(비로그인).
- **쓰기 로그**: POST/PUT/DELETE 는 `{method, path, body, auth}` 로 쌓이고 `GET /__e2e/requests` 로 읽는다.
  테스트는 `api.requests()` 로 **요청 본문을 Dart repository 가 보내는 것과 대조**한다(필드·타입).
- **상태**: 좋아요 토글·알림 삭제·프로필 같은 상태는 메모리에 있고 매 테스트 시작에 `/__e2e/reset` 으로 초기화된다.
  프로필 잠금 같은 변형은 `POST /__e2e/profile` 로 주입한다.
- **녹화**(`E2E_MODE=record`): 목에 없는 공개 GET 을 실서버에 **토큰 없이** 요청해 `recorded/` 에 저장한다.
  저장 전 `email·token·jwt·password·phone·secret` 성격의 키를 지우고, 작성자 `nickname` 은 `사용자<id>` 로 바꾼다.
  **날짜(`2026-11-25`·`2026-11`)는 파일 이름에서 `DATE` 로 눕힌다** — 웹 서버가 '오늘'을 기준으로 부르므로
  안 그러면 녹화한 날이 지나는 순간 전부 누락이 된다. 대신 날짜가 들어가는 화면은 "오늘" 같은 상대 날짜를 단언하지 않는다.
- **Next 데이터 캐시**(`revalidate`)가 디스크에 남아 이전 실행의 응답을 돌려주면 목이 호출되지 않는다 —
  `playwright.config.ts` 의 웹 서버 명령이 시작 때 `.next-e2e/cache/fetch-cache` 를 지운다.

### 브리지 하네스 (`support/bridge.ts`)

`src/shared/bridge/protocol.ts` 가 계약이다. 하네스는 `addInitScript` 로 `window.WardingBridge.postMessage` 를 심어

- Stage A·C 메시지 **전부를 기록**한다(`bridge.calls('setPref')`, `bridge.messages()`). 기록은 `sessionStorage` 에 쌓여 페이지 이동을 넘는다.
- Stage C 요청에 응답한다 — `getPref`/`setPref`(네이티브 `kWebPrefs` 기본값 포함), 알림 권한, 기타는 `null`.
- 페이지가 수신 함수(`__wardingReceive`)를 설치하면 Stage B `env` 를 한 번 방송한다.

시나리오별 옵션은 `test.use({ bridgeOptions: {...} })`: `hasBottomNav`, `supports`(구앱 흉내: 능력 제외), `enabled:false`
(브리지 없는 일반 브라우저), `skipEnv`, `failMethods`(해당 호출을 reject), `notificationPermission`.
로그인 상태는 `test.use({ auth: 'good' | 'expired' | 'none' })`, 언어는 `lang: 'ko' | 'en'`.

외부 요청(이미지 CDN·유튜브 등)은 전부 막고 이미지는 1×1 PNG 로 대신한다 — 오프라인에서 결정적이고, 깨진 이미지 검사
(`expectNoBrokenImages`: 로드가 끝났는데 `naturalWidth === 0`)가 우리 쪽 잘못된 `src` 만 잡는다.

## 커버리지

| 화면 | 스펙 | 확인하는 것 |
|---|---|---|
| 전 라우트 27개 | `smoke` | 응답 <400, 에러 화면·`pageerror` 없음, 깨진 이미지 0, 목 누락 엔드포인트 0 |
| 로그인 상태 | `auth` | 비로그인·만료 토큰(401)에서 보호 화면이 깨지지 않고 안내를 그림, 공개 화면은 정상 |
| 홈 | `match-home` | 섹션·리그 칩 링크·대진 펼침/접힘·탭 전환·알림 배지 |
| 일정 | `schedule` | 필터 시트(열기·✕·배경·초기화 버튼·화면 안), 월 선택 시트, 스포방지, 알림 시트, 탭 웹뷰 `scroll`/`navVisible` 브리지, 구앱 능력 없음 |
| 경기 상세 | `match-home` | 헤더·탭 3개·세트 시트·선수 행·광고·뒤로 |
| 커뮤니티 | `community` | 목록·검색·글쓰기(본문 BLOCKS JSON·링크 시트·임시저장/불러오기·나가기 확인)·알림함(스와이프 삭제)·내 활동·내 리뷰 삭제 |
| 글 상세 | `community`, `post-detail` | 추천·스크랩·댓글(본문 `{body}`)·사진 → `openPhotoViewer`·메뉴·신고 본문·비로그인 쓰기 차단 |
| 마이페이지·계정·탈퇴 | `mypage` | 링크·언어 시트(`setPref`)·방해 금지 `PUT`(세 필드)·로그아웃/탈퇴 브리지·실패 처리 |
| 프로필 수정 | `mypage`, `profile-write-extra` | 저장 본문 `{name,tag,favoriteTeamId,profileImageUrl}`·409 중복·응원팀 30일 잠금 |
| 캘린더·경기 리스트 설정 | `mypage` | `getPref` 초기값·`setPref` 값 |
| 공지·광고 안내·응원 광고 | `content` | 고정 공지 순서·본문·외부 링크·가격표·없는 공지 |
| 내 선수·선수 상세·평점 | `content` | 구독 시트 → `POST {playerId}`·평점 `PUT {rating:정수, comment}`·탭·검색 |
| 구독 피드·설정·마이 구독 설정 | `content` | 필터 칩·탭·스위치 3개·알림 권한 배너 → `requestNotificationPermission` |
| 영어 | `i18n-nav` | 번역 화면 9개 영어 문구·`<html lang>`·영어 로그인 안내 |
| 네비 여백·브리지 없음·구앱 | `i18n-nav` | `data-nav`·`--nav-clear`·바닥 고정 버튼이 뷰포트 안·브리지 없는 브라우저·`env` 미수신 |

## e2e 가 잡은 문제

| 문제 | 어떻게 드러났나 | 조치 |
|---|---|---|
| **`env` 브로드캐스트를 늦게 마운트한 구독자가 영영 못 받는다** — 마이페이지 앱 버전이 비어 보임 | WebKit 에서만 `앱 버전` 테스트가 실패(하이드레이션이 `env` 보다 늦음) | `onBroadcast('env')` 가 마지막 `env` 를 구독 즉시 한 번 다시 준다(`shared/bridge/client.ts`) |
| **영어 메시지 98개가 한국어 그대로**(로그인 필요·불러오기 실패·접근성 이름·빈 상태 등) | 영어 모드 "로그인 필요" 테스트가 영어 문구를 못 찾음 | `en.json` 번역 + `messages.test.ts` 가 영어 파일의 한글 잔존·ko/en 키 불일치를 막는다 |
| 만료 토큰(401)이면 보호 화면이 곧바로 '로그인 필요' 로 떨어진다(프로필 수정 사례) | `auth.spec.ts` 가 현재 계약으로 고정 | **복구 경로는 이 PR 범위 밖** — 갱신 경로가 생기면 시나리오를 추가한다 |

## 새 화면을 추가할 때

1. `support/routes.ts` 의 `ROUTES` 에 경로를 넣는다. 새 엔드포인트를 부르면 마지막 테스트가 실패한다.
2. 공개 GET 이면 `pnpm e2e:web:record` 로 녹화하고 `recorded/` 를 커밋한다(개인 정보가 없는지 diff 를 본다).
   로그인이 필요하거나 쓰기면 `mock-api/routes.mjs` 에 핸들러를 추가한다 — **응답 모양은 `packages/api/src/*/fixtures` 와
   `wiki/references/openapi_spec.json` 을 따른다.**
3. 쓰기가 있으면 `api.requests()` 로 본문을 단언하고, **Dart repository 의 `jsonEncode` 와 필드가 같은지** 확인한다.
4. 선택자는 역할·접근성 이름(`getByRole`)을 우선한다 — 문구가 바뀌면 테스트가 먼저 알려 준다.

## 알려진 한계

- 실서버가 아니라 **녹화본·핸들러**다. 서버 응답 형태가 바뀌어도 이 스위트는 모른다(그건 `packages/api` 매퍼 회귀 테스트와 주기적 재녹화의 몫).
- 쓰기 엔드포인트의 응답 모양 일부는 실서버로 확인하지 못한 Dart 본문을 따른 것이다(`packages/api` 주석과 같다).
- 네이티브 쪽(쿠키 심기·실제 브리지·네비 렌더)은 못 본다 — 가짜 브리지 규약까지만 검증한다. 규약 자체는 `ci-bridge-test.yml`(Dart) 과 `client.test.ts` 가 지킨다.
- 인증 만료 **복구**(토큰 갱신) 시나리오는 갱신 경로가 생긴 뒤 `auth.spec.ts` 에 추가한다. 지금은 "깨지지 않고 로그인 안내를 그린다"까지만 고정한다.

## 동시에 돌리지 않는다 · 스트레스 재현

- **e2e 는 한 번에 하나만 돈다.** 웹(4300)·목 API(4200) 포트, 목 서버 상태, `e2e/.results` 를 공유한다. 두 번째 실행은
  첫 실행의 서버를 재사용하며 `/__e2e/reset` 으로 쓰기 로그를 지우고(`DELETE 기대 1 / 실제 0`), 결과 폴더를 비워 트레이스를
  없앤다(ENOENT). 둘 다 간헐 실패로만 보여서 `e2e/support/single-run.ts` 가 설정 로드 시점에 막는다(PID 잠금).
  `pnpm e2e:build` 가 도는 중에 실행하는 경우는 막지 못한다.
- **`E2E_CPU_THROTTLE=20`**(크로미움 전용) — CPU 를 늦춰 마운트 뒤 재렌더 구간을 늘린다. "보인 뒤 노드가 교체되는" 경쟁을 드러내는 스트레스
  옵션이다. 요소가 마운트 뒤 상태로 종류를 바꾸는 컴포넌트(`ShortsRail`)를 건드렸다면 이 값으로 `--repeat-each` 를 돌려 본다.
