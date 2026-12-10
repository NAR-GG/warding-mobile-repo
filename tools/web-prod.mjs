import { execSync, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const PORT = 3100;
const win = process.platform === 'win32';

function holders() {
  try {
    if (win) {
      const out = execSync(`netstat -ano -p tcp`, { encoding: 'utf8' });
      const pids = out
        .split(/\r?\n/)
        .filter((l) => l.includes('LISTENING') && new RegExp(`:${PORT}\\s`).test(l))
        .map((l) => l.trim().split(/\s+/).pop());
      return [...new Set(pids)];
    }
    return execSync(`lsof -ti:${PORT}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .filter(Boolean);
  } catch {
    return [];
  }
}

function kill(pid) {
  try {
    execSync(win ? `taskkill /PID ${pid} /F` : `kill -9 ${pid}`, { stdio: 'ignore' });
  } catch {}
}

const pids = holders();
if (pids.length > 0) {
  console.log(`▸ 포트 ${PORT} 이 이미 사용 중입니다. (pid ${pids.join(', ')})`);
  let answer = '';
  if (process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    answer = await rl.question('   종료하고 계속할까요? [y/N] ');
    rl.close();
  } else {
    console.log('   (대화형 입력이 아니라 묻지 않습니다)');
  }
  if (!/^y/i.test(answer)) {
    console.log('\n   그대로 두려면 이미 떠 있는 서버를 쓰면 됩니다.');
    process.exit(1);
  }
  pids.forEach(kill);
  await new Promise((r) => setTimeout(r, 1000));
}

const pnpm = win ? 'pnpm.cmd' : 'pnpm';
const run = (args) => spawnSync(pnpm, args, { stdio: 'inherit', shell: win });

console.log('▸ 빌드 중…');
if (run(['web:build']).status !== 0) process.exit(1);

console.log(`▸ 프로덕션 서버 시작 (http://localhost:${PORT})`);
process.exit(run(['--filter', 'warding-web', 'exec', 'next', 'start', '-p', String(PORT)]).status ?? 1);
