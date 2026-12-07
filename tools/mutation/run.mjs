#!/usr/bin/env node
// 뮤테이션 테스트 실행기 — `pnpm test:mutation [api|web|all]`.
//
// 왜 래퍼가 있나: pnpm 은 의존성을 엄격하게 격리해서 Stryker 코어가 `typescript-checker`
// 플러그인을 이름으로 못 찾는다. 루트 node_modules 에서 플러그인의 절대 경로를 풀어
// 설정에 넣어 준다. 설정(`api.json`·`web.json`)은 사람이 읽는 부분만 남긴다.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const require = createRequire(join(root, 'package.json'));
const strykerBin = join(root, 'node_modules/@stryker-mutator/core/bin/stryker.js');
// ESM 패키지라 디렉터리가 아니라 진입 파일로 풀어야 한다.
const checkerPlugin = require.resolve('@stryker-mutator/typescript-checker');

const TARGETS = { api: 'packages/api', web: 'apps/web' };
const arg = process.argv[2] ?? 'all';
const names = arg === 'all' ? Object.keys(TARGETS) : [arg];
if (names.some((n) => !(n in TARGETS))) {
  console.error(`알 수 없는 대상: ${arg} (api | web | all)`);
  process.exit(2);
}
// 나머지 인자(예: --mutate 'src/x.ts')는 Stryker 로 그대로 넘긴다.
const extra = process.argv.slice(3).filter((a, i) => !(i === 0 && a === '--'));

// 설정 한 벌 = Stryker 실행 한 번. `groups` 가 있으면 그룹마다 따로 돈다 —
// 커맨드 러너는 변이마다 테스트 명령 전체를 다시 돌리므로(테스트별 커버리지가 없다),
// 그룹마다 "그 파일의 테스트만" 돌려 변이당 시간을 줄인다.
const jobs = (name) => {
  const { groups, ...base } = JSON.parse(readFileSync(join(here, `${name}.json`), 'utf8'));
  if (!groups) return [{ id: name, cfg: base }];
  return groups.map((g) => {
    const { name: gname, tests, mutate } = g;
    const command = `node ./node_modules/tsx/dist/cli.mjs --test ${tests.map((t) => `"${t}"`).join(' ')}`;
    return { id: `${name}-${gname}`, cfg: { ...base, mutate, commandRunner: { command } } };
  });
};

const only = process.env.MUTATION_GROUP; // 예: MUTATION_GROUP=schedule — 한 그룹만
// 노트북 보호: 한 번에 Stryker 하나, 동시 작업자 2 이하. 변이마다 `tsx --test` 프로세스가
// 새로 뜨므로 concurrency 4 + 동시 실행 둘이면 node 가 수십 개가 되어 맥이 멈춘다(실측: load 230+).
// 올리려면 `MUTATION_CONCURRENCY=4` (CI·전용 머신에서만).
const concurrency = Math.min(Number(process.env.MUTATION_CONCURRENCY ?? 2) || 2, 8);
// 동시에 두 번 돌리지 못하게 잠금 파일을 둔다(살아 있는 PID 가 쥐고 있으면 거부).
const lock = join(root, 'reports/mutation/.lock');
mkdirSync(dirname(lock), { recursive: true });
// 배타적 생성('wx')으로 잠근다 — 확인(existsSync)과 쓰기를 따로 하면 동시에 시작한 두 프로세스가 둘 다 통과한다.
function acquireLock() {
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
    return;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
  // 이미 있다: 쥔 프로세스가 살아 있으면 거부하고, 죽은 PID 의 낡은 잠금이면 치우고 다시 한 번만 시도한다.
  const pid = Number(readFileSync(lock, 'utf8'));
  let alive = false;
  try {
    process.kill(pid, 0);
    alive = pid !== process.pid;
  } catch {}
  if (alive) {
    console.error(`이미 뮤테이션 테스트가 실행 중입니다(PID ${pid}). 끝난 뒤 다시 실행하세요.`);
    process.exit(3);
  }
  rmSync(lock, { force: true });
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
  } catch {
    console.error('잠금을 얻지 못했습니다(동시에 시작한 다른 실행이 먼저 잡았습니다).');
    process.exit(3);
  }
}
acquireLock();
// 종료할 때는 내가 쥔 잠금일 때만 지운다 — 거부당한 프로세스가 남의 잠금을 지우면 안 된다.
process.on('exit', () => {
  try {
    if (Number(readFileSync(lock, 'utf8')) === process.pid) rmSync(lock, { force: true });
  } catch {}
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));

let failed = false;
for (const name of names) {
  for (const { id, cfg } of jobs(name)) {
    if (only && !id.endsWith(`-${only}`) && id !== only) continue;
    cfg.plugins = [checkerPlugin];
    cfg.concurrency = concurrency;
    cfg.reporters = ['clear-text', 'json'];
    cfg.tempDirName = `.stryker-tmp-${id}`;
    cfg.cleanTempDir = true;
    const outDir = join(root, 'reports/mutation');
    mkdirSync(outDir, { recursive: true });
    cfg.jsonReporter = { fileName: join(outDir, `${id}.json`) };
    const tmpCfg = join(outDir, `.${id}.resolved.json`);
    writeFileSync(tmpCfg, JSON.stringify(cfg, null, 2));
    console.log(`\n▶ 뮤테이션 테스트: ${id} (${TARGETS[name]})`);
    const r = spawnSync(process.execPath, [strykerBin, 'run', tmpCfg, ...extra], { cwd: join(root, TARGETS[name]), stdio: 'inherit' });
    if (r.status !== 0) failed = true;
  }
}
process.exit(failed ? 1 : 0);
