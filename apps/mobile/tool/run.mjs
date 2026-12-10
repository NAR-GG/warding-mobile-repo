import { execSync, spawnSync } from 'node:child_process';

const [env = 'prod', ...rest] = process.argv.slice(2);
const extra = rest.filter((a) => a !== '--');
const win = process.platform === 'win32';
const localHost = process.env.LOCAL_WEB_HOST ?? 'http://localhost:3100';

const defines = [];
if (env === 'local') {
  defines.push(`--dart-define=WEBVIEW_HOST=${localHost}`);
  console.log(`▸ local — 웹뷰가 ${localHost} 를 본다`);
  try {
    await fetch(localHost, { signal: AbortSignal.timeout(2000) });
  } catch {
    console.log(`  ⚠️  ${localHost} 에 응답이 없다. 다른 터미널에서 'pnpm web:dev' 를 먼저 띄워라.`);
  }
} else if (env === 'prod') {
  console.log('▸ prod — 웹뷰가 배포된 웹을 본다');
} else {
  console.error('사용법: run.mjs [local|prod] [추가 flutter run 인자...]');
  process.exit(1);
}

if (env === 'local') {
  const port = new URL(localHost).port;
  if (port) spawnSync('adb', ['reverse', `tcp:${port}`, `tcp:${port}`], { stdio: 'ignore', shell: win });
}

const deviceArgs = [];
if (process.platform === 'darwin') {
  try {
    const devices = JSON.parse(
      execSync('xcrun simctl list devices booted -j', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
    ).devices;
    const ids = Object.values(devices).flat().map((d) => d.udid);
    if (ids.length > 0) deviceArgs.push('-d', ids[0]);
  } catch {}
}

const has = (cmd) => spawnSync(win ? 'where' : 'which', [cmd], { stdio: 'ignore' }).status === 0;
const flutter = has('fvm') ? ['fvm', 'flutter'] : has('flutter') ? ['flutter'] : null;
if (!flutter) {
  console.error('fvm 도 flutter 도 PATH 에 없다. fvm 또는 Flutter SDK 를 설치해라.');
  process.exit(1);
}

const result = spawnSync(flutter[0], [...flutter.slice(1), 'run', ...deviceArgs, ...defines, ...extra], {
  stdio: 'inherit',
  cwd: new URL('..', import.meta.url),
  shell: win,
});
process.exit(result.status ?? 1);
