# apps/web (Next.js) 개발 가이드

레포 전체 규칙은 [루트 CLAUDE.md](../../CLAUDE.md)에 있다. 이 문서는 `apps/web/` 을 고칠 때 적용하는 규칙이다. 브리지 규약의 네이티브 쪽 서술은 [apps/mobile/CLAUDE.md](../mobile/CLAUDE.md) 의 "웹 ↔ 네이티브 브리지" 에 있고, 규약은 `src/shared/bridge/protocol.ts` ↔ `apps/mobile/lib/app/bridge/bridge_protocol.dart` 짝이다.

## 구조와 실행

**웹(`apps/web`)은 FSD 를 쓴다.** 구조는
[FSD 공식 Next.js 가이드](https://feature-sliced.design/docs/guides/tech/with-nextjs)를
따른다.

```
apps/web/
├── app/                  Next 라우트. 화면을 re-export 만 한다
└── src/
    ├── _pages/{화면}/
    │   ├── index.ts      공개 API
    │   └── ui/           화면 컴포넌트
    └── shared/           웹 전용 공용 코드 (브리지 등)
packages/ui               여러 화면이 쓰는 공용 컴포넌트 (도메인을 모르는 Sheet·Switch·스켈레톤 등 포함, `shared/ui` 는 없다)
packages/api              서버 호출 + 도메인 타입 + 매퍼
```

- **`_pages` 의 밑줄은 공식 권장이다.** 공식 문서가 경고 박스로 못박는다 —
  "쓰는 라우터와 무관하게 `app`·`pages` FSD 레이어를 **둘 다** `_app`·`_pages` 로
  바꿔라." 공식 린터(Steiger)도 그 이름만 인식하므로 **`views`·`screens` 로 바꾸면
  안 된다.** 회피책 3개(루트 `pages/`, 라우트를 `src/app` 으로 이동,
  `pageExtensions`)를 실측했고 **전부 빌드가 깨진다** — 근거는
  [`_pages/README.md`](./src/_pages/README.md).
- **세그먼트는 목적별(`config`·`layout`·`styles`·`api`·`model`·`lib`), 종류별
  (`components`·`hooks`·`providers`) 금지.** `_app/ui/` 를 만들었다가 린터가
  잡았다 — `app` 레이어에는 `ui` 세그먼트를 두지 않는다.
- **`steiger` 가 PR마다 레이어 규칙을 검증한다**(`pnpm lint:fsd`). 자동 검증이
  없으면 규칙은 반드시 썩는다.
- **서버 전용 코드는 `index.server.ts` 로 가른다.** 한 슬라이스에 클라이언트·서버
  모듈이 섞인 채 `index.ts` 하나로 내보내면, 클라이언트 컴포넌트가 그걸 import 하는
  순간 서버 전용 사이드이펙트가 클라이언트 번들로 번진다. `packages/api` 는
  `warding-api`(타입·순수 함수) ↔ `warding-api/server`(fetch) 로 갈라져 있고,
  서버 쪽에 `import 'server-only'` 가 걸려 **실수하면 빌드가 깨진다**(실측 확인).
- **`export *` 를 쓰지 않는다.** 무엇이 공개되는지 `index.ts` 만 보고 알 수 있어야
  하고, 내부 구현이 늘 때 조용히 새지 않는다.
- **`app/` 은 루트에 남긴다.** `src/app` 으로 내리면 Next 15 가 타입 검증기
  상대경로를 잘못 생성한다(실측).
- **라우트는 re-export 한 줄이다** —
  `export { CommunityPostPage as default } from '@/_pages/community-post';`
  조립을 라우트에 두면 `app/` 이 다시 두꺼워진다.
- **`entities` 레이어를 두지 않는다.** 서버 응답을 아는 코드를 `packages/api`
  한 곳에 모은다 — 타입(`types.ts`)과 매퍼(`mappers.ts`)가 붙어 있어야 서버
  형식이 바뀔 때 한 군데만 고친다.
- **`widgets` 는 "도메인을 아는 재사용 UI" 자리다.** 화면 2개 이상이 쓰면서
  서버 타입(`PostSummary` 등)을 아는 컴포넌트는 여기다 —
  `widgets/post-card` 가 목록·검색 양쪽에 쓰인다.
- **`shared` 에 도메인 타입을 넣지 않는다.** 한 번 어겼다가 되돌렸다 —
  카드를 `shared/ui` 에 뒀더니 그 레이어가 커뮤니티 글 구조를 알게 됐고,
  화면이 늘수록 모든 도메인을 아는 레이어가 된다. **steiger 는 이걸 잡지
  않으므로** 사람이 봐야 한다. 업로드 유틸처럼 구조만 같으면 되는 것은
  서버 타입을 import 하지 말고 **전송 규격을 따로 적는다**
  (`CloudinarySignature`).
- **`features` 는 아직 없다.** 필요해질 때 만든다.
- `packages/ui` 로 올리는 기준은 **화면 2개 이상 + 도메인을 모름 + `@/`·브리지·분석에 의존하지 않음**.
  Dart 원본이 기능 폴더 안인 도메인 위젯은 `widgets` 로 간다.
- **브리지·분석에 묶인 `WebLink` 만 `shared/web-link` 에 남긴다**(`@/shared/bridge`·`@/shared/analytics` 를 부르므로 패키지가 못 가진다).
  `packages/ui` 가 `next/navigation` 을 쓰는 `PullToRefresh`·`RetryButton` 은 `next` 를 peerDependency 로 둔다.
  패키지가 직접 그리는 문구(`refreshDone`·신고 시트)는 `UiLabelsProvider`(`_app/layout/RootLayout.tsx`)로 내려 준다.

**체감 속도를 볼 때는 `web:dev` 를 쓰면 안 된다.** dev 서버는 번들을 쪼개지
않고 HMR·소스맵을 전부 싣는다 — 실측(2026-11-20) 같은 화면이 **dev 1,899KB /
prod 111KB** 로 **17배** 차이였고 로드도 423ms 대 75ms 였다. "웹뷰가 느리다"
는 판단을 dev 에서 내리면 엉뚱한 곳을 고치게 된다.

`web:prod` 는 빌드까지 한 번에 하고, 포트가 막혀 있으면 **누가 쓰는지 보여
주고 물어본다**(직전에 띄운 dev 서버가 범인인 경우가 많은데 `EADDRINUSE`
스택만으로는 알 수 없다). 대신 **고쳐도 반영되지 않는다** — UI 를 반복해
고칠 때는 `web:dev` 다.

`app:*` 은 `apps/mobile/tool/run.mjs` 로 위임만 한다 — Flutter 는 turbo 그래프
밖이라(Dart 를 모른다) 캐시 이득이 없다. `apps/mobile/` 안에서 작업 중이면
`./tool/run.mjs local` 을 직접 불러도 같다.

**일반 브라우저에서도 모든 경로가 열린다.** 예전에는 `middleware.ts` 가 프로덕션에서 `/`·`/ads` 밖의 경로를 일반 브라우저에서 `/` 로 307 했지만
(2026-12-12) 걷어냈다 — 브라우저에서도 화면을 볼 수 있어야 해서다. 루트 기본 `robots` 가 noindex 라 검색에는 잡히지 않으므로, **검색에 노출할
경로만 해당 페이지에서 `robots` 를 index 로 덮는다**(`/`·`/ads`). 폭이 600px 이상이면 `globals.css` 끝의 규칙이 화면을 430px 열로 보여 준다(웹 전용 화면인 랜딩 `/`·광고 안내 `/ads` 는 전체 폭)
(`--frame-gutter` — **새 `position: fixed` 에 left/right 를 쓰면 그 블록에 한 줄 보탠다**). 브리지가 없는 브라우저에서 로그인 같은 앱 전용
동작을 부르면 앱 설치 QR 모달이 뜬다(`shared/app-only`).

**웹앱 e2e 는 Playwright 다 — `pnpm e2e:web`.** 웹뷰로 전환한 화면 전부를 Chromium(Android 웹뷰 근사)·
WebKit(`WKWebView`) 두 프로젝트로 띄워 검증한다. 서버가 API 를 부르므로 브라우저 쪽 가로채기가 안 통해,
`WARDING_API_HOST` 환경변수로 **목 API 서버**(`apps/web/e2e/mock-api/`)를 가리키고(기본값은 운영이라 빼먹어도
안전하다), 네이티브는 **가짜 `window.WardingBridge`** 하네스가 대신해 브리지 호출을 기록·단언한다. 쓰기 요청 본문은
Dart repository 가 보내는 것과 대조한다. 새 웹뷰 화면을 만들면 `smoke.spec.ts` 의 `ROUTES` 에 넣는다 — 새
엔드포인트를 부르는데 목에 없으면 마지막 테스트가 실패한다. 구조·근거·한계는
[apps/web/e2e/README.md](./e2e/README.md), CI 는 `ci-web-e2e.yml`(PR, Linux). 네이티브 e2e
(`e2e-release-check.yml`, 시뮬레이터)와는 별개다.
