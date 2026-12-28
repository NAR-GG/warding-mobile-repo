# apps/mobile (Flutter) 개발 가이드

레포 전체 규칙(릴리즈·wiki·PR·monorepo 배치)은 [루트 CLAUDE.md](../../CLAUDE.md)에 있다. 이 문서는 `apps/mobile/` 을 고칠 때 적용하는 규칙이다. 웹↔네이티브 브리지는 웹 쪽 짝이 [apps/web/CLAUDE.md](../web/CLAUDE.md) 와 `apps/web/src/shared/bridge/` 에 있다.

## 아키텍처: MVVM

상태와 로직은 ViewModel에, UI는 View에 둔다.

- **Model** (`domain/`, `data/`): 데이터 모델 클래스와 데이터 소스(API).
- **ViewModel** (`presentation/viewmodels/`): `ChangeNotifier`를 상속한다. 화면 상태와 비즈니스 로직을 담당하고 `notifyListeners()`로 변경을 통지한다.
  - `BuildContext`에 의존하지 않는다.
  - 화면 전환은 생성 시 주입받은 콜백(`onFinish` 등)으로 View에 위임한다.
- **View** (`presentation/screens/`): UI만 담당한다.
  - `ListenableBuilder`로 ViewModel을 구독한다.
  - 사용자 이벤트는 ViewModel 메서드 호출로 위임한다.
  - 화면 전환(`Navigator`)만 View에서 직접 처리한다.

예) 온보딩: `OnboardingViewModel`(ChangeNotifier)이 단계 이동·선택·권한 상태를 갖고,
`onboarding_screen.dart`와 `step/*` 위젯은 이를 구독해 렌더링만 한다.

## 폴더 구조

**feature 단위 구조다.** 기능별로 `data`·`domain`·`presentation` 세 레이어를 한 폴더에
모은다. 이전에는 레이어가 최상위 축(`model`·`repository`·`viewmodel`·`screens`)이어서
한 기능을 작업할 때 네 군데를 오가야 했다.

**규칙은 한 문장이다 — 기능 소유면 `features/`, 아니면 `core/`.**

```
apps/mobile/lib/
├── features/     기능별 13개
│   └── {기능}/
│       ├── data/           repository, API 예외, 그 기능 전용 DTO
│       ├── domain/         모델, 규칙·상수
│       └── presentation/
│           ├── screens/    화면 (멀티스텝은 step/, guide 는 page/)
│           ├── viewmodels/ ViewModel
│           └── widgets/    그 화면 전용 위젯
├── app/          앱 셸 — 기능 2개 이상의 화면·구현을 알아야 하는 코드
│   ├── deeplink/           외부(푸시·홈 위젯) → 앱 진입
│   ├── navigation/         화면 이동 (경기 상세 창구, 탭 전환)
│   ├── bridge/             웹뷰 컨테이너·웹↔네이티브 브리지·웹 설정 저장
│   ├── di_container.dart   인터페이스 ↔ 구현 등록
│   └── app_hooks.dart      core 에 비워 둔 자리를 채우는 조립
├── core/         기술만 — 도메인 개념이 없다
│   ├── ui/                 앱 전역 공용 위젯 22개(webview/ 2 포함)
│   ├── util/               순수 함수·포맷터 14개
│   ├── config/             앱 설정 (API URL, 키 등)
│   ├── error/              Failure 계층, API 상태 예외
│   └── data/               예외 → Failure 매퍼
├── main.dart     진입점
└── firebase_options.dart   생성물
```

## 빌드 설정과 웹뷰 브리지

**flavor 를 쓰지 않는다.** 조사한 실제 앱 8개 중 dev/prod 분리에 flavor 를 쓴
곳은 0개였고, flavor 를 쓰는 3개(aves·Musify·ente)는 전부 **번들ID가 갈리는
배포 채널**(Play/F-Droid) 문제였다 — aves 는 dimension 이름이 아예 `"store"` 다.
flavor 를 넣으면 릴리즈 빌드 명령(`flutter build ipa`·`appbundle`)과 CI 여러 곳에
`--flavor` 를 붙여야 하고 **그건 태그를 밀어야 검증된다.** 대신 Flutter 공식 CD 문서가 권하는
`--dart-define` 을 쓴다 — `WEBVIEW_HOST`·`API_HOST` 가 그 축이고, **기본값이 운영이라
플래그를 빼먹어도 안전하다.**

판별 기준 한 줄: **두 버전이 한 기기에 동시에 설치돼야 하면 flavor, 아니면
`--dart-define`.**

**웹 ↔ 네이티브 브리지는 Stage A·B·C 를 전부 쓴다.** 규약을 양쪽에 짝으로 둔다 —
`apps/web/src/shared/bridge/protocol.ts` ↔
`apps/mobile/lib/app/bridge/bridge_protocol.dart`. **코드 생성이 없으므로 한쪽을
고치면 반드시 다른 쪽도 본다.**

**웹은 즉시 배포되고 앱은 업데이트를 기다린다 — 그래서 능력 목록을 쓴다.**
새 브리지 메시지를 웹이 쓰기 시작하면 구버전 앱은 그걸 모른다. 네이티브가
`kBridgeCapabilities` 로 처리 가능한 메시지를 선언하고, 웹은 `isSupported()`
로 물은 뒤 **아니면 자체 구현으로 그린다**(Hotwire Native·토스·당근
metabridge·Capacitor 가 모두 이 모양이고, **메서드명에 `v2` 를 붙이는 곳은
없었다** — 판정 단위는 메서드다).

- **기본값은 웹 폴백이다.** 모르면 `isSupported()` 가 false 라 구버전 앱도
  새 웹도 안전한 쪽으로 떨어진다. `refreshAuth` 가 그 선례다 — 능력이 없는 구앱은
  웹이 기존 "로그인 필요" 안내로 떨어진다. (`share` 와 `auth-changed` 브로드캐스트는 웹이
  쓰는 곳이 없어 2026-12-07 에 프로토콜에서 지웠다. 공유 기능을 다시 넣으면 능력 목록과
  웹 폴백 `navigator.share` 를 함께 설계한다. 구앱이 모르는 Stage C method 는 "모르는
  method" 에러 응답이 간다.)
- **메시지를 추가하면 `kBridgeCapabilities` 에도 추가한다.** 빠뜨리면 웹이
  미지원으로 보고 폴백을 그린다(조용히 깨지는 것보다 낫지만 기능은 안 나간다).
- **버전 문자열로 분기하지 않는다.** `appVersion` 은 로그·문의 대응용이다 —
  `1.0.9` vs `1.1.0` 처럼 자릿수를 독립 비교하다 틀리는 사고가 흔하다.
- **모르는 Stage A 메시지는 `unsupported` 로 웹에 되돌린다.** 전에는 조용히
  삼켜서, 웹은 보냈다고 믿고 사용자는 버튼이 안 먹는 이유를 몰랐다.
- **하단 네비 연동 메시지 4개** — `scroll`(Stage A, 웹 `scrollY` → 네이티브
  `BottomNavShrinkController.handleScrollY` 가 같은 규칙으로 축소·복귀),
  `navVisible`(Stage A, 웹 `<dialog>` 가 열린 동안 네비 숨김 — 앱이 받으면 웹이
  `data-nav-hidden` 을 세워 바닥 여백 `--nav-clear` 를 0 으로), 알림 권한
  `getNotificationPermission`·`requestNotificationPermission`(Stage C, 마이 구독
  안내 배너 — 영구 거부면 앱 설정으로). 웹 쪽은 `_app/layout/NavBridge.tsx`·
  `shared/bridge/useNotificationPermission.ts`. 네비가 없는 화면(`WebViewScreen`)은
  scroll·navVisible 을 **조용히 무시**한다(`unsupported` 로 되돌리지 않는다).
- **햅틱은 `haptic`(Stage A, `style`: `selection`·`light`·`medium`)이다.** 웹 `BridgeProvider` 가
  `[role="switch"]`·체크박스·라디오 클릭을 전역에서 잡아 `selection` 을 보내고, 브리지를 모르는
  `packages/ui` 는 `warding:haptic` 이벤트(`requestHaptic`)만 쏜다(당겨서 새로고침이 발동 지점을 넘을 때 `light`).
  구앱은 능력이 없어 웹이 보내지 않는다.
- **iOS 가장자리 스와이프 뒤로가기는 `WebEdgeSwipeBack` 이 웹뷰를 감싸 손가락을 따라 민다.** 누르는 순간
  `__wardingCanSwipeBack()` 으로 되돌아갈 곳이 있는지 묻고(없으면 밀리지 않는다), 화면 폭 35% 이상 끌거나
  튕기면 끝까지 밀어낸 뒤 `__wardingSwipeBack({ animate: false })` 로 웹의 역방향 전환 없이 뒤로 가고, 화면
  배경색으로 덮었다 걷는다. 웹뷰 하나라 이전 화면을 밑에 깔 수는 없다.
- **분석 이벤트는 `track`(Stage A) 으로 네이티브에 넘긴다.** 식별·세션을 앱 한 곳에 두려고
  웹이 직접 분석 SDK 를 부르지 않는다. 웹 `shared/bridge` 의 `track(event, props)` 는 능력
  `track` 이 없으면(구앱·브라우저) 아무것도 보내지 않고 `false` 를 돌려준다. 네이티브
  `app/bridge/web_track.dart` 가 **이름 목록이 아니라 형식 규칙**으로 거른다(2026-12-13) — 이벤트·프로퍼티 키·
  `location_page` 는 소문자 `snake_case` 50자 이하(`mp_` 금지), 값은 불리언·숫자·100자 이하 문자열, 프로퍼티 20개까지.
  하나라도 어긋나면 그 이벤트를 통째로 버린다(`unsupported` 로 되돌리지 않는다). **어떤 이벤트가 있는지는 웹
  (`analyticsNames.ts`)이 정하므로 웹 이벤트 추가에 앱 출시가 필요 없다**(이 규칙이 들어간 앱부터. 구앱은 옛 목록 4개만 받는다). `page_view` 는 `AnalyticsRouteObserver.reportWebPage`
  로 들어가 현재 화면과 같으면 무시하고, 웹이 보낸 `prev_page` 는 버린다(네이티브 값만 신뢰).
  이름은 웹 `shared/bridge/analyticsNames.ts` 가 정하고, Dart `analytics_events.dart` 와 **겹치는 이름은 값이 같아야**
  한다(웹은 더 가져도 된다). 테스트(`analyticsNames.test.ts`)가 Dart 파일을 읽어 그것과 규칙 통과를 본다.
- **웹의 분석 호출은 `shared/analytics/`(`events`·`pages`) 로 모은다.** 이벤트 payload 빌더와
  라우트 → `AnalyticsPage` 매핑표 `PAGE_ROUTES` 가 여기 있고, `_app/layout/PageViewTracker.tsx` 가
  pathname 이 바뀔 때만 `page_view` 를 보낸다(첫 로드·`document.hidden`·매핑 없는 경로는 안 보냄).
  **새 웹 라우트를 만들면 `PAGE_ROUTES` 에 항목을 넣는다** — `pages.test.ts` 가 Dart
  `webview_routes.dart` 의 모든 경로를 읽어 대조해, 빠지면 실패한다. 서버 컴포넌트(`PostCard`)가
  클릭 이벤트를 보내야 할 때는 핸들러 대신 직렬화 가능한 `trackOnClick` prop 을 `WebLink`
  (`shared/web-link`)에 넘긴다.
- **`env.hasBottomNav`** — 탭 웹뷰는 true, push 한 단독 화면은 false 로 앱이 알려 준다.
  웹의 `data-nav` 는 이 신호가 이기고, 구앱(필드 없음)은 경로·깊이 추정으로 떨어진다.
- **탭 웹뷰는 보일 때만 활성이다.** 탭 셸이 `Offstage` 로 살려 둔 웹뷰는 안 보여도 `document.visibilityState` 가 `visible` 이라 폴링이 계속 돈다(실측: 숨은 홈이 30초에 요청 7개). 셸이 탭을 옮길 때 `WebViewWarmup.setActive` 로 `window.__wardingSetTabActive` 를 부르고, 웹 `shared/bridge/tabActive.ts` 가 `document.hidden`·`visibilityState` 를 덮어 `visibilitychange` 를 쏜다. **새 폴링·타이머는 `document.hidden` 을 보고 멈춘다.** 구앱은 안 부르므로 기존 동작이다.
- **`ready` 를 받으면 앱이 `env` 를 다시 보낸다.** 페이지 로드 직후 보낸 `env` 는 웹이 아직
  하이드레이션 전이라(수신 함수 없음) 놓칠 수 있다 — `ready` 는 수신기가 설치된 뒤에 온다.
- **`calendarWeekStart` 저장 뒤 홈 위젯 갱신은 별도 메시지가 아니라 `setPref` 후처리다**
  (`web_prefs.dart`) — 저장과 위젯 갱신이 한 쌍이라 웹이 두 번 부르게 하면 한쪽을 빠뜨린다.

- **iOS 웹뷰는 상태바 뒤까지 깔린다**(`web_insets.dart` `webDrawsUnderStatusBar`, 2026-12-28). 상단 `SafeArea` 를 걷고 웹이 `--safe-top`(`env(safe-area-inset-top)`)으로 상단 여백을 준다 — 웹 다이얼로그 dim 이 상태바까지 덮이게 하려는 것이다. Android 는 웹뷰가 이 값을 주는지 확인하지 못해 `SafeArea` 를 유지한다. 웹에서 상단에 붙는 고정·스티키 요소는 `top` 에 `--safe-top` 을 더한다.
- **인증 토큰은 쿠키로 넘긴다.** 네이티브가 `WebViewCookieManager` 로 심고 Next
  서버가 `cookies()` 로 읽는다 — **첫 요청부터 토큰을 들고** API 를 불러 로그인
  상태까지 SSR 로 그려진다. URL 쿼리는 로그에 남고, 로드 후 JS 주입은 깜빡인다.
  `webview_flutter` 쿠키 API 에 `httpOnly` 가 없어 JS 로 읽히는 것이 한계다.
- **로그인 상태에서는 캐시하지 않는다**(`cache: 'no-store'`). `viewer` 가
  사용자마다 달라 공유 캐시에 담으면 남의 좋아요 상태가 보인다. `packages/api/src/client.ts` 의
  `request()` 가 **토큰이 있는 GET 을 기본 `no-store` 로 강제하고 `revalidate` 는 버린다**
  (둘은 충돌한다). 토큰 없는 GET·쓰기 메서드는 그대로다. 호출부의 `{ token, cache: 'no-store' }`
  는 중복이지만 해롭지 않아 남아 있다.
- **웹뷰 컨테이너는 하나다**(`core/ui/webview/`). 기능별로 복제하면 URL 만 다른
  파일이 수십 개가 된다. 어느 화면이 웹으로 갔는지는
  `app/navigation/webview_routes.dart` 가 단일 출처다.
- **탭 화면은 `app/bridge/webview_tab_screen.dart` 를 쓴다.** 하단 네비를
  네이티브가 그려 얹는다 — 웹뷰가 탭까지 그리면 두 겹이 되고, 탭 전환이 웹
  라우팅이라 다른 탭으로 못 간다. push 로 열리는 화면(상세·공지)은
  `WebViewScreen` 을 그대로 쓴다.
- **하단 네비는 탭 셸(`app/navigation/main_tab_shell.dart`)에 하나만 있다.** 탭 전환은 화면 교체가 아니라
  셸의 상태 변경이라 활성 pill 이 이어서 움직인다. 탭 전환은 `showTab`(`tab_navigation.dart`)이 단일 창구고,
  라우트가 안 바뀌므로 `page_view` 를 `AnalyticsRouteObserver.trackPage` 로 직접 찍는다. 본문은 현재 탭
  방문한 탭은 `Offstage` 로 살려 두고 다시 마운트하지 않는다(탭마다 `ValueKey`, 다시 받는 탭은 `tab_reload_policy.dart` 가 정한다 — 일정·경기·마이구독만이고 일정·경기는 30초 유예가 있다. 다시 받을 때는 문서를 교체하지 않고 웹이 `window.__wardingRefresh`(`router.refresh()`)로 제자리 갱신하게 하며, 웹이 그 함수를 안 가진 구버전이면 `reload()` 로 떨어진다. `IndexedStack` 은 쓰지 않는다). 구조·근거는 [wiki/architecture/tab-shell.md](../../wiki/architecture/tab-shell.md).
- **탭은 5개다 — 홈·경기·내 선수·커뮤니티·마이페이지.** `내 선수`(`AppNavTab.myPlayer`, 분석 값 `my_player`)는
  웹 `/my-player`(구독 선수의 선수 페이지, 탭 루트)다. **탭을 더하면 `analyticsPageOfTab` 의 값이 `analyticsValue`
  와 같아야 한다**(재탭 판별). 웹은 `NavClearProvider`·`RootLayout` 의 탭 루트 목록 **두 곳**에 경로를 넣는다.
  홈 '구독 N명 전체'(`/my-players`)는 탭이 아니라 구독 선수 목록 화면이라 별개다.
- **웹으로 간 화면의 네이티브 화면·ViewModel 은 지운다.** 롤백용으로 남기지
  않는다 — 웹 배포가 막히면 이전 이미지 태그로 되돌리지 네이티브로 되돌리지
  않고, `main.dart` 에서 닿지 않는 코드는 import 정적 분석으로 쉽게 찾아진다.
  지우기 전에 Dart 테스트의 입력값을 웹 테스트로 옮겨 같은 결과인지 확인한다
  (`*.parity.test.ts`). 단 웹에 대응 구현이 아직 없는 규칙은 남긴다.
  다른 살아 있는 코드가 쓰는 repository·도메인 모델·설정 저장소도 남긴다.
- **쿠키를 심기 전에는 로드하지 않는다.** 토큰 없이 로드되면 SSR 이 비로그인
  화면을 그려 버려 전환의 이점이 사라진다.
- **쿠키에는 만료를 확인한 토큰만 심는다.** `AuthService.jwt` 는 저장값을 그대로
  돌려줘서, 그대로 심으면 Next 서버가 만료 토큰으로 API 를 불러 401 을 받고 로그인돼
  있는데도 "로그인이 필요해요" 가 뜬다. 쿠키를 심는 곳은 전부
  `WebViewAuth.applyFresh`(→ `AuthService.freshJwt`: `exp` 가 만료·60초 이내면 재발급,
  일시 장애면 기존 토큰 유지, 리프레시 무효면 로그아웃)를 쓴다. `exp` 를 못 읽으면
  "알 수 없음" 으로 보고 기존 동작을 유지한다(`jwt_expiry.dart`). `WebViewAuth` 의
  `_lastApplied` 캐시는 쿠키가 외부에서 사라지면 못 고치므로 복구 경로는 `force` 로 심는다.
- **인증 복구 브리지 `refreshAuth`(Stage C).** 이미 열린 화면에서 중간에 만료되거나
  쿠키가 비어 오면 웹이 요청한다 — 네이티브가 갱신 + 쿠키 재적용 후 `'ok'`/`'signedOut'`.
  웹은 ① 로그인 필요 안내를 `<AuthRecover>`(`shared/auth`)로 감싸 서버 렌더를 다시 받고
  (한 화면 20초 안에 1회, 복구 중엔 안내 숨김), ② `requestNavigate('login')` 이
  `env.signedIn` 이면 먼저 복구해 로그인 화면으로 잘못 쫓겨나지 않게 한다.
  구앱(능력 없음)·브라우저·진짜 게스트는 기존 동작이다. **새 로그인 필요 화면을 만들면
  `AuthRecover` 로 감싼다.**

**빌드 타깃은 iOS·Android 뿐이다.** `windows/`·`linux/`·`macos/`·`web/` 은 `flutter
create` 가 만든 템플릿이었고 빌드에 쓰이지 않아 2026-11-17 에 지웠다. 다시 필요하면
`flutter create --platforms=<target> .` 로 되살린다.

**도메인 모델은 소유 기능의 `domain/` 에 둔다.** 최상위 `lib/domain/` 은 없다 — 한때 공유 모델을
올리는 자리로 논의했지만 지금 `lib/` 에는 `app`·`core`·`features` 뿐이고, 여러 기능이 쓰는
모델도 가장 본질적으로 쓰는 기능이 소유한다(`schedule_match` 는 `features/schedule/domain/`,
`Team` 은 `features/onboarding/domain/`). 다른 기능이 참조하는 것은 허용한다.

**의존 방향은 `app → features → core` 이고, `features → app` 의 두 창구는 예외로 허용한다.**
`core/` 는 `features/`·`app/` 을 import 하지 않는다(실측 0건 — 조립 지점인 `di_container.dart` 도
`app/` 에 있다). 기능의 `domain/` 은 다른 기능의 `presentation` 을 알지 않는다 — 모델이 화면을
알면 방향이 뒤집힌다(repository 인터페이스가 쓰는 `core/error/failure.dart` 는 예외다).

**허용하는 예외: `features/` 가 `app/` 의 아래 창구를 import 하는 것.** 실측 34개 파일이
`app/` 을 import 하고(2026-12-07), 그 안에서 26건이 `app/di_container.dart`(`di` 조회), 나머지는
`app/navigation`(`tab_navigation`·`match_detail_router`·`webview_open`·`webview_routes`·`home_entry`)·
`app/deeplink`·`app/bridge` 창구다. 이것을 위반으로 보지 않는 근거는 셋이다. ① `app/` 의 정의가
"기능 2개 이상을 아는 코드"라서, 기능이 그 창구를 부르는 것이 곧 `app/` 의 존재 이유다.
② 이미 `features/` 대부분이 이 모양이라 고치면 변경이 파일 수십 개로 번지는데 얻는 것은 방향의
미관뿐이다. ③ 반대 방향(`core` → `features`·`app`)이 0건이라, 순환·재사용 문제는 생기지 않는다.
**새 코드가 `app/` 을 import 할 때는 이 두 창구(`di` 조회와 `app/navigation` 계열)만 쓰고,
`app/` 안의 다른 구현을 끌어오지 않는다.**
후속 선택지: `di` 조회(locator)만 `core/` 로 내리고 등록(`app/di_container.dart`)은 `app/` 에 두면
`core` 가 구현체를 몰라도 되어 방향이 지켜진다(import 경로 약 26곳 일괄 치환, `test/` 포함 —
확신 없는 규모이므로 별도 PR 에서 실측 후 결정한다). 화면을 띄우거나 기능의 구현을 알아야 하는
코드는 아래 둘 중 하나로 푼다.

- **앱 셸이면 `app/` 에 둔다. 판별은 한 줄 — "기능 2개 이상의 화면이나 구현을 알아야 하나".**
  푸시·홈 위젯 딥링크(`app/deeplink/`), 경기 상세(웹 `/match/:id`)를 여는 유일한 창구와 탭 이동
  (`app/navigation/`)이 여기 있다. 라우터·탭 네비게이션을 앱 셸에 두는 것은 조사한 실제
  앱 4개가 예외 없이 따르는 관행이다(nowinandroid `app/navigation/`, compass_app
  `lib/routing/`, Immich `lib/routing/`, AppFlowy `lib/startup/tasks/`).
- **화면을 안 띄우면 `app/` 이 아니다.** 기능 repository 를 쓰더라도 화면을 만들지 않으면
  그 도메인의 기능으로 내린다 — `live_activity_logo_prefetcher`·
  `live_match_activity_controller` 가 `features/live_activity/data/` 로 갔다.
- **core 가 필요로 하는 화면·구현은 훅으로 받는다.** `AuthService.loginScreenBuilder`·
  `AuthService.onSignedOut`·`TeamLogoDirectory.defaultLoader`·
  `LiveActivityLogoPrefetcher.teamTargetsLoader`·`LiveMatchActivityController` 의 로더 4개는
  core 쪽에 비워 둔 자리고, `app/app_hooks.dart` 의 `configureAppHooks()` 가 `main.dart`·
  `test/flutter_test_config.dart` 에서 채운다(둘 다 `apps/mobile/` 아래다). 새 훅을
  만들면 거기에 연결하는 것을 잊지 않는다. **훅이 비어 있을 때의 동작을 정해 둔다** — 화면 전환은 건너뛰고, 카드 정리는
  "모른다" 로 보고 멈춘다(잘못 지우는 것이 늦게 지우는 것보다 비싸다).
- 한 기능 전용 위젯은 `core/ui/` 에 두지 않는다 — `cheer_ad_banner` 는 `cheer_ad`, 가이드
  화면은 `guide` 가 소유한다(`guide_popup`·`cheer_ad_popup` 은 웹 `HomePopups` 가 대체해 지웠다).

**`core/` 밖에 남는 예외는 생성물과 진입점이다.** 생성물은 생성 도구가 경로를 정하므로
옮겨도 도구가 원래 자리에 다시 만든다.

| 대상 | 경로를 못박는 설정 |
|---|---|
| `packages/i18n/lib/` | `packages/i18n/l10n.yaml` 의 `output-dir`(ARB 는 같은 패키지의 `build/`). 앱은 `package:warding_i18n/app_localizations.dart` 로 읽는다 |
| `apps/mobile/lib/firebase_options.dart` | `apps/mobile/firebase.json` 의 `flutter.platforms.dart` 키 |

`firebase.json` 은 FlutterFire CLI 가 관리하므로 손으로 고치지 않는다.
ARB 도 `app_localizations*.dart` 도 앱 안에 없다 — `packages/i18n/l10n.yaml` 이 `packages/i18n/build/app_{ko,en}.arb`(생성물, 손으로 고치지 않는다)를
읽고([packages/CLAUDE.md](../../packages/CLAUDE.md) 의 "문구는 `packages/i18n` 한 소스에서…"),
`packages/i18n/lib/app_localizations*.dart` 를 `flutter gen-l10n` 이 만든다. `BuildContext` 없이 문구를 읽는 `appStrings` 헬퍼는 `navigatorKey` 에 의존하므로 앱의 `core/util/app_strings.dart` 에 있다.

**`core/` 에 도메인 개념을 두지 않는다.** 소비처가 몇 곳이든 "경기·팀·선수·알림·인증"
같은 이름이 붙으면 그 도메인의 기능으로 간다. 2026-11-16 에 `core/domain/`(모델 9) 과
`core/infrastructure/`(21파일) 를 전부 해체했다 — 폴더 이름뿐 아니라 내용도 도메인이었다
(알림 피드 API·잠자기 설정·실시간 카드·선호 팀 저장).

| 원래 위치 | 간 곳 | 이유 |
|---|---|---|
| `infrastructure/auth` + `device` + `domain/user_profile` | `features/auth/` | 상호 참조라 한 묶음. 20기능이 쓰지만 도메인이다 |
| `infrastructure/notification` 4 + 모델 4 + 인터페이스 2 + `fcm_notification_types` | `features/notification/` | 알림 도메인 |
| `infrastructure/live_activity` 4 | `features/live_activity/` | 실시간 카드 도메인 |
| `infrastructure/preference` 7 + `ad` | 각 소유 기능 | cheer_ad·guide·notice·schedule·onboarding(스포일러 설정은 `app/bridge`) |
| `domain/schedule_match`·`team`·`calendar_week_start`·`team_notification_subscription` | 각 소유 기능 | — |

**`core/` 에 남는 것은 기술뿐이다.** `ui`(공용 위젯 20 + webview 2) · `util`(순수 함수·포맷터 14) ·
`config` · `error`(Failure·API 상태 예외) · `data`(예외→Failure 매퍼). 색 토큰은 `core/` 가 아니라 `packages/design-tokens`(`warding_tokens`)에 있다.

- **순수 함수·포맷터는 도메인 이름이어도 `core/util/` 이다.** `match_status(String)` 는
  문자열 판정이고 `shorts_url` 은 URL 변환이다 — 모델도 repository 도 없어서 성격이
  다르다. 단 1기능만 쓰면 내린다(`dragon_type`·`gold_format`·
  `standings_group_label`).
- **공용 위젯은 도메인 이름이어도 `core/ui/` 다.** `team_logo_directory` 는 팀 로고 URL 캐시이고
  (`team_logo`·`team_code_badge` 위젯은 웹 전환 뒤 쓰는 곳이 없어 지웠다), 그 위젯이 다시 필요하면
  도메인 이름이어도 `core/ui/` 에 둔다.
- **이름이 같은 기능이 있으면 그 기능 소유로 본다.** `rating` repository 는 4곳이 쓰지만
  `player_rating` 기능이 있어 `features/player_rating/data/` 에 둔다.
- **`home` 은 소비처로 세지 않는다.** 집계 화면이라 거의 모든 기능을 당겨서, 세면 대부분이
  공유 위치로 가 버린다.
- 여러 기능이 쓰는데 주 소유가 애매하면 **가장 본질적으로 쓰는 쪽**이다 —
  `filter_preference` 는 match_list·schedule·splash 가 쓰지만 필터를 정의하는 곳이
  `schedule` 이라 그쪽이다. 다른 기능이 그걸 참조하는 것은 허용한다.

**import 는 `package:warding/...` 절대경로로 쓴다.** 상대경로(`../../model/...`)는 파일을
옮길 때 대량으로 깨진다 — 이 전환에서 실측으로 540건이 났다. `export` 도 마찬가지다.
**예외는 하나: 디자인 토큰은 `package:warding_tokens/app_colors.dart` 다**(`packages/design-tokens`
경로 의존성, 위 "토큰 Dart" 참고).

## 파일 생성 규칙

**새 기능은 `features/` 에 만든다.**

| 종류 | 위치 | 예 |
|------|------|-----|
| 화면 | `features/{기능}/presentation/screens/` | `features/onboarding/presentation/screens/onboarding_screen.dart` |
| 화면 전용 위젯 | `features/{기능}/presentation/widgets/` | `features/guide/presentation/widgets/guide_callout.dart` |
| 단계별 화면 (멀티 스텝) | `features/{기능}/presentation/screens/step/` | `.../presentation/screens/step/team_step.dart` |
| ViewModel | `features/{기능}/presentation/viewmodels/` | `features/onboarding/presentation/viewmodels/onboarding_viewmodel.dart` |
| 모델·규칙·상수 | `features/{기능}/domain/` | `features/onboarding/domain/team.dart` |
| 리포지토리 | `features/{기능}/data/` | `features/onboarding/data/team_preference_repository.dart` |
| 여러 기능이 쓰는 모델·서비스 | 그 **도메인의 기능** | `features/auth/data/auth_service.dart` (20기능이 쓴다) |
| 앱 공용 위젯 | `core/ui/` | `core/ui/common_button.dart` |

- 파일명은 `snake_case`, 클래스명은 `PascalCase`.
- 한 화면에서만 쓰는 위젯은 그 기능의 `presentation/widgets/`에, 여러 기능에서 쓰면
  `apps/mobile/lib/core/ui/`에 둔다.
- **`data` 와 `domain` 의 구분**: `domain`은 그 기능의 개념(모델·규칙·상수), `data`는 그것을
  가져오는 수단(repository·API 예외)과 그 기능 전용 DTO다. `calendar_week_start.dart`처럼
  화면이 아닌 규칙 파일은 `screens`가 아니라 `domain`에 둔다.
- **공유되는 기술 코드는 `core/` 로 올린다.** 단 도메인 개념이면 소비처가 몇 곳이든 그
  도메인의 기능에 둔다(위 "소유자 판단 기준" 참고). 다른 기능이 참조하는 것은 허용한다.
- **import·export 는 `package:warding/...` 절대경로.** 상대경로는 파일을 옮길 때 깨진다. 토큰만 `package:warding_tokens/...`.
- **repository 는 `domain/repositories/` 에 인터페이스를 두고 `Either<Failure, T>` 를
  돌려준다.** `try/catch` 없이 실패 분기가 컴파일 단계에서 강제되고, 테스트에서
  `mocktail` Mock 을 쓸 수 있다. 예외를 던지던 때는 `catch` 를 빠뜨려도 아무도 몰랐다.
  판단 기준과 예외(로컬 저장소·도메인 예외를 쓰는 경우 등)는
  [Clean Architecture 전환 플레이북](../../wiki/playbooks/clean-architecture-migration.md) 참고.
- **새 모델은 DTO 를 분리한다. 기존 모델은 서버 응답이 바뀔 때 전환한다.**

  ```
  features/{기능}/data/models/{x}_dto.dart      서버 응답 형식 그대로 + fromJson
  features/{기능}/data/mappers/{x}_mapper.dart  DTO → Entity 변환
  features/{기능}/domain/{x}.dart               Entity (fromJson 없음)
  ```

  선례는 `shorts`·`my_review`·`onboarding` 3개다. 나머지 모델(약 50개)은 Entity 가
  `fromJson` 을 직접 갖는다 — **일괄 전환하지 않는다.** `fromJson` 호출이 repository
  구현에서만 일어나므로(실측 `data/` 31파일, `presentation` 2건은 로컬 임시저장,
  `core`·`app` 0건) 서버 형식이 화면으로 새지 않고, 인터페이스가 이미
  `Either<Failure, Entity>` 로 변경을 흡수한다. DTO 를 97개 만들어 얻는 것은 "Entity
  파일에서 `fromJson` 이 사라지는 것" 뿐이라 비용이 맞지 않는다.

  **서버 응답과 화면 모델의 형태가 다를 때는 처음부터 분리한다** — 필드명이 다르거나,
  응답 하나를 여러 Entity 로 쪼개거나, 널 처리가 복잡한 경우다. 1:1 매핑이면 매퍼가
  필드 복사만 하므로 분리 이득이 없다.
- **로컬 저장 직렬화는 서버 DTO 와 구분한다.** `Team.fromStorage`·`toJson` 은 앱이 정한
  형식이라 Entity 에 둬도 외부 변경에 노출되지 않는다. 서버 응답은
  `TeamDto.fromJson` + `TeamMapper` 를 거친다.
- 이름이 공용처럼 보여도 한 기능만 쓰면 그 기능 안에 둔다.

## 색상 / 디자인 토큰

모든 색은 `packages/design-tokens/lib/app_colors.dart`(생성물, `package:warding_tokens/app_colors.dart`)의 `AppColors` 클래스에 정의한다. 원본은 `packages/design-tokens/source/theme.json` 이다.

- 위젯에 색을 **하드코딩하지 않는다**. 항상 `AppColors.xxx`를 참조한다.
- 디자인 시안의 토큰 이름을 그대로 쓴다 (`narText`, `narDark800`, `narButton1Bg` 등).
- 단색: `static const Color narText = Color(0xFFFFFFFF);`
- 그라데이션: `static const LinearGradient narBg = LinearGradient(...);`
- 필요한 색이 없으면 위젯에 박지 말고 먼저 `AppColors`에 추가한 뒤 참조한다.

## UI 작성 규칙

- **비율 스케일**: 디자인 시안 기준 폭은 375. 화면 폭을 모바일 범위(320~430)로 clamp 한 뒤
  375로 나눈 `scale` 값을 크기·간격·폰트 등 수치에 곱한다.
  ```dart
  final width = MediaQuery.of(context).size.width;
  final scale = width.clamp(320.0, 430.0) / 375;
  ```
  재사용 컴포넌트는 `scale` 파라미터를 받아 내부 수치에 곱한다.
- **폰트**: 기본 `Pretendard`, 일부 `Open Sans`. 폰트·이미지·아이콘은 앱이 아니라 `packages/assets`(`warding_assets` 경로 의존성)가 번들하므로 `fontFamily` 는 `WardingFonts.pretendard`·`WardingFonts.openSans`(`packages/warding_assets/…` 이름)로 쓴다. 문자열 `'Pretendard'` 는 이 앱에서 폰트를 못 찾는다.
- **에셋 경로는 `package:warding_assets/warding_assets.dart` 의 상수(`WardingIcons`·`WardingImages`)로 쓴다.** `assets/…` 문자열을 코드에 쓰지 않는다. 상수가 `packages/warding_assets/source/…` 전체 키라 `SvgPicture.asset`·`Image.asset` 에 `package:` 인자를 따로 주지 않는다. `apps/mobile/assets/` 는 없다. 새 파일은 `packages/assets/source/` 에 넣고 상수를 더한다(`packages/assets/pubspec.yaml` 의 `assets:` 에 없는 디렉터리면 추가).
- `line-height`가 폰트 크기보다 많이 작으면 `height` 대신 부모의 `alignment`로 정렬한다.
