import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * e2e 는 한 번에 하나만 돈다 — 웹(4300)·목 API(4200) 포트, 목 서버의 상태(쓰기 로그), 결과 폴더(`e2e/.results`)를 공유하기 때문이다.
 *
 * 두 번째 실행이 끼면 ① `reuseExistingServer` 로 첫 실행의 서버를 그대로 쓰고 테스트마다 부르는 `/__e2e/reset` 이 상대의 쓰기 로그를
 * 지우며("DELETE 기대 1 / 실제 0"), ② Playwright 가 시작하며 비우는 결과 폴더에서 첫 실행의 트레이스가 사라진다(ENOENT).
 * 둘 다 **간헐 실패**로만 보여 원인을 찾기 어렵다 — 그래서 시작할 때 막는다.
 *
 * 결과 폴더 정리보다 먼저 막아야 해서 `globalSetup` 이 아니라 **설정 로드 시점**에 부른다. 워커 프로세스는 설정을 다시 읽으므로 건너뛴다.
 * 잠금은 PID 파일이고, 죽은 프로세스의 잠금은 무시한다.
 */
const LOCK = join(tmpdir(), 'warding-web-e2e.lock');

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function acquireSingleRun(): void {
  // 워커는 부모가 잠금을 쥐고 있다. 목록만 보는 실행(`--list`)은 서버를 쓰지 않는다.
  if (process.env.TEST_WORKER_INDEX !== undefined || process.argv.includes('--list')) return;
  if (existsSync(LOCK)) {
    const pid = Number(readFileSync(LOCK, 'utf8'));
    if (Number.isInteger(pid) && pid !== process.pid && alive(pid)) {
      throw new Error(
        `다른 e2e 실행(PID ${pid})이 같은 포트를 쓰는 중이다. 끝난 뒤 다시 돌려라 — 동시에 돌면 목 서버 상태와 결과 폴더를 서로 지워 간헐 실패가 난다.`,
      );
    }
  }
  writeFileSync(LOCK, String(process.pid));
  process.on('exit', () => {
    // 내 잠금일 때만 지운다.
    if (existsSync(LOCK) && readFileSync(LOCK, 'utf8') === String(process.pid)) rmSync(LOCK);
  });
}
