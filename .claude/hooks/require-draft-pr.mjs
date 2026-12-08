let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let command = '';
  try {
    command = JSON.parse(input).tool_input?.command ?? '';
  } catch {
    process.exit(0);
  }
  const createsPr = /\bgh\s+pr\s+create\b/.test(command);
  const isDraft = /\s(--draft|-d)(\s|=|$)/.test(command);
  if (createsPr && !isDraft) {
    console.error('PR 은 draft 로 만든다. `gh pr create --draft ...` 로 올리고, 작업이 끝나면 `gh pr ready <번호>` 로 전환한다(웹 e2e 는 ready 부터 돈다).');
    process.exit(2);
  }
});
