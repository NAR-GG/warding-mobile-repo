import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FEATURE_CODE = [
  'apps/web/src/_pages/',
  'apps/web/src/widgets/',
  'apps/web/app/',
  'apps/mobile/lib/features/',
];
const NOT_BEHAVIOR = /(\.test\.[jt]sx?|\.spec\.[jt]sx?|\.css|\.md|\.snap)$|(^|\/)(e2e|test|__tests__)\//;
const DOCS_DIR = 'wiki/features/';
const SKIP = /\[docs-skip:\s*[^\]\s][^\]]{2,}\]/;

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n')
    .filter(Boolean);
}

function areaOf(file) {
  const page = file.match(/^apps\/web\/src\/(_pages|widgets)\/([^/]+)\//);
  if (page) return `${page[1]}/${page[2]}`;
  const route = file.match(/^apps\/web\/app\/([^/]+)\//);
  if (route) return `app/${route[1]}`;
  const feature = file.match(/^apps\/mobile\/lib\/features\/([^/]+)\//);
  if (feature) return `features/${feature[1]}`;
  return file;
}

function relatedDocs(root, areas) {
  const dir = join(root, DOCS_DIR);
  const docs = readdirSync(dir).filter((name) => name.endsWith('.md') && name !== 'index.md');
  const found = new Set();
  for (const name of docs) {
    const body = readFileSync(join(dir, name), 'utf8');
    if (areas.some((area) => body.includes(area.split('/')[1]) && body.includes(area.split('/')[0]))) {
      found.add(`wiki/features/${name}`);
    }
  }
  return [...found].slice(0, 6);
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  try {
    const payload = JSON.parse(input);
    const command = payload.tool_input?.command ?? '';
    if (!/\bgit\s+(?:(?:-[cC]\s+\S+|--[\w-]+(?:=\S+)?|-[a-zA-Z])\s+)*commit\b/.test(command)) process.exit(0);
    if (SKIP.test(command)) process.exit(0);

    const cwd = payload.cwd ?? process.cwd();
    const root = git(cwd, ['rev-parse', '--show-toplevel'])[0];
    const stageAll = /\s(-[a-zA-Z]*a[a-zA-Z]*|--all)(\s|$)/.test(command) || /\bgit\s+add\b/.test(command);
    const files = stageAll
      ? [...git(root, ['diff', 'HEAD', '--name-only']), ...git(root, ['ls-files', '--others', '--exclude-standard'])]
      : git(root, ['diff', '--cached', '--name-only']);

    const code = files.filter((file) => FEATURE_CODE.some((prefix) => file.startsWith(prefix)) && !NOT_BEHAVIOR.test(file));
    if (code.length === 0) process.exit(0);
    if (files.some((file) => file.startsWith(DOCS_DIR) && !file.endsWith('/index.md'))) process.exit(0);

    const areas = [...new Set(code.map(areaOf))].slice(0, 6);
    const docs = relatedDocs(root, areas);
    console.error(
      [
        '기능 코드가 바뀌었는데 wiki/features 문서가 함께 커밋되지 않았다.',
        `바뀐 영역: ${areas.join(', ')}`,
        docs.length > 0 ? `관련 문서 후보: ${docs.join(', ')}` : '관련 문서를 찾지 못했다. 새 기능이면 wiki/features 에 문서를 만든다.',
        '해당 문서의 "# 사용자 안내" 를 지금 코드에 맞게 고치고(화면·버튼 이름은 messages.json 의 실제 문구, 로그인 조건 포함) 함께 커밋한다.',
        '사용자에게 보이는 동작이 바뀌지 않는 변경(리팩터링 등)이면 커밋 메시지에 `[docs-skip: 이유]` 를 넣는다.',
      ].join('\n'),
    );
    process.exit(2);
  } catch {
    process.exit(0);
  }
});
