# packages 개발 가이드

레포 전체 규칙은 [루트 CLAUDE.md](../CLAUDE.md)에 있다. 이 문서는 `packages/*`(`design-tokens`·`ui`·`api`)를 고칠 때 적용하는 규칙이다.

## 토큰·UI·API

**토큰 Dart 는 `packages/design-tokens/` 안에 있고 앱이 경로 의존성으로 읽는다.**
`apps/mobile/pubspec.yaml` 의 `warding_tokens: path: ../../packages/design-tokens` 이고,
앱 코드는 `package:warding_tokens/app_colors.dart` 로 `AppColors` 를 가져온다. 예전에는 생성기가
`apps/mobile/lib/core/theme/` 로 복사본을 따로 뒀다 — turbo 의 `outputs` 가 패키지 밖을
캐시하지 못해서, 패키지 밖에 쓰면 캐시 적중 때 파일이 복원되지 않는데 `FULL TURBO` 로 성공이
보고되기 때문이다(실측으로 재현했다). 지금은 Dart 가 패키지 안(`lib/`)에만 쓰이고 turbo
`outputs` 에 `lib/**` 가 있어 복사 단계(`sync:dart`)가 필요 없다. 이 성질은
`.github/workflows/turbo-cache-test.sh` 가 PR마다 회귀 검증한다(캐시 적중 후 `lib/app_colors.dart`
복원 여부).

**태스크 러너는 turbo 다.** `pnpm build` 가 토큰 → 웹 순서를 보장한다 —
`apps/web` 이 `warding-design-tokens` 를 `workspace:*` 로 의존 선언해서 그래프가 잡힌다.
Flutter 는 turbo 그래프 밖이다(Dart 를 모른다). `pnpm typecheck` 도 같은 그래프를 탄다.
`packages/` 에 JS 패키지가 더 쌓이고 서로 import 하기 시작하면 Nx 를 재검토할 지점이지만,
지금은 turbo 로 충분하다.

**`packages/ui` 는 빌드하지 않는다.** 소스(`.tsx`)를 그대로 내보내고 Next 가
`transpilePackages` 로 컴파일한다 — 패키지마다 번들러를 두면 토큰 → UI → 웹으로 단계가
늘고, 그 중간 산출물을 또 캐시 앵커로 관리해야 한다(토큰 쪽에서 겪은 문제다).

**`packages/` 는 `design-tokens`(값) · `i18n`(문구) · `assets`(이미지·아이콘) · `api-contract`(API 경로 빌더) · `ui`(React 컴포넌트) · `api`(웹 API 클라이언트) 여섯이다.**
웹뷰 전환이 **웹 중심**(목록·상세·폼까지 웹, Flutter 는 셸만)이라, 화면이 옮겨가는
만큼 `packages/ui` 가 점점 **진짜 단일 구현**이 된다. 지금은
`Badge`·`BoardBadge`·`Button`·`Card`·`Chip`·`CommonButton`·`ConfirmDialog`·`DetailHeader`·`SettingHeader`·`StarRating` 10개와, Dart 짝이 없는 도메인 무관 웹 공용 컴포넌트
`SegmentedControl`·`FilterChip`·`FilterBar`·`DropdownMenu`·`Sheet`·`Switch`·`FadeImg`·`SkeletonBox`·`SkeletonLine`·`PrefCardSkeleton`·`useSnackBar`·`useSnack`·`usePullToRefresh`·`PullToRefresh`·`RouterPullRefresh`·`RetryButton`·`CircularProgress`·`SelectDropdownField`·`ReportSheet`
(옛 `apps/web/src/shared/ui`)가 있다. 이들의 스타일(`.pl-sheet`·`.pref-switch`·`.skeleton`·`.nsf`·`.rs`·`.ptr`·`.snackbar`·`.wd-cpi`·`.fade-img`·`.post-retry`)은 `styles.css` 에 있다.
`PullToRefresh`·`RetryButton` 은 `next/navigation` 을 써서 `next` 를 peerDependency 로 둔다. 문구는 `UiLabelsProvider` 로 받는다.

**`packages/ui` 는 `core/ui/` 의 짝이다.** Dart 원본이 `core/ui/` 면 올리고,
`features/*/presentation/widgets/` 면 올리지 않는다 — 한 기능 전용 위젯을 공용
자리에 두지 않는 규칙이 웹에서도 그대로다. 커뮤니티 목록의 `PostListItem` 이
`_pages/community-list/ui/` 에 있는 이유가 이것이다(Dart 원본이 기능 폴더의 위젯이었다. 그 네이티브 화면은 웹으로 옮겨가며 지워졌다).

**쌍이 있는 컴포넌트의 수치는 `common.json` 의 `component.*` 토큰으로 공유한다.** `Badge`↔`nar_badge`(Dart 쪽은 네이티브 일정 화면 삭제 때 지워질 예정)·
`Button`↔`nar_button`·`CommonButton`↔`common_button`·`DetailHeader`↔`nar_detail_header`·`ConfirmDialog`↔`nar_alert_dialog`·
`.nartabs`·`.hm-ctabs`↔`nar_tab_bar`(`component.tabBar.*`)·`.nsf`↔`app_select_box`·`labeled_field`(`component.selectField.*`)의 높이·패딩·반경·폰트 크기·
아이콘 크기·간격을 한 곳에 두고, 웹은 CSS 변수(`calc(var(--component-badge-height) * var(--scale))`), Flutter 는
`AppDimens.componentBadgeHeight * scale`(`package:warding_tokens/app_dimens.dart`)로 읽는다. 값은 375 기준 원시값이고
`scale` 곱셈은 소비 지점 책임이다(토큰에 녹이지 않는다). `radius`·`space` 토큰과 같은 값은 그 토큰을 쓴다(예: 큰 버튼 반경 16 =
`radius.lg`, 좌우 패딩 20 = `space.lg`). 컴포넌트 코드는 생성하지 않는다 — 공유하는 것은 수치뿐이고, 새 수치를 한쪽만 고치지 않게
하는 것이 목적이다. 위젯의 다른 수치(색 외 하드코딩)는 아직 토큰이 아니다. `selectField` 는 웹이 Dart 의 세 컴포넌트(`LabeledField`·`AppSelectBox`·`NarSelectDropdownField`)를 `.nsf` 하나로 합친 것이라 Dart 의 라벨·박스 값만 한 묶음으로 두고, 드롭다운 목록(`.nsf__list`·`.nsf__item`)은 Dart `NarSelectDropdownField` 와 함께 지워질 예정이라 토큰으로 올리지 않았다.
`component.bottomNav.{height,bottomGap}`(72·26)은 네이티브 하단 네비(`app_bottom_nav`·`AppBottomNavDock` 자리)와 웹 `--nav-clear`(`globals.css`)가 쌍으로 쓴다 — 웹에는 네비 컴포넌트가 없고 네비가 차지하는 높이만 안다.

**토큰은 양쪽(또는 한쪽)이 실제로 읽을 때만 둔다.** 앱·웹 모두 참조가 0 인 토큰은 지운다(`space.xs`·`space.md`·`font.weight` 를 지웠다 —
`font.weight` 는 Dart 가 `FontWeight` 열거형이라 숫자 토큰을 소비할 수 없다). 값이 같은 리터럴은 토큰으로 쓴다: 반경은 `radius.*`
(웹 `calc(var(--radius-md) * var(--scale))`, Dart `AppDimens.radiusMd * scale`), 화면 배율은 `scale.*`(`--scale` 도 이 값에서 생성),
애니메이션 150·250ms 는 `motion.fast/base`(웹 `var(--motion-fast)`, Dart `AppMotion.fast`). 색은 같은 값의 토큰이 있으면 `var(--color-*)` 를 쓰되,
값이 같아도 의미가 다르면(마스크용 `#000`, 텍스트 그림자) 합치지 않는다. SVG `stroke="#..."` 속성은 `var()` 를 못 써서 리터럴로 남는다.


**`packages/ui`·`packages/api` 는 TS 전용이다. Flutter 는 이 둘을 못 읽는다. Flutter 가 경로 의존성으로 읽는 `packages/` 는 `design-tokens`·`api-contract`·`i18n`·`assets` 넷이다. 웹은 `warding-i18n` 을 TS 소스 export 로 쓴다.**

Dart ↔ TS 가 실제로 공유하는 것은 `design-tokens` 의 **값**과 `i18n` 의 **문구**뿐이고, 둘 다 코드가
아니라 JSON 한 벌에서 각 언어로 생성한 산출물이다. `design-tokens` 는 pnpm 패키지이면서
Dart 패키지(`warding_tokens`, `pubspec.yaml`)라 `apps/mobile` 이 경로 의존성으로 가져온다 —
생성물만 들어 있고 손으로 쓴 Dart 는 없다. 포맷터·컴포넌트·브리지 규약은
전부 **복제**이고 주석으로 짝을 묶는다. 조사한 공개 레포 중 Flutter+Next 가
한 레포에 공존하는 곳은 2건 찾았지만(`tutur3u/platform`·`MITOM06/platform`),
**둘 다 `packages/` 에 Dart 가 읽는 것이 0개였다.** 소규모 공개 pub 패키지 중에 토큰을 별도
경로 의존성 패키지로 두는 선례(`fifty_tokens`)는 있으나 Flutter+Next 모노레포의 선례는 못 찾았다.
그래서 이 레포도 값·문구만 생성물로 내린다.

**문구는 `packages/i18n` 한 소스에서 Flutter ARB 와 웹 메시지를 생성한다.** 번역 문구가 ARB(네이티브)와
next-intl JSON(웹) 두 벌로 갈라져 같은 문구를 두 곳에서 고치던 문제를 `design-tokens` 와 같은 방식으로 푼다 —
JSON 한 벌 → 양쪽 산출물. 코드가 아니라 문구만 공유하므로 위 "TS 전용" 원칙은 그대로다.

- **소스는 `packages/i18n/source/messages.json` 하나다.** 배열의 한 항목이 한 문구이고
  `scope`(`shared` 는 ARB·웹 양쪽, `native` 는 ARB 만, `web` 은 웹만) · `webPaths`(웹 중첩 경로 — 한 문구가
  여러 경로로 나갈 수 있다) · `arbKey`(`native` 는 필수) · `ko` · `en` ·
  `placeholders`(ARB `@키` 메타의 타입·형식) · `description` 을 둔다. **`shared` 는 이름을 한 번만 적는다 —
  ARB 키는 `webPaths[0]` 를 점마다 대문자로 이은 camelCase 로 정해진다**(`home.shortsAll` → `homeShortsAll`).
  `webPaths` 의 나머지는 같은 문구를 다른 화면 경로로 내보내는 별칭이다. 다른 항목과 이름이 겹칠 때만 `arbKey` 로
  덮어쓰고(지금 `matchLoadFailed` 하나), 규칙과 같은 `arbKey` 는 소스 검증이 막는다.
- **고치는 곳은 소스뿐이다.** `pnpm i18n:build` 가 `packages/i18n/build/`(캐시 앵커)에 ARB·웹 JSON 을 만들고
  웹은 복사 없이 `build/web.{ko,en}.json` 을 `warding-i18n/messages/{ko,en}` export 로 직접 읽는다. **앱 안에는 ARB 사본이 없다** —
  `packages/i18n/l10n.yaml`(`arb-dir: build`, `output-dir: lib`)이 같은 패키지 안에서 ARB 를 읽어 Dart 를 만든다. `i18n` 은
  pnpm 패키지이면서 Dart 패키지(`warding_i18n`, `pubspec.yaml`)라 앱이 경로 의존성으로 읽고 `package:warding_i18n/app_localizations.dart` 로 가져온다.
  문구를 바꿨으면 이어서 `cd packages/i18n && flutter gen-l10n`(앱과 같은 Flutter 버전, `.fvmrc` 는 `apps/mobile` 에만 있으니 그 SDK 로 돌린다)으로
  `lib/app_localizations*.dart` 를 갱신해 같이 커밋한다. Flutter 가 `build/` 아래에 캐시(`.last_build_id`·해시 폴더)를 만들지만 `.gitignore` 로 걸렀다.
  `ci-i18n.yml` 이 생성물 일치와 `gen-l10n` 결과를 각각 재생성해서 diff 가 비었는지 본다.
- **웹 i18n 런타임도 이 패키지가 TS 소스로 내보낸다**(`packages/ui` 처럼 빌드 없음, 웹은 `transpilePackages`). `warding-i18n`(`Lines`·`LOCALES`·`parseLocale`·`Tx`), `warding-i18n/request`(next-intl `getRequestConfig`, 쿠키 `warding_lang`), `warding-i18n/testing`(`createTestTx`), `warding-i18n/messages/{ko,en}`. `apps/web/next.config.mjs` 의 `createNextIntlPlugin` 은 패키지 파일을 상대 경로(`../../packages/i18n/src/request.ts`)로 가리킨다. 로케일·메시지 키 테스트는 `packages/i18n/src/*.test.ts` 에서 `pnpm --filter warding-i18n test` 로 돈다.
- **`shared` 이름 규칙을 어긴 항목은 코드모드로 맞춘다.** `pnpm --filter warding-i18n unify-keys`
  (`packages/i18n/tool/unify-arb-keys.mjs`)가 `arbKey` 를 가진 `shared` 항목의 `arbKey` 를 규칙 이름으로 바꾸고
  `apps/mobile` 의 `l.`·`appStrings?.`·`AppLocalizations.of(context)!.` 호출부를 같이 고친다. 몇 번을 돌려도 같은 결과다.
- **생성이 2단계인 이유는 토큰과 같다.** turbo 의 `outputs` 는 패키지 밖을 캐시하지 못하므로 생성(`build`, 캐시됨)만 하고(웹 복사 단계 `sync` 는 없앴다), 설정은 루트 `turbo.json` 이 아니라 `packages/i18n/turbo.json`(패키지 설정)에 둔다.
  이 분리를 `.github/workflows/turbo-cache-test-i18n.sh` 가 PR 마다 회귀 검증한다. 웹 배포 이미지는 생성하지 않고
  **커밋된 `build/web.*.json` 을 그대로 쓴다**(웹이 `warding-i18n` 에 `workspace:*` 로 의존하므로 `turbo prune` 이 포함한다).
- **`shared` 로 합치는 기준은 "ko·en 이 모두 같고 맥락도 같은 것"이다.** 이전에는 네이티브 276개 키 중 193개가 웹과 ko 값이 같았지만,
  그중 150개만 `shared` 로 합쳤다. `전체`·`닫기`·`다시 시도`·`확인`·`취소`·`삭제` 같은 일반 짧은 문구는 화면마다 뜻이 갈라질 수 있어
  각 쪽에 따로 둔다(한쪽을 고칠 때 다른 쪽이 따라 바뀌는 것이 오히려 사고다). 확실하지 않으면 합치지 않는다.
- **새 문구는 `messages.json` 에 항목을 더하고 `pnpm i18n:build` 를 돌린다.** 웹 전용이면 `scope: "web"` +
  `webPaths`, 네이티브 전용이면 `scope: "native"` + `arbKey` 다. 플레이스홀더 `{name}` 은 ARB 쪽에 `placeholders` 로
  타입을 선언해야 하고(생성기가 검증한다), 영어 값은 ko 가 쓰는 이름 중 일부만 써도 된다(조사용 `{particle}` 이 영어에는 없는 것처럼. 영어 ARB 메타에는 값에 쓰인 이름만 나간다).

**앱 에셋(폰트·이미지·아이콘) 전체는 `packages/assets` 가 갖고, 앱이 경로 의존성(`warding_assets`)으로 읽는다. 웹과 공유하는 19개만 `apps/web/public` 으로 복사한다.** 예전에는 `apps/mobile/assets` 와 `apps/web/public` 에
같은 바이트의 파일이 따로 들어 있었고(측정: 앱 95개·웹 95개 중 49개가 blob 해시까지 같다), 한쪽만 고치면 조용히 갈라졌다
(`closing.svg` 가 앱·웹에서 이미 달라져 있었다). 지금 `apps/mobile/assets/` 는 없다.

- **대상은 "바이트가 같고 양쪽 코드가 모두 참조하는 것"뿐이다(19개, 294KB).** 아이콘 4·로고 1·오브젝티브 11·응원 광고 3.
  웹만 참조하는 파일(웹이 쓰는 리그 로고 13개 등)은 매니페스트에 넣지 않는다 — 소비자가 한쪽인 에셋을 공유 자산으로 올리면
  쓰지도 않는 사본이 반대편에 계속 생긴다.
- **소스는 `packages/assets/source/`(`fonts`·`icons`·`images`)다.** 앱은 복사 없이 거기서 바로 읽는다: `packages/assets/pubspec.yaml`(`warding_assets`, `package.json` 과 공존)이 `flutter: assets:`·`fonts:` 를 선언하고 `apps/mobile/pubspec.yaml` 이 `warding_assets: path: ../../packages/assets` 로 받는다. 웹은 Next `public/` 만 서빙하므로 `pnpm assets:sync` 가 `manifest.json` 의 `web[]` 경로로 복사본을 만들고 커밋한다(`i18n` 의 `sync` 와 같은 구조).
- **Dart 경로·폰트는 `packages/assets/lib/warding_assets.dart` 의 상수로만 쓴다**(`WardingIcons`·`WardingImages`·`WardingFonts`). 값이 `packages/warding_assets/source/…` 전체 키라 `package:` 인자가 필요 없다. 패키지의 폰트는 `packages/warding_assets/<family>` 라는 이름으로 등록되므로 문자열 `'Pretendard'` 는 앱에서 폰트를 못 찾는다.
- **고치는 곳은 소스뿐이다.** 에셋을 바꾸면 `packages/assets/source/<id>` 를 고치고, 웹과 공유하는 것이면 `pnpm assets:sync` 후 웹 사본까지 커밋한다.
  `pnpm assets:check` 는 쓰지 않고 어긋남만 보고한다. `ci-assets.yml` 이 PR 마다 `assets:sync` 후 `git status` 가 비었는지 본다.
- **웹과 공유하는 것만 매니페스트에 둔다.** `id`(= 소스 상대 경로)·`web[]`: 예) `images/cheer-ad/banner.png` → 웹 `images/cheer-ad/banner.png`, `icons/heart-empty.svg` → 웹 `icons/heart-empty.svg`. 앱 전용 파일은 `source/` 에 두되 매니페스트에는 넣지 않는다(앱 경로는 Dart 상수가 이어 준다).
- **검증**(`pnpm --filter warding-assets test`): id·목적지 중복, 상위 경로 이탈, 소스 누락,
  **`source/` 의 폰트 외 모든 파일(그리고 매니페스트 id)이 `packages/assets/pubspec.yaml` `assets:` 가 선언한 디렉터리 안에 있는지**(Flutter 는 디렉터리 선언을 재귀하지 않는다)를 본다.
- **줄바꿈**: svg 는 텍스트라 Windows `core.autocrlf=true` 작업 트리에서 CRLF 지만 인덱스는 LF 다. 동기화 비교는 svg 의 줄바꿈 차이를
  무시하고 png 는 바이트 그대로 비교한다. `.gitattributes` 는 두지 않았다 — 레포 전체의 줄바꿈 정책이 바뀌기 때문이다.
- **워크플로우를 따로 둔 이유**: `i18n`·`api-contract` 가 각각 `ci-i18n.yml`·`ci-api-contract.yml` 을 갖는 것과 같은 패턴이고, 경로 필터가
  `packages/assets/**`·`apps/web/public/**` 라 `ci-tokens.yml` 에 넣으면 토큰 PR 이 에셋 변경에도 돈다. turbo 는 `packages/assets/turbo.json`
  에 `sync`·`check`(캐시 없음 — 출력이 패키지 밖이라 turbo 가 복원하지 못한다)와 웹 에셋을 입력으로 하는 `test` 를 둔다.
- **아직 넣지 않은 것(결정 대기)**: 웹 `public/lanes/*` 와 `public/icons/lane-*` 는 바이트가 같은데 둘 다 코드가 참조한다(`match-detail` 은
  `/lanes/`, `player-rating` 은 `/icons/lane-`). 한쪽으로 모으려면 참조 경로를 바꿔야 한다. 앱 쪽의 미참조 사본(`bell*`·`leagues/*`·`nar-left/right` 등 웹과 같은 30개)은 `apps/mobile/assets` 를 패키지로 옮기며 따로 옮기지 않고 지웠다. 앱이 쓰지 않는 파일(`dragon.png`·`layout-list.svg`·`heart.svg`·`stars.svg` 등)은 패키지로 옮겼고 지우는 것은 후속 정리다.

**`packages/api` 는 웹 전용이다.** Flutter 와 타입을 공유하지 않는다 — 코드생성을
쓰지 않아(`pubspec.yaml` 에 openapi·json_serializable·freezed 가 없다) 스키마 254개를
Dart 로 뽑을 경로가 없다. 대신 **Dart 쪽 모델의 널 판단을 복제한다** — 같은 응답에서
두 플랫폼이 다른 화면을 그리면 안 되기 때문이다.

- `Result<T>` 를 돌려준다. Flutter 의 `Either<Failure, T>` 와 같은 계약이고,
  `Failure` 분류(`server`·`network`·`parse`·`unauthorized`·`noData`)도 같다.
- **OpenAPI 스펙의 `required` 를 그대로 믿지 않는다.** 커뮤니티 글 상세는 스펙상
  required 가 0개지만 실제로는 대부분 온다. Dart 모델이 실전 기준으로 정해 둔 널
  여부를 따르고, 어긋나면 매퍼 테스트가 잡는다.
- **매퍼 회귀 테스트가 PR마다 돈다**(`pnpm test`). 타입 체크는 런타임 응답을 보지
  않아서, `viewer` 를 null 가능으로 잘못 설계한 것을 실측 응답으로 잡았다.
- **서버 경로는 Dart 와 따로 두고 대조 테스트로 묶는다.** `packages/api` 의 경로와
  `apps/mobile/lib/core/config/api_config.dart` 의 경로를 `endpoints.parity.test.ts` 가
  읽어 정규화해 오타를 잡고, 둘 다 `wiki/references/openapi_spec.json` 에 있는지 본다
  (스펙에 없는 5개는 알려진 예외). 네이티브가 직접 부르는 경로 표는
  [wiki/references/native-api-endpoints.md](../wiki/references/native-api-endpoints.md) 가 단일 출처다.

**`packages/ui` 를 쓸 때 걸린 함정 3개를 적어 둔다 — 전부 빌드는 통과하고 실행해야
드러난다.**

| 함정 | 증상 | 규칙 |
|---|---|---|
| `calc(34px * var(--scale))` | 선언이 통째로 무효. 콘솔도 조용하다 | `--scale` 이 px 단위다. **단위 없이** `calc(34 * var(--scale))` |
| 서버 컴포넌트가 `onClick` 전달 | 런타임 500 `Event handlers cannot be passed` | 경계는 **호출부**에 둔다. 라이브러리에 `'use client'` 를 붙여도 안 풀린다 |
| 전역 `* { padding: 0 }` | 버튼 높이·여백이 무너진다 | `@import` 는 맨 앞으로 끌어올려지므로 순서로 못 이긴다. **리셋을 좁힌다** |

**API 경로는 `packages/api-contract/source/endpoints.json` 한 벌에서 Dart·TS 로 생성한다(프로토타입 단계, 23개).**
생성물은 `lib/api_endpoints.dart`(`ApiEndpoints`)와 `build/endpoints.ts`(`endpoints`)이고 둘 다 호스트 없이 `/path?query` 만 만든다 —
앱은 `ApiConfig` 가 `$apiBaseUrl` 을 붙여 위임하고, 웹은 `API_BASE_URL` 을 붙인다. 응답 매핑·`league=ALL` 치환·`utcOffset` 값 정책은 공유하지 않는다.
경로를 고치면 명세를 고치고 `pnpm api-contract:build` 후 생성물까지 커밋한다(`ci-api-contract.yml` 이 재생성 diff 를 본다).
