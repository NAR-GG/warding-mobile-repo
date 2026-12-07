---
type: Playbook
title: 뮤테이션 테스트(Stryker) 돌리는 법
description: 웹 순수 로직·API 매퍼의 테스트가 실제로 버그를 잡는지 변이를 심어 확인하는 절차, 설정 위치, 노트북에서의 주의점.
tags: [testing, web, mutation, stryker]
timestamp: 2026-12-07T00:00:00Z
---

# 목적

`pnpm test` 가 통과한다는 것은 "테스트가 있다" 일 뿐 "테스트가 버그를 잡는다" 가 아니다. 뮤테이션 테스트는
소스에 작은 결함(`<` → `<=`, 기본값 문자열 변경, 분기 삭제…)을 하나씩 심고 테스트를 돌려, **테스트가
실패하면 변이를 죽인 것(killed), 통과하면 살아남은 것(survived)** 으로 센다. 살아남은 변이는 그 줄의
동작을 테스트가 보지 않는다는 뜻이다. 점수 = killed / (killed + survived), 타입 검사에서 걸러진 변이는 제외.

# 실행

```bash
pnpm test:mutation            # api + web 전부(오래 걸린다)
pnpm test:mutation api        # packages/api 만 (매퍼·클라이언트·Result)
pnpm test:mutation web        # apps/web 순수 로직 전부
MUTATION_GROUP=schedule pnpm test:mutation web   # web 의 한 그룹만 (schedule · home-subscription · player · pages-misc · shared-widgets)
pnpm test:mutation api -- --mutate 'src/client.ts'   # Stryker 옵션 전달(파일 하나만)
```

리포트는 `reports/mutation/*.json`(gitignore) 에 남는다. 터미널 표의 `# survived` 가 보강 대상이다.
살아남은 변이를 줄 단위로 뽑으려면 JSON 의 `files.<경로>.mutants[]` 중 `status == "Survived"` 를 본다.

## 노트북에서 돌릴 때는 concurrency 2

**기본값이 이미 2 이고, 한 번에 Stryker 하나만 돈다**(`reports/mutation/.lock` 이 두 번째 실행을 거부한다).
변이마다 `tsx --test` 프로세스가 새로 뜨기 때문에 concurrency 4 로 두 번 동시에 돌렸더니 node 가 94개,
맥 load average 가 230(코어 10개)까지 올라 컴퓨터가 멈췄다(2026-12-07 실측). 전용 머신·CI 에서만
`MUTATION_CONCURRENCY=4` 로 올린다. 돌리는 동안 다른 무거운 작업(빌드·시뮬레이터)은 피한다.
소요 시간(concurrency 2, 맥 1대, 2026-12-07 실측): api 전체 7분 30초, web 그룹은 2~4분 30초(5개 합 약 18분) — 전체 약 26분이다.

# 구성

| 파일 | 역할 |
|---|---|
| `tools/mutation/run.mjs` | 실행기. Stryker 플러그인 경로를 풀고, concurrency·임시 폴더·리포트·잠금을 정한다 |
| `tools/mutation/api.json` | `packages/api` 대상(`mutate` 목록·테스트 명령) |
| `tools/mutation/web.json` | `apps/web` 대상. `groups` 별로 **그 파일의 테스트만** 돌려 변이당 시간을 줄인다 |

- **어디까지 변이를 심나**: api 는 `client.ts`·`json.ts`·`failure.ts`·`*/mappers.ts`·`community/embed.ts`·`match/{status,leagues}.ts`,
  web 은 테스트가 옆에 있는 `lib/` 순수 함수. 화면(`ui/`)·훅·브리지는 대상이 아니다(DOM·브라우저가 필요해 e2e 몫).
- `champion.ts` 의 한국어→영어 표는 `// Stryker disable all` 로 뺐다. 값 하나를 바꾼 변이는 표를 복붙한 테스트로만 죽어 의미가 없다.
- `my-subscription-setting/lib/alarms.ts` 는 측정에서 뺐다. 테스트가 `packages/api` 픽스처를 상대경로로 읽는데 Stryker 는
  `apps/web` 만 복사해 샌드박스에서 파일을 못 찾는다. 픽스처를 패키지 안으로 옮기면 넣을 수 있다.
- `e2e/`·`.next*` 는 샌드박스 복사에서 뺀다(`ignorePatterns`). 다른 작업이 e2e 결과 폴더를 만들고 지우는 중에 복사하면 `ENOENT` 로 죽는다.

# 도구 선정 근거

| 후보 | 판단 |
|---|---|
| **Stryker(`@stryker-mutator/core`) + `typescript-checker`** (채택) | JS/TS 뮤테이션의 사실상 표준이고 변이 종류가 많다. **타입 검사를 통과하지 못하는 변이를 미리 걸러** 점수가 부풀지 않는다(컴파일 오류 변이가 api 에서만 588개). 리포트가 JSON 이라 줄 단위로 분석된다 |
| 직접 만든 변이 스크립트 | 의존성은 없지만 변이 종류·동치 판별·리포트를 전부 직접 만들어야 한다. 정규식 변이처럼 흔한 것도 놓친다 |
| Stryker 전용 러너(jest·vitest·mocha) | 테스트별 커버리지로 변이당 시간이 훨씬 짧지만, 이 레포 테스트가 `node:test` + `tsx` 라 러너를 갈아타야 한다. 비용이 이득보다 크다 |

**한계.** 테스트 러너가 커맨드(`tsx --test`)라 테스트별 커버리지를 못 쓰고 변이마다 지정한 테스트 묶음을 통째로 다시 돈다 —
그래서 web 은 그룹을 나눴다. 동치 변이(결과가 같은 변이)는 자동 판별이 안 되어 사람이 걸러야 한다. 점수 100% 가 목표가 아니다 —
**살아남은 변이를 읽고 "이 동작은 테스트가 봐야 하나" 를 판단하는 것**이 목적이다.

# CI 에 붙이는 제안(붙이지는 않았다)

- 전체를 PR 마다 돌리면 노트북 기준 26분, GitHub 러너(2코어, concurrency 2)는 비슷하거나 더 걸려 PR 체크로는 비싸다.
- 제안: **주 1회 `schedule` + 수동 실행(`workflow_dispatch`)**, 변경된 파일만 `--mutate` 로 좁힌 증분 실행(`--incremental`)을 PR 에서 선택 실행.
  임계값은 `thresholds.break` 를 현재 점수보다 5%p 정도 낮게 두어 회귀만 막는다(처음부터 높게 걸면 새 코드가 막힌다).
- 비용 추정: ubuntu 러너 분당 과금으로 주 1회 × 약 30분(러너는 노트북보다 느리다고 보고) ≈ 월 120~150분. 증분 실행은 변경 파일 수에 비례(보통 2~5분).
