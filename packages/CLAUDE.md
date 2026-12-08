# packages 개발 가이드

레포 전체 규칙은 [루트 CLAUDE.md](../CLAUDE.md)에 있다. 이 문서는 `packages/*`(`design-tokens`·`ui`·`api`)를 고칠 때 적용하는 규칙이다.

## 토큰·UI·API

**토큰 생성은 2단계다 — `build` 와 `sync:dart`.** turbo 의 `outputs` 는 패키지 밖을
캐시하지 못한다. 생성기가 `apps/mobile/` 에 Dart 를 직접 쓰면, 캐시 적중 시 그 파일이
복원되지 않는데 turbo 는 `FULL TURBO` 로 성공을 보고한다(실측으로 재현했다). 그래서
생성은 패키지 안 `build/` 에 하고 — 그건 캐시된다 — Flutter 트리로의 복사만
`cache: false` 로 매번 돈다. `build/app_colors.dart` 를 커밋하는 이유도 이것이다(캐시
앵커). 이 함정은 눈에 보이지 않으므로 `.github/workflows/turbo-cache-test.sh` 가 PR마다
회귀 검증한다.

**태스크 러너는 turbo 다.** `pnpm build` 가 토큰 → 웹 순서를 보장한다 —
`apps/web` 이 `warding-design-tokens` 를 `workspace:*` 로 의존 선언해서 그래프가 잡힌다.
Flutter 는 turbo 그래프 밖이다(Dart 를 모른다). `pnpm typecheck` 도 같은 그래프를 탄다.
`packages/` 에 JS 패키지가 더 쌓이고 서로 import 하기 시작하면 Nx 를 재검토할 지점이지만,
지금은 turbo 로 충분하다.

**`packages/ui` 는 빌드하지 않는다.** 소스(`.tsx`)를 그대로 내보내고 Next 가
`transpilePackages` 로 컴파일한다 — 패키지마다 번들러를 두면 토큰 → UI → 웹으로 단계가
늘고, 그 중간 산출물을 또 캐시 앵커로 관리해야 한다(토큰 쪽에서 겪은 문제다).

**`packages/` 는 `design-tokens`(값) + `ui`(React 컴포넌트) 둘이다.**
웹뷰 전환이 **웹 중심**(목록·상세·폼까지 웹, Flutter 는 셸만)이라, 화면이 옮겨가는
만큼 `packages/ui` 가 점점 **진짜 단일 구현**이 된다. 지금은
`Badge`·`BoardBadge`·`Button`·`Card`·`Chip`·`CommonButton`·`ConfirmDialog`·`DetailHeader`·`SettingHeader`·`StarRating` 10개가 있다.

**`packages/ui` 는 `core/ui/` 의 짝이다.** Dart 원본이 `core/ui/` 면 올리고,
`features/*/presentation/widgets/` 면 올리지 않는다 — 한 기능 전용 위젯을 공용
자리에 두지 않는 규칙이 웹에서도 그대로다. 커뮤니티 목록의 `PostListItem` 이
`_pages/community-list/ui/` 에 있는 이유가 이것이다(Dart 원본이 기능 폴더의 위젯이었다. 그 네이티브 화면은 웹으로 옮겨가며 지워졌다).

**`packages/` 는 TS 전용이다. Flutter 는 `packages/ui`·`packages/api` 를 못 읽는다.**
Dart ↔ TS 가 실제로 공유하는 것은 `design-tokens` 의 **값**뿐이고, 그것도 코드가
아니라 JSON 한 벌에서 각 언어로 생성한 산출물이다. 포맷터·컴포넌트·브리지 규약은
전부 **복제**이고 주석으로 짝을 묶는다. 조사한 공개 레포 중 Flutter+Next 가
한 레포에 공존하는 곳은 2건 찾았지만(`tutur3u/platform`·`MITOM06/platform`),
**둘 다 `packages/` 에 Dart 가 읽는 것이 0개였다** — 패키지 레벨 공유까지 간
선례를 찾지 못했다.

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
