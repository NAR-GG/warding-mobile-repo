# 뮤테이션 테스트 (순수 로직 모듈 한정)

테스트가 "통과"하는 것과 "동작이 바뀌면 실패"하는 것은 다르다. 소스 한 군데를 일부러 틀리게 바꾸고
(변이) 그 모듈의 테스트가 실패하는지 본다. 실패하면 **죽은 변이**(좋음), 통과하면 **생존 변이**(테스트 구멍).

## 사용법

```bash
cd apps/mobile
python3 tool/mutation/mutate.py --list                       # 변이 개수만 본다(테스트 실행 없음)
python3 tool/mutation/mutate.py -t jwt_expiry -t korean_particle --workers 1 --out /tmp/mut.json
python3 tool/mutation/mutate.py --ref HEAD --out /tmp/before.json   # 특정 커밋의 lib/test 로(변경 전 점수)
```

- 요구: Python 3.9+ (표준 라이브러리만), `flutter` (PATH). fvm 이 있으면 PATH 에 flutter 를 맞춘다.
- **Windows**: PowerShell 에서 `FLUTTER_CMD="fvm flutter"` 를 주고 돌린다(Git Bash 의 PATH 에는 fvm 이 없다).
  임시 사본에 `.fvmrc` 를 함께 복사해야 레포의 SDK 버전으로 돌고(없으면 다른 SDK 로 떨어져 모든 변이가
  `baseline-failed` 가 된다), flutter 출력은 UTF-8 로 디코딩한다(cp949 로 읽으면 스레드 예외).
- 앱이 경로 의존성(`warding_tokens`)을 쓰므로, 사본의 `pubspec.yaml` 의 `path:` 와 `.dart_tool/package_config.json` 의 상대 `rootUri` 를
  원본 기준 절대 경로로 고쳐 쓴다(고치지 않으면 임시 폴더에서 `../../packages/...` 가 풀리지 않는다).
- **작업 트리는 건드리지 않는다.** `lib/`·`test/`·`pubspec*` 를 임시 폴더로 복사한 사본에만 변이를 쓰고,
  변이마다 원본 문자열로 되돌린다. 중간에 죽어도 레포에 변이가 남지 않는다.
- `--workers N` 은 사본을 N 벌 만든다. **기본 4 지만 개발 머신이 바쁘면 `--workers 1`** 로 돌린다
  (`flutter test` 한 번이 CPU·메모리를 꽤 쓴다). 변이마다 `targets.json` 에 적은 테스트 파일만 실행한다.
- 대상·테스트 매핑·줄 범위·동치 변이 목록은 [`targets.json`](./targets.json) 에 있다.
  `max_per_target`(기본 8) 을 넘으면 시드 고정(`--seed`)으로 표본을 뽑는다. **표본은 대상별로
  `random.Random(f"{seed}:{name}")` 로 독립 추출한다** — 어떤 대상을 같이 돌리느냐에 따라 표본이 바뀌지 않는다.
  점수는 그 표본 기준이라, 표본 방식을 바꾼 2026-12-07 이전에 보고한 점수와 직접 비교되지 않는다.
- 결과: 마크다운 표(표준출력) + JSON(`--out`, 변이별 줄·원본·대체·상태).

## 변이 연산자

공백으로 둘러싸인 `< <= > >= == != && || + - * / ~/ %`, 불리언 리터럴, 정수 리터럴(±1),
`if (X)` → `if (!(X))`, `.isEmpty/.isNotEmpty`, `.first/.last`, `.isBefore/.isAfter`,
`.toUpperCase/.toLowerCase`, `.trim()` 제거, `min/max` 교체. 주석·문자열·`'''` 장문 안은 건드리지 않는다.

## 상태와 점수

| 상태 | 뜻 | 점수 |
|---|---|---|
| killed | 테스트가 실패했다 | 분자·분모 |
| survived | 테스트가 통과했다(테스트 파일이 없어도 여기) | 분모 |
| timeout | 제한 시간 초과(무한 루프 가능성) | 분자·분모(죽은 것으로 센다) |
| invalid | 컴파일 에러라 변이가 무효 | 제외 |
| equivalent | 동작이 같아 못 죽이는 변이(`targets.json` 의 `equivalent`, 근거 필수) | 제외 |

점수 = (killed + timeout) / (killed + survived + timeout).
**컴파일 에러를 "죽었다"로 세지 않는 것**이 자체 러너를 둔 이유 중 하나다(아래).

## 도구 선정 근거

| 후보 | 장점 | 한계 | 판단 |
|---|---|---|---|
| pub `mutation_test` 1.8.1 | 설치 쉬움(`dart pub global activate`), HTML 리포트, lcov 로 대상 줄 좁힘 | 설정 하나에 테스트 명령 하나(모듈마다 `flutter test <파일>` 을 다르게 줄 수 없어 설정 파일을 모듈 수만큼 만들어야 함), **작업 트리 소스를 제자리에서 고침**(중단 시 변이가 남을 위험), 컴파일 에러를 구분하지 않아 점수가 부풀 수 있음, 정규식 규칙이라 Dart 문법을 모름 | 설치는 확인(활성화 성공)했으나 이 레포의 `flutter test` 에 붙여 돌려 보지는 **않았다**. 위 한계 때문에 채택하지 않음 |
| 자체 러너(`mutate.py`) | 모듈별 테스트 매핑, 사본에만 변이(원복 보장), 컴파일 에러 분리, 동치 변이 근거 기록, 커밋 간 전/후 비교(`--ref`) | 정규식 기반이라 문법을 모른다(공백 없는 연산자·여러 줄 조건은 못 잡음), 유지 책임이 팀에 생김 | **채택.** 수백 줄 스크립트라 규칙을 팀이 읽고 고칠 수 있다 |

한계: 변이 수가 적은 모듈(연산자가 적은 코드)은 점수가 몇 개 변이에 좌우된다. 문자열·분기 제거(statement
deletion) 변이는 없다. 위젯 테스트가 섞인 모듈은 변이당 시간이 길다.

## CI 에 붙이는 제안(붙이지는 않았다)

- **PR 에서는 변경된 대상 파일만**(`git diff --name-only` ∩ `targets.json`) 돌리고 임계값(예: 80%) 미만이면 경고만 한다.
- 전체 실행은 주 1회 야간. 이 레포 기준 대상 27개 × 8변이 ≈ 215회(대상 수는 `targets.json` 항목 수로 계산한다), 변이당 `flutter test` 단일 파일(컴파일 포함 약 7~15초)이라
  **순차 약 30~55분**, 4 워커면 15분 안팎이 예상된다(추정, 노트북에서는 워커 1~2개로 제한 — 과부하 사례가 있었다)(러너 사본 첫 컴파일이 사본마다 한 번 더 든다. 실측은 보고서 참고).
- macOS 러너는 비싸므로 Linux 러너에서 돌린다(순수 Dart 모듈이라 플랫폼 무관).
