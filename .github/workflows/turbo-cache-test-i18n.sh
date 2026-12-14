#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."

ARB=packages/i18n/build/app_ko.arb
WEB=packages/i18n/build/web.ko.json
SOURCE=packages/i18n/source/messages.json
PASS=0
FAIL=0

ok()  { printf '  ✅ %s\n' "$1"; PASS=$((PASS + 1)); }
bad() { printf '  🔴 %s\n' "$1"; FAIL=$((FAIL + 1)); }

echo "turbo 캐시 ↔ i18n 생성물"

pnpm i18n:build > /dev/null 2>&1

rm -f "$ARB" "$WEB"
pnpm i18n:build > /dev/null 2>&1
if [ -f "$ARB" ] && [ -f "$WEB" ]; then
  ok "캐시 적중 상태에서 ARB·웹 메시지가 복원된다"
else
  bad "캐시 적중 후 ARB 또는 웹 메시지가 없다 — sync 가 cache:false 인지 확인"
fi

if pnpm exec turbo run build --filter=warding-i18n --dry=json 2>/dev/null | python3 -c "
import json, sys
tasks = json.load(sys.stdin)['tasks']
hit = [t for t in tasks if t['taskId'] == 'warding-i18n#build' and t['cache']['status'] == 'HIT']
sys.exit(0 if hit else 1)
"; then
  ok "i18n build 는 캐시된다"
else
  bad "i18n build 가 캐시되지 않는다 — packages/i18n/turbo.json 의 inputs/outputs 확인"
fi

cp "$SOURCE" /tmp/i18n-source.bak
trap 'cp /tmp/i18n-source.bak "$SOURCE"; pnpm i18n:build >/dev/null 2>&1 || true' EXIT

python3 - <<'PY'
import json
p = 'packages/i18n/source/messages.json'
items = json.load(open(p, encoding='utf-8'))
items.append({'scope': 'shared', 'arbKey': 'turboProbe', 'webPaths': ['turboProbe.value'], 'ko': '프로브', 'en': 'Probe', 'vi': 'Probe'})
open(p, 'w', encoding='utf-8').write(json.dumps(items, ensure_ascii=False, indent=2) + '\n')
PY
pnpm i18n:build > /dev/null 2>&1
if grep -q turboProbe "$ARB" && grep -q turboProbe "$WEB"; then
  ok "소스를 바꾸면 ARB·웹 메시지까지 반영된다"
else
  bad "소스 변경이 ARB 또는 웹 메시지에 반영되지 않았다"
fi

echo
echo "통과 $PASS · 실패 $FAIL"
[ "$FAIL" -eq 0 ]
