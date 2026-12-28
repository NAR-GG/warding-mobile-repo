# Warding 모바일 앱 - 개발 가이드

LCK 등 e스포츠 팬을 위한 Flutter 앱이다.

이 레포에 흩어진 문서 시스템 전체 지도는 [INDEX.md](./INDEX.md)를 참고한다.
새 기능을 시작할 때 의도·설계를 먼저 남기려면 [intent/](./intent/) 워크플로우를 쓴다.
단, warding-docs에 spec이 있는 기능은 intent를 만들지 않는다(기획 의도·제품 결정·미결이 거기 있다).
intent는 warding-docs에 없는 개발 쪽 작업(버그·리팩터링·CI 등)에 쓴다
(진입 기준은 `intent/loop-engineering-workflow/spec.md`의 "저장 구조" 표 참고. 모든 작업에
강제되지는 않는다).

## 한국어 문서 작성 지침

이 저장소를 여는 Claude Code 세션에는 `.claude/settings.json`의 `outputStyle`로
[fluent-korean](https://github.com/snflkd/fluent-korean)이 강제 적용된다. GitHub Actions가
Anthropic API를 직접 호출해 문서를 생성하는 `intent-autodraft.yml`, `spec-autodraft.yml`,
`ci-flutter-test.yml`, `e2e-release-check.yml`은 이 설정이 닿지 않으므로, 각 프롬프트에
지침 요약을 별도로 심어 뒀다. 프롬프트를 수정할 때 fluent-korean 원문과 어긋나지 않게 한다.

## 하위 CLAUDE.md

영역별 규칙은 그 폴더의 `CLAUDE.md` 에 있고, 해당 폴더의 파일을 읽을 때 함께 불러온다. 레포 전체에 걸치는 것(모노레포 배치·릴리즈·wiki·PR 규칙)만 이 문서에 둔다.

| 폴더 | 담긴 규칙 |
|---|---|
| [apps/mobile/CLAUDE.md](./apps/mobile/CLAUDE.md) | MVVM, `features`·`app`·`core` 폴더 구조와 의존 방향, 파일 생성 규칙, 색상·UI 스케일, flavor, 웹↔네이티브 브리지(네이티브 쪽) |
| [apps/web/CLAUDE.md](./apps/web/CLAUDE.md) | FSD 구조, `web:dev`·`web:prod` 실측, Playwright e2e |
| [packages/CLAUDE.md](./packages/CLAUDE.md) | 디자인 토큰 2단계 생성, `packages/ui`·`packages/api` 규칙과 함정 |

## 레포 구조

**레포 루트는 `apps/` + `packages/` 표준 모노레포다.** 2026-11-17 에 Flutter 를 루트에서
`apps/mobile/` 로 내렸다 — 그 전에는 Flutter 가 루트를 차지하고 Node 쪽만 하위 폴더에
있는 비대칭 구조여서, 앱이 둘인데 한쪽만 특별 대우를 받았다.

```
warding-mobile-repo/
├── apps/
│   ├── mobile/                      Flutter 앱 (lib · ios · android · test · assets)
│   └── web/                         웹뷰용 Next.js 앱
├── packages/
│   ├── design-tokens/               토큰 단일 출처 (값)
│   │   ├── source/{common,theme}.json   사람이 고치는 곳
│   │   ├── build/                   생성물 (tokens.css · colors.json)
│   │   ├── lib/                     생성물 app_colors.dart · app_dimens.dart · app_motion.dart (Dart 패키지 warding_tokens — 앱이 경로 의존성으로 읽는다)
│   │   ├── pubspec.yaml             Dart 패키지 선언 (package.json 과 한 폴더에 공존)
│   │   └── build.mjs                Dart·CSS·JSON 생성기
│   ├── i18n/                        문구 단일 출처 (한국어·영어)
│   │   ├── source/messages.json     사람이 고치는 곳
│   │   ├── build/                   생성물 (app_{ko,en}.arb · web.{ko,en}.json)
│   │   ├── build.mjs · lib.mjs      ARB·웹 메시지 생성기
│   │   ├── sync.mjs                 웹 JSON → apps/web/.../messages 복사 (ARB 는 packages/i18n/l10n.yaml 이 build/ 를 직접 읽어 lib/ 에 Dart 를 만든다)
│   │   └── tool/                    키 이름 이전 코드모드
│   ├── assets/                      앱 에셋 전체(폰트·이미지·아이콘) 단일 출처 (Dart 패키지 warding_assets — 앱이 경로 의존성으로 읽는다)
│   │   ├── source/                  사람이 고치는 곳 (fonts · icons · images). 앱은 여기서 바로 읽는다
│   │   ├── lib/warding_assets.dart  경로·폰트 상수 (WardingIcons · WardingImages · WardingFonts)
│   │   ├── pubspec.yaml             flutter: assets·fonts 선언 (package.json 과 공존)
│   │   ├── manifest.json            앱·웹 공유 19개의 id · 웹 경로 대응
│   │   └── sync.mjs                 공유 에셋 → apps/web/public 복사 (--check 로 검사)
│   ├── ui/                          웹 공용 React 컴포넌트
│   │   └── src/                     빌드 없이 소스를 내보낸다 (Next 가 컴파일)
│   └── api/                         웹용 API 클라이언트
│       └── src/                     Result<T> 반환, 매퍼 + 회귀 테스트
├── tools/                           운영 스크립트 (api 스펙 동기화 등)
│   └── discord-bridge/              npm 으로 독립 운영 (워크스페이스 밖)
├── wiki/ · intent/ · distribution/  문서
├── turbo.json                       태스크 러너
└── pnpm-workspace.yaml              apps/* · packages/*
```

**Flutter 명령은 `apps/mobile/` 에서 돌린다.** `fvm flutter test` 를 루트에서 돌리면
pubspec 을 못 찾는다. 워크플로우도 그 스텝들에 `working-directory: apps/mobile` 이 붙어
있다(16곳).

`packages/design-tokens/lib/app_colors.dart`·`app_dimens.dart`·`app_motion.dart` 는 **생성물이다.** 색을 바꾸려면
`packages/design-tokens/source/theme.json` 을 고치고 `pnpm tokens:build` 를 돌린 뒤 생성물까지
커밋한다 — CI(`ci-tokens.yml`)가 재생성해서 diff 가 비었는지 본다.

**명령은 루트 `pnpm` 으로 모은다.** Flutter 는 `pubspec.yaml` 에 스크립트
섹션이 없어서(`package.json` 의 `scripts` 같은 것이 없다) 셸 스크립트를 쓰는데,
웹은 `pnpm` 이고 앱만 다른 곳이면 명령을 두 군데서 찾게 된다.

```bash
pnpm web:dev      # 웹 (로컬 Next 서버, 3100) — 고치면 즉시 반영
pnpm web:prod     # 웹 (프로덕션 빌드, 3100) — 실제 속도 확인용
pnpm app:local    # 앱 — 웹뷰가 로컬 서버를 본다
pnpm app:prod     # 앱 — 배포된 웹 (기본값)
```

## 릴리즈 / 배포

**웹과 앱은 배포 경로가 다르다.** 웹은 main 머지가 곧 배포이고, 앱은 스토어 심사 때문에
태그를 밀고 사람이 제출 버튼을 누른다. 2026-11-30 에 Shorebird(코드 푸시)를 전부 걷어냈다 —
패치 과금이 설치 수 기준(Free 5,000/월)인데 MAU 가 9,000 이라 이미 쓰지 못하고 있었고,
Dart 코드 핫픽스가 하던 자리를 웹뷰 전환(웹 배포는 심사 없이 즉시)이 메우기 때문이다.
**앱의 Dart 수정은 스토어 심사를 거친다.** 심사 없이 고치려면 그 화면을 웹으로 옮긴다.

### 웹 배포 (main 머지 → EC2 블루/그린 자동)

**`main` 에 머지되면 `deploy-web.yml` 이 `Dockerfile.web` 으로 이미지를 빌드해 ECR 에 올리고, SSM 으로 EC2 에서
`deploy/deploy-web.sh` 를 돌려 프로덕션에 배포한다.** 블루/그린 두 컨테이너를 옆 포트에 번갈아 띄우고
`/api/health` 가 통과해야만 nginx upstream 을 바꾸므로 배포 중 끊기지 않고, 실패하면 구 컨테이너가 그대로 서빙한다.
AWS·EC2 초기 설정, GitHub Secrets·Variables, 롤백 절차는 [deploy/README.md](./deploy/README.md) 에 있다.
한계: 서버가 한 대라 **인스턴스 장애에는 무방비**다(가용성이 필요하면 ALB + 2대 또는 ECS Fargate).

`tools/discord-bridge`(Discord 심사 제출 승인)는 이 경로가 아니라 **계속 Vercel 에서 돈다.**

웹은 머지 즉시 사용자에게 가므로 **배포 사고는 PR 단계에서 막아야 한다.**

| 워크플로우 | 보는 것 | 트리거(`pull_request` → `main`) |
|---|---|---|
| `ci-web-build.yml` | `lint:fsd` · `typecheck` · `test`(매퍼 회귀) · `pnpm build`(토큰 → `next build`) | `apps/web/**` · `packages/**` · `turbo.json` · `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml` · `apps/mobile/lib/core/config/api_config.dart` · `wiki/references/openapi_spec.json` |
| `ci-web-e2e.yml` | Playwright(Chromium·WebKit, 프로젝트별 2샤드)로 웹뷰 화면 전체 + 가짜 브리지. **draft PR 에서는 건너뛴다** — draft 로 올려 푸시하고 `ready for review` 로 바꿀 때부터 돈다 | 위에서 `api_config.dart`·`openapi_spec.json` 을 뺀 것 |
| `ci-tokens.yml` | 토큰 생성물이 커밋된 것과 같은지 + turbo 캐시 회귀 | `packages/design-tokens/**` · 생성물 · turbo/워크스페이스 설정 |

- **배포 이미지는 토큰을 생성하지 않는다.** `Dockerfile.web` 의 빌드가 `next build` 하나라서 `packages/design-tokens/build/tokens.css` 를
  **커밋된 그대로** 쓴다. 토큰을 고치고 생성물을 커밋하지 않으면 CI 에서는 `pnpm build` 가 재생성해 통과하지만
  배포는 옛 CSS 로 나간다 — 이걸 `ci-tokens.yml` 이 막으므로 **토큰 PR 에서 그 체크를 무시하지 않는다.**
- 웹이 새 브리지 메시지를 쓰기 시작하면 구버전 앱은 그걸 모른다 — `kBridgeCapabilities` 와 `isSupported()` 폴백을
  빠뜨리지 않는다([apps/mobile/CLAUDE.md](./apps/mobile/CLAUDE.md) 의 "웹 ↔ 네이티브 브리지").
- **레포 설정(사람이 한다)**: 브랜치 보호에서 `ci-web-build`·`ci-web-e2e` 를 required check 로 걸지는 레포
  설정이라 코드로 못 바꾼다. 건다면 paths 필터로 아예 안 도는 PR(웹·packages 를 안 건드린 PR)은 체크가
  생성되지 않아 "Expected" 로 머지가 막힌다는 점을 감안한다. 걸지 않으면 PR 의 빨간불은 사람이 보고 판단해야 한다.
- 되돌리기는 `deploy-web` 을 `image_tag`(이전 커밋 SHA)로 수동 실행하거나 revert PR 이다.
- **PR 프리뷰는 `preview-web` 워크플로우를 수동 실행해 EC2 의 `preview.warding.kr` 에 올린다**(한 번에 한 PR, Vercel `warding-web` 은 2026-12-14 종료).
  앱에서는 알파 빌드의 "PR" 버튼으로만 열린다(아래 "알파 빌드"). 프리뷰 서버도 **운영 API·데이터**에 붙고, nginx 가 알파 빌드가 심는 비밀 쿠키가 있는 요청만 통과시킨다. 설정과 한계는 [deploy/README.md](./deploy/README.md).
- 한계: PR 의 `pnpm build` 는 turbo 로 토큰을 다시 만들고 전체 레포에서 돈다. 배포 이미지의 실제 환경(`Dockerfile.web` 이
  `turbo prune warding-web` 이 웹과 의존 패키지만 추려 복사, `next build` 단독, standalone 출력)과 정확히 같지는 않다. `Dockerfile.web.dockerignore`
  를 고쳤다면 `docker build -f Dockerfile.web .` 로 따로 확인한다(패턴을 슬래시 없이 쓰면 어느 깊이든 같은 이름을 지운다 —
  과거에 `wiki` 패턴이 `_pages/player/lib/wiki` 까지 지워 빌드가 깨진 적이 있다).

### 앱 배포 (태그 → 빌드 → 스토어 업로드)

**`release/<pubspec의 version>` 태그를 밀면 아래가 자동으로 돈다.**

```
git tag -a release/1.0.33+81 -m "release"
git push --follow-tags
```

```
[1] verify          태그 ↔ pubspec 버전 일치 · annotated 태그 확인 · analyze · test
                    (태그 커밋이 PR 머지 커밋이고 그 PR 의 Flutter CI 가 통과했으면 analyze·test 는 생략)
[2] e2e ∥ build-ios ∥ build-android     e2e 와 빌드가 동시에 돈다 (약 22분)
                    빌드는 `flutter build` 까지 하고, **업로드 직전에 e2e 결과를 본다**
                    e2e 가 실패하면 업로드하지 않고 멈춘다
[3] release-notes   커밋 로그로 패치노트 초안 생성 (Anthropic API)
[4] notify          #와딩-릴리즈-배포 채널에 결과 + 버튼
         ↓
    사람이 TestFlight에서 확인
         ↓
    Discord [✅ 심사 제출] → [네, 제출합니다]   ← 2단계 확인
         ↓
    App Store 심사 → 승인 즉시 자동 출시 / Play production 100% 출시
```

> Play 출시 비율은 `android_rollout` 기본값 100%다. 단계적으로 내보내려면 Actions 탭에서
> **"심사 제출 (수동)"** 에 비율을 지정해 실행한다(예: `0.1`). iOS 는 단계적 출시를 쓰지
> 않고, 심사 승인 즉시 전체 사용자에게 나간다(`automatic_release true`).

**심사 제출은 버튼을 누르기 전까지 나가지 않는다.** 태그만 밀면 TestFlight·내부테스트에서
멈추므로, 실수로 스토어에 공개될 일이 없다.

Discord를 못 쓰는 상황이면 Actions 탭의
**"심사 제출 (수동)"** 워크플로우를 직접 실행해도 된다.

> e2e 가 실패해 멈췄다면 **빌드 번호를 올려서 다시 밀어야 한다.** 스토어에는 아무것도 올라가지
> 않았지만, 옛 태그를 지우지 않는 규칙(아래)이 있어 같은 태그로 재시도하지 않는다.

**빌드 명령은 일반 Flutter 빌드다**(`apps/mobile/` 에서 `flutter pub get` 후 실행).

| 플랫폼 | 명령 | 산출물 |
|---|---|---|
| iOS | `flutter build ipa --release --export-options-plist=ios/ExportOptions-ci.plist`(수동 서명) | `apps/mobile/build/ios/ipa/*.ipa` → altool 로 TestFlight 업로드 |
| Android | `flutter build appbundle --release` | `apps/mobile/build/app/outputs/bundle/release/app-release.aab` → 서명 확인 후 Play 내부 테스트 업로드 |

- **빌드는 Flutter 3.44.6 으로 고정한다**(`release-deploy.yml` 의 `BUILD_FLUTTER_VERSION`). Shorebird 시절 빌드
  툴체인이 3.44.6 이었고 지금까지 나간 릴리즈가 전부 그 버전이라 툴체인을 바꾸지 않았다. 반면 PR CI·verify 잡은
  `.fvmrc` 와 같은 3.44.0 이다 — **테스트 3.44.0 / 빌드 3.44.6 으로 갈라져 있고, 통일은 별도 작업이다**
  (바꾸면 스토어 빌드가 처음 쓰는 툴체인이 되므로 TestFlight 확인을 한 번 더 거친다).
- Shorebird 가 빠지면서 **일반 빌드를 써도 된다.** 예전에는 일반 빌드를 쓰면 Shorebird 업데이터가 안 들어가
  코드 푸시를 영원히 못 받아서(1.0.3 iOS 사고) 금지였지만, 이제 그 이유가 없다.

**패치노트는 `distribution/`에서 관리한다.** 릴리즈 전에 고쳐 두거나, 알림에 온 AI 초안을
**[✏️ 패치노트 수정]** 버튼으로 그 자리에서 손봐 제출할 수 있다. 규칙과 양식은
[distribution/README.md](./distribution/README.md) 참고.

> 주의: Play는 **태그를 미는 시점**에, iOS는 **심사 제출 시점**에 패치노트를 읽는다.
> 그래서 Discord에서 고친 내용은 iOS에만 반영되고, Play는 Console에서 고쳐야 한다.

설계 배경은 [intent/release-build-automation/](./intent/release-build-automation/)과
[intent/discord-release-approval/](./intent/discord-release-approval/)에 있다.

### 알파 빌드 (팀원 전용, PR 프리뷰 메뉴)

Actions 의 **"알파 빌드 (PR 프리뷰 메뉴)"**(`alpha-build.yml`)를 수동 실행하면 `--dart-define=PREVIEW_MENU=true` 로
iOS 를 빌드해 TestFlight 에 올린다. 그 앱은 화면 왼쪽 아래 "PR" 버튼 → 열린 PR 목록 → 고른 PR 의 프리뷰(`preview-web` 으로 올려 둔 것)로
웹뷰 주소를 바꾼다(`apps/mobile/lib/app/preview/`). 바꾸면 앱이 꺼지고 다시 켜면 적용된다. 프리뷰 중에는 버튼이 빨갛다.

- **스토어 빌드에는 버튼이 없다.** `PREVIEW_MENU` 기본값이 false 라 릴리즈 워크플로우는 손대지 않았다.
- **알파 빌드는 심사에 내지 않는다.** 버전이 `99.0.<실행 번호>` 라 Discord [심사 제출]이 고르지 않는다. TestFlight
  **내부** 테스터(App Store Connect 팀원)에게만 연다.
- 번들 ID 가 같아 설치하면 스토어 앱을 덮어쓴다. 되돌리려면 지우고 App Store 에서 다시 받는다.
- 프리뷰로 확인할 수 있는 건 **웹 변경**뿐이다. Dart(브리지 등)를 고친 PR 은 그 브랜치로 알파 빌드를 다시 뽑는다(`ref` 입력).
- Android 알파는 아직 없다(Play 앱 서명 키와 달라 덮어 설치가 안 되고, 업로드 키 SHA-1 이 Google 로그인에 미등록).

### 수동 배포 (비상 경로)

자동화가 막혔을 때 쓴다. 워크플로우가 이미 같은 순서로 돌도록 짜여 있으니 위 표의 명령을 그대로 쓴다.

**빌드 전에 `e2e-release-check.yml` 을 수동으로 돌려 통과를 확인한다**
(`gh workflow run e2e-release-check.yml` 또는 Actions 탭에서 직접 실행). PR마다 도는
`ci-flutter-test.yml`은 유닛/위젯 테스트(`flutter test`)만 돌리고, `apps/mobile/integration_test/`의
e2e는 iOS 시뮬레이터가 필요해 macOS 러너로 별도 워크플로우에 분리해 뒀다. 매 PR이 아니라
릴리즈 직전에만 도는 이유는 macOS 러너가 느리고 비싸기 때문이다.

e2e가 실패하면(릴리즈 직전 1회성 실행이라 "연속 실패" 개념 없이 곧바로) `ci-flutter-test.yml`과
같은 방식으로 실패 로그를 Anthropic API로 분석해 plan/spec/intent 중 적절한 등급의 문서
초안과 PR을 자동 생성한다. 코드 자동 수정은 하지 않고 다음 스텝 문서까지만 준비해 둔다.

```bash
# Flutter 는 pubspec 이 있는 곳에서 돌려야 한다
cd apps/mobile

git tag -a release/1.0.13+20 -m "release"   # 빌드 직전에 (아래 태그 규칙)
flutter build ipa --release --export-options-plist=ios/ExportOptions-ci.plist   # → build/ios/ipa/*.ipa 를 Transporter 로 업로드
flutter build appbundle --release                                              # → build/app/outputs/bundle/release/*.aab 를 Play Console 에 업로드
git push --follow-tags
```

### 릴리즈 태그 규칙

**빌드 직전에 annotated 태그를 찍는다.** 스토어는 업로드 시각만 저장하고 어느 커밋이었는지는
남기지 않는다. 태그가 없으면 "이 릴리즈가 어느 코드였나"를 업로드 시각으로 역추적해야 하는데,
커밋 시각 ≠ 빌드 시각이고 uncommitted 상태로 빌드했으면 아예 못 찾는다.

- 태그명은 `release/<pubspec의 version 그대로>`다. 예: `release/1.0.13+20`.
  조회는 언제나 "스토어가 말하는 버전 → 커밋" 방향이라 이름에 버전이 들어가야 한다.
- **`-a` 필수.** lightweight 태그는 자기 날짜가 없어 커밋 날짜로 대체되는데, 알고 싶은 건
  빌드 시각이다. annotated 는 태그를 찍은 시각을 따로 저장해 스토어 업로드 시각과 대조할 수 있다.
- 빌드 번호를 올려 다시 뽑으면 태그도 새로 찍는다. 옛 태그는 지우지 않는다. 어느 빌드가
  실제로 스토어에 나갔는지 구분하기 위해서다 (예: `+19` 는 폐기, `+20` 이 제출분).
- 날짜순으로 보려면:
  `git tag --sort=-creatordate --format='%(creatordate:short)  %(refname:short)  %(contents:subject)'`
- 과거의 `patch/<릴리즈 버전>/<번호>` 태그는 Shorebird 패치용이었다. 더 만들지 않고, 이미 있는 것도 지우지 않는다.

## 지식 번들 (wiki)

`wiki/`는 이 프로젝트의 지식을 OKF(Open Knowledge Format) 형식으로 정리한 번들이다.
마크다운 + YAML 프론트매터 개념 문서들의 그래프로, 아키텍처·디자인 규칙·기능 현황을 담는다.
`intent/`가 "결정 당시의 왜"를 남긴다면, `wiki/`는 "지금 코드가 실제로 어떻게 동작하는지"의
최신 스냅샷이다.

**동기화 규칙: 작업 중 다음이 바뀌면 번들도 함께 갱신한다.**

- **기능을 완료/변경**하면 → `wiki/features/{기능}.md`의 상태·내용을 갱신한다.
- **기능을 추가·삭제·변경**하면 같은 문서의 `# 사용자 안내` 섹션도 함께 고친다. 앱 사용자가 쓰는 말로 무엇을 할 수 있는지·어디서(메뉴 경로)·어떻게·조건(로그인 필요 등)을 적고, 화면·버튼 이름은 `messages.json` 의 실제 문구를 따른다. 삭제한 기능은 그 섹션에서 지우거나 "없어졌다"고 적는다. 문의하기 봇이 이 섹션만 읽고 답하므로 고치지 않으면 봇이 낡은 안내를 한다. 봇 서버(`warding-ai-repo`)는 `main` 의 `wiki/features`·`overview.md` 를 GitHub 에서 직접 읽어 30분마다 다시 색인하므로 복사·배포 절차는 없고, `main` 머지 후 30분 안에 반영된다.
  이 규칙은 `.claude/hooks/require-feature-docs.mjs` 가 Claude Code 세션에서 `git commit` 시점에 강제한다. `apps/web/src/_pages`·`widgets`·`app`, `apps/mobile/lib/features` 의 동작 코드(테스트·CSS·md 제외)가 커밋에 있는데 `wiki/features` 문서가 함께 없으면 막고 관련 문서 후보를 알려 준다. 사용자에게 보이는 동작이 바뀌지 않는 변경은 커밋 메시지에 `[docs-skip: 이유]` 를 넣어 넘어간다. 문서 내용이 맞는지까지는 검사하지 못하고, Claude 를 쓰지 않는 커밋에는 적용되지 않는다.
- **아키텍처·파일 규칙·디자인 토큰**이 바뀌면 → `wiki/architecture/` 또는 `wiki/design/`의 해당 개념을 갱신한다.
- **새 기능 영역**이 생기면 → `wiki/features/`에 개념 문서를 추가하고 `features/index.md`와 루트 `index.md`에 링크를 건다.
- 의미 있는 변경 후에는 `wiki/log.md` 맨 위에 `YYYY-MM-DD` 항목을 추가한다.
- 개념 문서는 프론트매터에 `type`(필수)을 두고, 다른 개념은 `[제목](/path/to/concept.md)` 형식의 번들-상대 링크로 연결한다.

진행 상황·이슈 번호의 단일 출처는 `wiki/references/github-project.md`와 이 `CLAUDE.md`다.

이 동기화는 자동 스크립트가 아니라 **작업 중 매번 스스로 판단해 적용하는 규칙**이다. 커밋이나
저장 시점에 강제로 검증되지 않으므로, 위 조건에 해당하는 변경을 할 때마다 놓치지 않는다.

## 기획·디자인 확정본: warding-docs

화면 기획(`spec.md`)과 디자인 목업(`mockup.html`)의 확정본은 별도 레포
[NAR-GG/warding-docs](https://github.com/NAR-GG/warding-docs)에 둔다. 그 레포의 `main`에
머지된 것만 확정본이고, PR 브랜치에 있는 것은 초안이다.

- 화면 기능을 구현하기 전에 `features/<slug>/spec.md`가 있는지 먼저 찾는다. 로컬 클론은
  뒤처져 있을 수 있으니 `main`을 직접 읽는다.
  ```bash
  gh api repos/NAR-GG/warding-docs/contents/features --jq '.[].name'
  curl -s https://raw.githubusercontent.com/NAR-GG/warding-docs/main/features/<slug>/spec.md
  ```
- spec의 **결정**은 그대로 따른다. **미결**에 걸린 부분은 추측해서 구현하지 않고 사용자에게 묻는다.
  spec 맨 위 상태가 "확정"이 아니면 초안이라는 것을 먼저 알린다.
- 목업의 `var(--narDark800)`는 `AppColors.narDark800`과 같은 토큰이다. 목업의 `assets/tokens.css`가
  `app_colors.dart`에서 자동 생성되기 때문이다. 목업의 px 값은 375 기준이라 `* scale`을 곱해 옮긴다.
- 목업 html은 수백 KB라 통째로 읽지 않는다. `spec.md`를 먼저 읽고, 필요한 화면의 구조와 CSS만 골라 본다.
- 구현하다가 spec과 다르게 가야 하면 코드보다 먼저 warding-docs에 spec 수정 PR을 올린다.
- 이 레포의 Intent → Spec → Plan에서 warding-docs는 **Spec 단계**에 붙는다.
  - Intent: 기획 의도 (Problem, Proposed outcome, Affected users and systems, Constraints, Open questions)
  - Spec: 구현용 spec (Summary, Requirements, Design / Approach, Decisions, Out of scope, Open questions).
    여기서 warding-docs의 `mockup.html`과 백엔드 전달 `spec.md`를 링크로 연결한다.
  - Plan: 실제 구현 계획 (Context, Changes, Verification)

## 요건 변경 시 intent/spec 동기화

Discord `/intent`를 거치지 않고 대화(채팅)로 바로 기능 변경을 요청받았을 때도 적용되는 규칙이다.

- 코드를 고치기 전에 `intent/<slug>/intent.md` 또는 `spec.md`가 그 기능 영역에 이미 있는지
  먼저 찾는다 (`intent/` 폴더를 기능 키워드로 검색).
- 있는데 이번 요청이 그 문서의 Requirements/Proposed outcome과 어긋나거나 이를 바꾸는
  변경이면, **코드를 고치기 전에** 해당 문서의 갱신 diff를 먼저 제시하고 사용자 확인을 받은
  뒤 코드를 고친다. 오탈자·자명한 원라이너 수준의 변경은 예외.
- 대응하는 intent/spec 문서가 아예 없는 기능이면 새로 만들 필요는 없다. 이 규칙은 기존
  문서와 코드가 어긋나는 것을 막기 위한 것이지, 모든 변경에 문서를 강제하는 게 아니다.
- 문서 갱신은 셀프 머지 가능한 일반 PR로도, 같은 기능 PR에 포함해도 된다. 이 규칙은
  "갱신을 빠뜨리지 않는 것"이 핵심이지 별도 PR을 강제하지 않는다.

## PR 작성 규칙

PR을 만들거나 본문을 고칠 때는 **항상 먼저 `.github/pull_request_template.md`를 읽고** 그 형식
(요약·관련 문서·테스트 방법·스크린샷·체크리스트)대로 본문을 쓴다. `gh pr create --body`로 본문을
직접 지어내지 않는다.

- **PR 은 draft 로 만든다**(`gh pr create --draft`). 웹 e2e 가 draft 에서는 돌지 않고 `gh pr ready` 로 전환할 때부터 돈다. `.claude/hooks/require-draft-pr.mjs` 가 Claude Code 세션에서 `--draft` 없는 `gh pr create` 를 막는다.
- 체크박스는 실제로 한 것만 체크한다. 못 한 항목(예: 시뮬레이터 확인)은 체크하지 않고 사유를 적는다.
- 해당 없는 섹션도 지우지 말고 "없음"으로 남긴다.
- intent/spec을 올리는 PR은 `.github/PULL_REQUEST_TEMPLATE/intent.md`, `spec.md`를 쓴다.

## 진행 상황

### 완료
- 카카오 로그인 (네이티브 앱 키, 패키지명 `com.warding.app`, 릴리즈 키스토어 서명 설정)
- 화면 폴더 구조 정리 (`screens/login·home·onboarding`)
- 온보딩 4단계 (선호 리그·팀·선수·알림 권한): MVVM 구조로 구현
- 온보딩 리그·선수 선택 그리드, 완료 API(`POST /api/auth/onboarding`)에 리그·팀·선수 연동
- 쇼츠 앱 내 재생: 홈 카드 탭 → 전체화면 세로 피드(`screens/shorts/`, 유튜브 IFrame 임베드·항상 무음). 네이티브 WebView라 스토어 릴리스 필요, Android·실기기 미확인
- 홈 화면: 웹 `apps/web/src/_pages/home` 이 대체했다. 네이티브 홈·`home_mocks.dart`·`HOME_MOCKS` dart-define 은 지웠다([wiki/features/home.md](./wiki/features/home.md))

- 선수 페이지: 네이티브 화면은 지워졌고 웹 `_pages/player` 가 대체한다([wiki/features/player-page.md](./wiki/features/player-page.md)). 홈 솔랭 카드·끝난 경기 칩·월즈 솔랭 타일에서 진입한다

### 다음 작업
- 솔랭·평점·뉴스 백엔드 연동(홈 소스 구현체 교체)
- 경기 페이지

### 남은 TODO
- `Pretendard` / `Open Sans` 폰트가 pubspec에 미등록되어 있어, 현재 fallback 폰트로 렌더링된다
- 비회원(JWT 없음)은 온보딩 완료 API를 호출하지 않는다. 선호 팀만 로컬에 캐싱하고, 리그·선수 로컬 저장은 아직 구현하지 않았다
- 알림 권한 '허용' 시 실제 권한 요청은 연결되어 있다. iOS 배포 시 `permission_handler` Podfile 매크로 설정이 필요하다
