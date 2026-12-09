---
type: Architecture Decision
title: 앱·웹 공유 자산을 packages 로 모으는 결정
description: 토큰·l10n·API 경로·공통 UI 중 무엇을 packages/ 단일 출처에서 양쪽(Flutter·Next)으로 내릴지, 무엇을 안 하기로 했는지와 그 근거.
tags: [architecture, packages, design-tokens, l10n, api, ui, decision]
timestamp: 2026-12-08T00:00:00Z
---

# 앱·웹 공유 자산을 packages 로 모으는 결정

사용자가 "l10n·디자인 토큰·공통 UI·API 를 packages 로 빼서 응집도를 높이고, 변환기(코드 생성)로 앱(Flutter)과 웹(Next) 둘 다 쓰게 할 수 있는가"를 물었고, 영역별로 조사한 보고서 4개(api·l10n·tokens·ui)를 종합해 이 문서에 남긴다. 조사는 읽기 전용이었고 수치는 `origin/main` fe5212b6(2026-12-08) 기준이다. 구현은 영역별 구현 PR 이 따로 올라온다.

## ① 결정

| 영역 | 이번에 하는 것 | 하지 않는 것 |
|---|---|---|
| 디자인 토큰 | `packages/design-tokens` 를 Dart 패키지(`warding_tokens`)로도 만들어 `apps/mobile` 이 경로 의존성으로 읽는다. 복사본(`core/theme/app_colors.dart`)과 `sync:dart` 2단계를 없앤다. 치수 토큰(radius·space 등)도 Dart 로 생성한다 | Style Dictionary 로 교체, 런타임 JSON 로드 |
| l10n | `packages/` 에 단일 소스를 두고 ARB 와 웹 messages JSON 을 생성한다 | 번역 관리 서비스(TMS) 도입 |
| API | 웹 테스트가 Dart `api_config.dart` 와 `openapi_spec.json` 을 읽어 경로를 대조한다(짝 맞춤 테스트) | OpenAPI 에서 TS·Dart 모델·클라이언트 완전 생성, 엔드포인트 목록 생성기 |
| 에셋 | `packages/assets` 가 앱 에셋 전체를 갖고 앱은 `warding_assets` 경로 의존성으로 읽는다. 웹과 공유하는 19개만 `apps/web/public` 으로 복사한다 | 웹만 쓰는 에셋 |
| 공통 UI | 컴포넌트는 생성하지 않고 **수치만** 공유한다(토큰의 치수 확장 + 쌍이 있는 컴포넌트의 수치) | React·Flutter 위젯 생성기, Figma→코드 |

한 줄 원칙: **값(색·치수·문구 값)은 한 곳에서 내리고, 컴포넌트 코드와 응답 모델은 각 플랫폼이 소유한다.**

## ② 영역별 근거와 버린 대안

### 디자인 토큰

현재 구조(실측):
- 단일 소스 `packages/design-tokens/source/{common,theme}.json`(DTCG 모양), 생성기 `build.mjs` 216줄이 CSS·JSON·Dart 를 쓴다. 색·그라데이션 99개.
- 생성물 4개를 커밋한다: `build/tokens.css`·`build/colors.json`·`build/app_colors.dart` 와 그 복사본 `apps/mobile/lib/core/theme/app_colors.dart`(200줄).
- 복사하는 이유: turbo `outputs` 는 패키지 밖을 캐시·복원하지 못해 Dart 를 `apps/mobile/` 에 직접 쓰면 캐시 적중 때 파일이 사라진 채 성공이 보고된다. 그래서 `build`(캐시) + `sync:dart`(`cache: false`) 2단계고 `.github/workflows/turbo-cache-test.sh` 가 회귀를 본다.
- `AppColors` 를 import 하는 파일은 `lib` 77 + `test` 1 = 78개.

선정: **Dart 패키지 경로 의존성.** 근거:
1. 조사 중 실험으로 `fvm flutter pub get` 성공, `fvm flutter analyze` 0건, `fvm flutter test` 894개 통과, 생성 결과가 커밋본과 줄바꿈 차이 외 동일했고 패키지 안 `.dart_tool`·`pubspec.lock` 이 git 에 잡히지 않음을 확인했다.
2. 이중 보관의 원인(turbo 가 패키지 밖 쓰기를 못 캐시)을 쓰기를 패키지 안으로 가져와 없앤다. 부가 장치(`sync:dart`, 캐시 회귀 테스트의 Dart 검사)가 필요 없어진다.
3. 공통 UI 영역의 결론(공유 가치는 컴포넌트가 아니라 수치)과 맞물려, 치수를 같은 패키지에서 Dart 로 내는 길이 된다.

버린 대안:
- 현행 유지: 동작은 검증됐고 CI 가 갈림을 막지만 부가 장치의 유지비가 남는다.
- Style Dictionary: `color/hex8flutter` transform 이 있다는 것까지만 확인했고 `LinearGradient`·`Alignment` 출력 여부는 확인하지 못했다. 이 레포 소스가 이미 DTCG 모양이라 입력 비용은 낮지만 그라데이션은 커스텀 format 이 필요할 가능성이 크고, 이중 보관(출력 위치) 문제는 SD 로 바꿔도 안 풀린다. `build.mjs` 헤더가 이미 "Flutter 지원이 신뢰할 수준이 아니라서 직접 쓴다"고 적어 둔 판단과 같다.
- 런타임 JSON 로드: `static const Color` 를 잃어 78개 파일의 `const` 가 깨지고, 초기화 순서 위험이 있으며, 값이 바뀌는 이유가 앱 배포뿐이라 이득이 없다.

따라오는 변경(구현 PR 이 처리): import 78개 치환, `turbo.json`·`ci-tokens.yml`·`turbo-cache-test.sh`·`ci-flutter-test.yml` 정리, **뮤테이션 러너**(`tool/mutation/mutate.py` 가 `lib/`·`test/`·`pubspec.*` 만 임시 폴더로 복사하므로 상대 경로 의존성이 풀리지 않을 것으로 읽힌다. 돌려 보지 않았다) 수정, CLAUDE.md 의 "import 는 `package:warding/...`" 규칙에 예외 1개와 "packages 는 TS 전용" 서술 수정.

### l10n

현재 구조(실측, PR #452 적용 후):
- 네이티브 ARB 276키(ko·en 동일, 이전 646), 웹 next-intl 906키. plural·select 는 양쪽 0개, 플레이스홀더는 양쪽 `{name}` 문법(네이티브 29·웹 124개).
- ko 값이 정확히 같은 네이티브 키 193개(70%), 정규화 후 194개, 그중 en 도 같은 것 189개. 네이티브에만 있는 키 82개, 웹에만 있는 문구 592개.
- 일치 193개에는 `전체`·`닫기` 같은 우연히 같은 짧은 문구가 많아 "공유 가능한 문구 수"가 아니라 후보의 상한이다.

선정: **단일 소스 → ARB + messages JSON 생성(design-tokens 방식)**, 단일 소스는 `packages/` 에 둔다. 근거:
1. 형식이 거의 무손실로 오간다 — 양쪽 plural·select 0개, 문법 `{x}` 동일. 변환에서 손실되는 것은 ARB `@키` 메타의 플레이스홀더 타입(웹→ARB 방향에서는 소스에 타입 정보를 넣어야 한다)과 키 구조(평면 vs 중첩)뿐이다.
2. 레포에 이미 같은 운영 모델(design-tokens: 생성기 + 커밋된 생성물 + CI 재생성 diff 검사)이 있다.
3. 외부 서비스·비용 없이 레포 안에서 끝난다.

**조사 보고서의 추천과 다른 결정이다.** 조사(study_l10n)는 (C) 분리 유지 + 네이티브 사전을 계속 줄이기를 추천했다. 이유는 공유 후보 194개 대부분이 웹으로 갈 화면의 키라 수명이 짧고, 얻는 것이 약 190개 문구의 단일 수정뿐이며, 키 이름 체계 통합이 숨은 비용(네이티브 `l.키` 호출 수십 곳·웹 키 접근 코드)이라는 것이었다. 사용자가 "한 출처에서 양쪽으로 내리는 구조"를 택했으므로 (A)로 가되 위 위험은 받아들인다. 구현 시 지킬 것:
- 키 체계 통합을 한 번에 하지 말고, **공유하기로 정한 문구만** 소스에 넣고 나머지는 기존 파일에 둔다(공유 범위는 맥락이 같은 문구를 사람이 분류해 정한다).
- 네이티브 전용 문구 82개와 웹 전용 문구는 소스에 넣을 필요가 없다.
- 생성물(ARB·`app_localizations*.dart`·messages JSON)은 커밋하고 CI 가 재생성 diff 를 본다.

버린 대안:
- TMS(Tolgee·Lokalise·Crowdin·Phrase 등): ARB 를 지원 형식으로 문서화한 곳이 여럿이고(Tolgee 는 내보낼 때 ICU 타입 정보를 제거한다고 문서에 있다) Lokalise 는 `@키` 의 description·context 를 보존한다. 그러나 **next-intl 중첩 JSON 과 ARB 를 한 키 집합으로 운용하는 방법은 확인하지 못했고**, 번역가 없이 ko 위주로 쓰는 3인 팀에 과하다.
- 분리 유지(C): 위 조사의 추천. 이번에는 채택하지 않는다.

### API

현재 구조(실측):
- OpenAPI 3.0.1, 경로 144·오퍼레이션 168·스키마 254개. 앱 대상은 `/mobile` 계열 71개.
- **응답 스키마의 `required` 가 0개**(required 는 `*Request` 16개에만 있다). 전체 프로퍼티 1,632개 중 required 25개(1.5%), `nullable: true` 21개. 2xx 본문 스키마가 없는 오퍼레이션 33개(약 20%).
- 스펙에 없는 경로를 코드가 부른다(`/ads`, `/notices/by-slug/{slug}`) — 스펙 스냅샷이 서버보다 뒤처질 수 있다.
- TS `packages/api/src` 는 도메인 18개·매퍼 테스트 35파일·고유 경로 약 41개. Dart `api_config.dart` 515줄·고유 경로 약 57개이고 웹과 겹치는 것은 약 26개(정규식 근사). TS 타입은 서버 응답이 아니라 **매핑 뒤** 도메인 타입이다.

선정: **경로 대조 테스트**(`analyticsNames.test.ts` 와 같은 모양). 웹 테스트가 `api_config.dart` 를 읽어 경로를 정규화하고 (1) `packages/api` 가 쓰는 경로와 겹치는 것의 일치, (2) `openapi_spec.json` 존재 여부를 검사한다. 근거:
1. 이득이 작다 — 겹치는 경로가 약 26개이고 네이티브 호출은 더 줄어든다.
2. 완전 생성은 핵심 약속이 깨진다 — 응답 required 가 0개라 생성 모델이 전부 optional 이 되고, 널 판단·기본값을 정하는 일(예: `viewer` 를 null 가능으로 잘못 설계한 것을 실측 응답으로 잡은 사례)은 사람이 계속 해야 한다.
3. 완전 생성은 이미 내린 결정과 충돌한다 — Dart 모델 약 50개는 Entity + `fromJson` 으로 두고, 코드 생성 의존성(`openapi`·`json_serializable`·`freezed`·`build_runner`)을 쓰지 않는다.
4. 레포의 기존 표준(복제하고 짝을 맞춘다)이며, 스펙 스냅샷이 뒤처졌는지도 함께 잡힌다.

버린 대안: OpenAPI → TS·Dart 완전 생성(작업량 2주 이상·위험 큼은 샘플 생성을 돌려 보지 않은 **추정**), `endpoints.json` 한 벌에서 TS·Dart 경로 상수 생성(2~4일 추정. 대조 테스트가 한계를 보일 때 올리는 다음 단계로 남긴다).
되돌리는 조건: 백엔드가 응답 required 를 채우기 시작하면 TS 쪽 타입 생성을 다시 본다.

### 공통 UI

현재 구조(실측):
- 웹 `packages/ui` 10개 컴포넌트(TSX 약 631줄 + CSS 639줄). Flutter `core/ui` 위젯 22개 + `webview/` 2개(3,116줄).
- 양쪽에 살아 있는 쌍은 4~5개(`Badge`↔`nar_badge`·`nar_live_badge`, `Button`↔`nar_button`, `CommonButton`↔`common_button`, `DetailHeader`↔`nar_detail_header`, `ConfirmDialog`↔`nar_alert_dialog`(대응 추정, 수치 대조는 안 함)). 쌍의 규모는 Dart 691줄·TSX 276줄. 나머지 5개는 이미 웹 전용이다.
- 토큰 생성기는 **Dart 로는 색·그라데이션만** 내고 치수(`common.json` 의 radius·space)는 CSS 로만 나간다.

선정: **컴포넌트는 생성하지 않고 수치만 공유한다.** 치수 토큰을 Dart 로도 생성하고, 쌍이 있는 컴포넌트의 변형별 수치(높이·반경·패딩·폰트 크기)를 `source/` 의 JSON 으로 모아 웹은 CSS 변수로, Flutter 는 `static const` 로 읽는다. 근거:
1. 공유할 컴포넌트 쌍이 작다(Dart 691줄·TSX 276줄). 토큰 생성기만 216줄이라 컴포넌트 생성기는 대상보다 커질 가능성이 높다.
2. 네이티브가 껍데기(로그인·온보딩·스플래시·탭 셸·하단 네비 등)로 줄수록 공유 효용은 컴포넌트가 아니라 수치에 남는다. 가장 큰 위젯 `app_bottom_nav`(624줄)는 네이티브여야 하는 위젯이라 웹 대응이 필요 없다.
3. React 와 Flutter 를 함께 내보내는 공개 도구를 확인하지 못했다(아래 ④).
4. 되돌릴 수 있다 — 값만 공유하므로 나중에 컴포넌트 생성이 필요해져도 수치 JSON 이 그대로 입력이 된다.
5. 수치가 같아도 화면이 같지는 않다(폰트 메트릭·줄간격은 플랫폼 몫). `scale`(375 기준) 곱셈은 소비 지점의 책임이라는 현재 규칙을 지킨다.

버린 대안: 컴포넌트 스키마에서 TSX·Dart 위젯 생성(정적 변형만 표현 가능, 제스처·애니메이션·시트는 못 씀, 자체 생성기를 영구 유지), Figma Code Connect(코드를 생성하지 않는 매핑 도구, 읽은 페이지에 Flutter 없음), Flutter Web 임베드(웹이 SSR·SEO·즉시 배포를 맡는 구조와 방향이 반대), React Native 계열(앱 재작성이 전제).

### 에셋

현재 구조(실측, 2026-12-09 `refactor/remove-native-community` 기준): 앱 `assets` 95개(8.6MB, 폰트 포함)·웹 `public` 95개(735KB). blob 해시까지 같은 쌍 49개(406KB)였고,
그중 **양쪽 코드가 모두 참조하는 것**은 19개(294KB)다. 나머지 30개는 웹만 참조(앱에는 Dart 가 쓰지 않는 사본)다.

선정(2026-12-09 개정): **앱 에셋 전체(폰트·이미지·아이콘)를 `packages/assets` Dart 패키지(`warding_assets`)로 옮기고, 웹과 같은 바이트·양쪽 참조 19개만 `apps/web/public` 으로 복사한다(웹 사본 커밋, `i18n` 방식).** 처음에는 앱·웹 양쪽에 복사하는 안을 택했으나, 같은 일을 한 번 더 하면서 `apps/mobile/assets` 사본이 남는 것이 이중 관리라 앱 쪽을 패키지 직접 읽기로 바꿨다.
1. Flutter 는 경로 의존성 패키지의 에셋·폰트를 `packages/<패키지>/…` 키로 번들한다. `design-tokens`(`warding_tokens`)와 같은 방식이라 새 메커니즘이 없다.
2. 경로 문자열 수십 곳이 바뀌는 비용은 Dart 상수(`WardingIcons`·`WardingImages`·`WardingFonts`)로 한 번에 치르고, 이후 호출부는 문자열을 직접 쓰지 않는다. 파일명은 소스 쪽 이름(`cheer-ad`·`heart-empty`·`objectives/`)으로 통일했다.
   폰트는 패키지 안에서 `packages/warding_assets/Pretendard` 라는 이름으로 등록되므로 `TextStyle.fontFamily` 에 `WardingFonts.pretendard` 를 쓴다.
3. 드리프트가 실제로 있었다(`closing.svg`: 앱은 `stroke="white"`, 웹은 `currentColor`). 단일 출처와 PR 검사(`ci-assets.yml`)로 이를 막는다.

버린 대안: 앱·웹 양쪽에 복사(처음 안) — 앱 쪽 사본이 남아 이중 관리가 된다. 웹 `public/` 을 패키지 직접 읽기로 — Next 는 `public/` 만 서빙하므로 복사가 필요하다.

## ③ 단일 출처를 apps/web 안이 아니라 packages/ 에 두는 이유

사용자 결정이다. 근거 셋:
1. **계층이 뒤집힌다.** 출처를 `apps/web` 안에 두면 `apps/mobile` 이 `apps/web` 의 파일을 읽게 된다. 앱끼리 서로 의존하지 않고 공유는 `packages/` 를 거치는 것이 모노레포의 기본 방향이다. 지금도 `apps/web` 이 `warding-design-tokens` 를 `workspace:*` 로 의존 선언하는 구조라 같은 방향을 따른다.
2. **`Dockerfile.web` 의 `turbo prune warding-web` 은 웹이 의존한 패키지만 추린다.** 출처가 웹 안에 있으면 앱만 쓰는 값이 웹 배포 이미지에 섞이거나, 반대로 `packages/` 에 둔 쪽은 웹 의존 선언 여부에 따라 이미지에 들어가는 범위가 정해진다. 웹이 쓰지 않는 Dart 산출물이 이미지에 섞여도 해롭지 않을 것으로 보이지만 `docker build -f Dockerfile.web .` 로 확인하지 못했다.
3. **생성기는 이미 Node 다.** `packages/design-tokens/build.mjs` 가 JSON → CSS·Dart 를 만든다. `packages/` 안에서 양쪽 산출물을 내리면 Dart 쪽은 경로 의존성(또는 복사)으로 읽기만 하고, Flutter 가 Node 를 알 필요가 없다.

이 결정으로 CLAUDE.md 의 "`packages/` 는 TS 전용이다. Flutter 는 읽지 못한다" 문장이 더는 정확하지 않게 된다(`design-tokens` 가 Dart 패키지를 겸하고 l10n 이 ARB 를 생성하게 되므로). 그 문장과 선례 조사(Flutter+Next 모노레포 2건의 `packages/` 에 Dart 가 읽는 것 0개) 서술은 구현 PR 이 CLAUDE.md 를 고칠 때 함께 바로잡는다. 이 문서를 쓴 PR 은 충돌을 피하려고 CLAUDE.md 를 건드리지 않았다.

## ④ 다른 곳의 사례(조사 보고서가 확인한 출처만)

**Flutter+Next 가 한 소스를 공유한 운영 사례는 이번 조사에서 영역 네 곳 모두 찾지 못했다.** 아래는 부분적 선례와 도구이며, 문서를 읽은 것과 요약으로만 본 것을 나눠 적는다.

- 토큰 — 경로 의존성 토큰 패키지: `fifty_tokens` 문서에 모노레포에서 `path: ../fifty_tokens` 로 쓰는 예시(소규모 개인 패키지, 소개만 확인) — https://pub.dev/packages/fifty_tokens . Style Dictionary v4 내장 transform `color/hex8flutter`(문서 미러로 확인) — https://style-dictionary-v4.netlify.app/reference/hooks/transforms/predefined . 그 밖의 pub.dev 생성 패키지 `dtcg_theme`·`figma2flutter`·`design_tokens_builder` 는 소개 페이지만 확인했다.
- l10n — ARB 를 지원 형식으로 문서화한 서비스: Tolgee https://docs.tolgee.io/platform/formats/flutter_arb , Lokalise https://docs.lokalise.com/en/articles/5042246-application-resource-bundle-arb , Crowdin https://store.crowdin.com/arb , Phrase https://support.phrase.com/hc/en-us/articles/6111361660188 , Weblate https://docs.weblate.org/en/latest/formats/arb.html , Transifex https://help.transifex.com/en/articles/9502145-flutter-arb . Flutter 쪽 도구 `slang`(JSON·YAML·CSV·ARB 입력, 요약으로만 확인) https://pub.dev/documentation/slang/latest/ , `json_to_arb` https://pub.dev/documentation/json_to_arb/latest/ . 형식 규칙: https://docs.flutter.dev/ui/internationalization , https://next-intl.dev/docs/usage/messages , https://formatjs.github.io/docs/core-concepts/icu-syntax . (문서 본문 전체는 읽지 않고 검색 결과 요약으로 확인.)
- API — openapi-generator `dart-dio`(STABLE, 직렬화 `built_value` 기본, `json_serializable`·`freezed` 는 BETA 표기) https://openapi-generator.tech/docs/generators/dart-dio/ , `swagger_parser`(포크 저장소만 읽음) https://github.com/artflutter/swagger_parser , Connect(Buf)는 한 `buf.gen.yaml` 에 Dart·TS 플러그인을 두는 방식이 문서화돼 있으나 서버가 protobuf/Connect 일 때의 방식이다 https://connectrpc.com/docs/dart/generating-code/ , https://connectrpc.com/docs/web/generating-code/ . `openapi-typescript` 의 유지보수 상태는 출처마다 달라 확정하지 못했다 https://github.com/openapi-ts/openapi-typescript/discussions/2559 . Spring 계열 스펙에서 required 가 비는 보고: https://github.com/springdoc/springdoc-openapi/issues/2871 , https://github.com/springdoc/springdoc-openapi/issues/2185 (이 레포 백엔드가 springdoc 인지는 확인하지 못함).
- 공통 UI — Hotwire Native: "네이티브로 만들 부분을 고른다", 웹 화면·브리지 컴포넌트·완전 네이티브 화면의 세 층이고 컴포넌트를 양쪽에서 생성하는 구조는 문서에서 찾지 못했다. 이 레포의 "탭은 네이티브 셸, 본문은 웹, 사이는 브리지" 구조와 같은 방향이다 — https://native.hotwired.dev/overview/bridge-components , https://dev.37signals.com/announcing-hotwire-native/ , https://native.hotwired.dev/ios/tabs (탭 설명은 검색 요약으로만 확인). Mitosis 는 읽은 두 페이지에 Flutter/Dart 대상이 없다 https://github.com/BuilderIO/mitosis . Figma Code Connect https://developers.figma.com/docs/code-connect/ , Flutter 웹 임베드 https://docs.flutter.dev/platform-integration/web/embedding-flutter-web , Stac·rfw 는 Flutter 안에서만 렌더된다 https://pub.dev/documentation/stac/latest/ , https://pub.dev/documentation/rfw/latest/ , 토스 앱인토스 https://developers-apps-in-toss.toss.im/documentation/integration/getting-started . React Native Web 계열(Tamagui·Solito)은 커뮤니티 저장소만 확인해 사실로 쓰지 않는다.
- 모노레포 선례: 기존 조사(`tutur3u/platform`·`MITOM06/platform`)는 두 곳 모두 `packages/` 에 Dart 가 읽는 것이 0개였다. 이 결정은 그 선례가 없는 방향이다.

## ⑤ 후속 후보와 확인하지 못한 것

후속 후보(이번에 하지 않음):
- API 경로 상수 생성(`endpoints.json`): 대조 테스트가 반복 사고를 못 막을 때.
- API 타입 생성(TS 쪽만): 백엔드가 응답 `required` 를 채우기 시작할 때.
- 컴포넌트 스펙 생성기: 쌍이 있는 컴포넌트가 늘고 수치 공유로 어긋남을 못 막을 때.
- 앱 l10n 전체 제거(상수화): 네이티브 키가 100개 안팎으로 줄 때. 그때는 단일 소스 생성보다 싸다.
- Style Dictionary 재검토: Figma 연계 등 표준 도구의 이득이 생길 때.
- 죽은 Dart 위젯 `nar_live_dot`·`nar_spoiler_switch`(`lib` importer 0)의 삭제 여부.

확인하지 못한 것과 확인 방법:

| 항목 | 확인 방법 |
|---|---|
| `turbo run build` 캐시 적중 뒤 `packages/design-tokens/lib/app_colors.dart` 복원 | worktree 에서 `pnpm build` 를 2번 돌려 `FULL TURBO` 뒤 파일 존재 확인(`turbo-cache-test.sh` 와 같은 방식) |
| 뮤테이션 러너가 경로 의존성에서 깨지는지 | 적용 worktree 에서 `python tool/mutation/mutate.py -t <대상> --workers 1`(`FLUTTER_CMD="fvm flutter"`) 후 `baseline-failed` 확인 |
| `release-deploy`·`e2e-release-check`·iOS/Android 실제 빌드에서 path 의존성 | 태그·수동 실행 워크플로우라 별도로 `flutter build ipa`·`appbundle` 실행 |
| `Dockerfile.web` 의 `turbo prune` 결과에 `pubspec.yaml`·`lib/` 가 섞여도 빌드가 그대로인지 | `docker build -f Dockerfile.web .` |
| l10n 에서 맥락이 같은 공유 가능 문구의 실제 수 | 일치한 193개를 키별 사용 화면으로 사람이 분류 |
| l10n 에서 네이티브가 앞으로 웹으로 보낼 화면의 키 수 | `wiki/features/` 와 웹 이전 계획 확인. 사용 파일 집계는 `.키` 정규식 기준이라 import 로 닿아도 런타임에 안 쓰이는 코드는 구분하지 못했다 |
| TMS 가 next-intl 중첩 JSON 과 ARB 를 한 키 집합으로 운용하는지 | 서비스 체험 프로젝트에 두 형식을 올려 export 비교(이번에 하지 않음) |
| API 경로 겹침 정확치(약 26개는 정규식 근사)와 스펙 스냅샷이 뒤처진 정도 | 대조 테스트가 곧 그 도구. `python tools/fetch_api_spec.py` 로 새 스펙을 받아 읽기만 해서 diff |
| 응답 `required` 부재의 실제 어긋남 비율 | 실측 응답 대 스펙 대조는 하지 못했다. 근거는 스펙 수치와 매퍼 주석의 실측 사례뿐 |
| 백엔드가 springdoc 인지, required 를 채울 수 있는지 | 백엔드 레포 의존성과 스키마 어노테이션 확인 |
| `dart-dio` 생성물의 `build_runner` 필요 여부·컴파일 여부 | 임시 worktree 에서 샘플 생성(이번에 하지 않음) |
| `ConfirmDialog` ↔ `nar_alert_dialog` 수치 일치 | 두 파일의 수치를 나란히 비교 |
| Figma Code Connect 의 Flutter 지원, Mitosis 의 Dart 대상 | 지원 플랫폼 페이지, `mitosis compile --help` |
| 토스·당근의 네이티브/웹 비율 | 공개 자료를 찾지 못했다 |
| 조사 보고서의 웹 출처 일부는 검색 요약·하위 에이전트 요약에 의존한다 | 인용이 필요하면 원문을 직접 열어 대조 |

작업량 추정(실측 아님): 토큰 패키지화 약 1일(+CI 검증), 치수 생성 1일 + 컴포넌트 수치 이관 2~3일, API 대조 테스트 반나절~1일, l10n 단일 소스 생성은 공유 범위 분류에 따라 1~2주.
