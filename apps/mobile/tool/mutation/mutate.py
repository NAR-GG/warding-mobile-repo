#!/usr/bin/env python3
"""Dart 순수 로직용 간이 뮤테이션 테스트 러너.

사용법과 선정 근거는 README.md 를 본다. 요약:

    cd apps/mobile
    python3 tool/mutation/mutate.py                       # targets.json 전체
    python3 tool/mutation/mutate.py -t jwt_expiry -t korean_particle
    python3 tool/mutation/mutate.py --workers 4 --out /tmp/mut-before.json

**작업 트리의 소스는 절대 고치지 않는다.** lib/test/pubspec 등을 임시 폴더(워커당 한 벌)로
복사한 뒤 그 사본에만 변이를 적용하고, 변이마다 원본 문자열로 되돌린다.
"""
from __future__ import annotations

import argparse
import json
import queue
import random
import re
import shutil
import os
import shlex
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path

MOBILE = Path(__file__).resolve().parents[2]
CONFIG = Path(__file__).with_name("targets.json")

COPY_DIRS = ["lib", "test", "assets"]
COPY_FILES = [
    "pubspec.yaml",
    "pubspec.lock",
    "analysis_options.yaml",
    "l10n.yaml",
    ".flutter-plugins-dependencies",
    ".metadata",
    ".fvmrc",
]
DART_TOOL_FILES = ["package_config.json", "package_graph.json", "version"]


# ── 변이 생성 ─────────────────────────────────────────────

@dataclass
class Mutant:
    target: str
    line: int          # 1-based
    col: int           # 0-based
    orig: str
    repl: str
    op: str
    status: str = "pending"   # killed | survived | invalid | timeout | equivalent
    reason: str = ""
    seconds: float = 0.0

    @property
    def key(self) -> str:
        return f"{self.line}:{self.op}:{self.orig}->{self.repl}"


STRING_RE = re.compile(r"""r?(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")""")

# (정규식, 대체 목록, 연산자 이름). 공백으로 둘러싸인 연산자만 본다 — 제네릭 `<T>`·`=>` 오탐 방지.
SPACED_OPS = [
    (r" <= ", [" < "], "rel"),
    (r" >= ", [" > "], "rel"),
    (r" < ", [" <= "], "rel"),
    (r" > ", [" >= "], "rel"),
    (r" == ", [" != "], "eq"),
    (r" != ", [" == "], "eq"),
    (r" && ", [" || "], "logic"),
    (r" \|\| ", [" && "], "logic"),
    (r" \+ ", [" - "], "arith"),
    (r" - ", [" + "], "arith"),
    (r" \* ", [" / "], "arith"),
    (r" / ", [" * "], "arith"),
    (r" ~/ ", [" * "], "arith"),
    (r" % ", [" * "], "arith"),
]
WORD_OPS = [
    (r"\btrue\b", ["false"], "bool"),
    (r"\bfalse\b", ["true"], "bool"),
    (r"\.isEmpty\b", [".isNotEmpty"], "member"),
    (r"\.isNotEmpty\b", [".isEmpty"], "member"),
    (r"\.first\b", [".last"], "member"),
    (r"\.last\b", [".first"], "member"),
    (r"\.isBefore\(", [".isAfter("], "member"),
    (r"\.isAfter\(", [".isBefore("], "member"),
    (r"\.toUpperCase\(\)", [".toLowerCase()"], "member"),
    (r"\.toLowerCase\(\)", [".toUpperCase()"], "member"),
    (r"\.trim\(\)", [""], "member"),
    (r"\bmax\(", ["min("], "member"),
    (r"\bmin\(", ["max("], "member"),
]
INT_RE = re.compile(r"(?<![\w.$])(\d+)(?![\w.])")
IF_RE = re.compile(r"\bif \(")


def _mask(line: str) -> str:
    """문자열 리터럴을 같은 길이의 `_` 로 가려, 문자열 안의 연산자를 건드리지 않는다."""
    return STRING_RE.sub(lambda m: m.group(0)[0] + "_" * (len(m.group(0)) - 2) + m.group(0)[-1], line)


def _code_part(masked: str) -> str:
    idx = masked.find("//")
    return masked if idx < 0 else masked[:idx]


def _balanced_close(s: str, open_idx: int) -> int:
    depth = 0
    for i in range(open_idx, len(s)):
        if s[i] == "(":
            depth += 1
        elif s[i] == ")":
            depth -= 1
            if depth == 0:
                return i
    return -1


def generate(target: str, source: str, line_ranges: list[list[int]] | None) -> list[Mutant]:
    out: list[Mutant] = []
    in_block_string = False
    for lineno, raw in enumerate(source.split("\n"), start=1):
        # ''' 여러 줄 문자열 안은 건너뛴다(이용규칙 같은 장문 상수).
        triple = raw.count("'''") + raw.count('"""')
        if in_block_string:
            if triple % 2 == 1:
                in_block_string = False
            continue
        if triple % 2 == 1:
            in_block_string = True
            continue
        stripped = raw.lstrip()
        if stripped.startswith(("//", "///", "import ", "export ", "library ", "part ", "@")):
            continue
        if line_ranges and not any(a <= lineno <= b for a, b in line_ranges):
            continue
        code = _code_part(_mask(raw))
        if not code.strip():
            continue

        for pattern, repls, op in SPACED_OPS + WORD_OPS:
            for m in re.finditer(pattern, code):
                # 선언부(`const`·타입 인자)의 오탐을 줄이기 위해 `=>` 와 겹치면 건너뛴다.
                for r in repls:
                    out.append(Mutant(target, lineno, m.start(), m.group(0), r, op))
        for m in INT_RE.finditer(code):
            n = int(m.group(1))
            out.append(Mutant(target, lineno, m.start(), m.group(1), str(n + 1), "int"))
            if n >= 1:
                out.append(Mutant(target, lineno, m.start(), m.group(1), str(n - 1), "int"))
        for m in IF_RE.finditer(code):
            open_idx = m.end() - 1
            close = _balanced_close(code, open_idx)
            if close > 0:
                # `if (X)` → `if (!(X))`: 마커로 표시하고 적용 시 치환한다.
                out.append(Mutant(target, lineno, m.start(), code[m.start() : close + 1], "NEGATE", "cond"))
    return out


def apply(source: str, m: Mutant) -> str:
    lines = source.split("\n")
    line = lines[m.line - 1]
    if m.repl == "NEGATE":
        # `if (X)` → `if (!(X))`
        head = line[: m.col]
        body = m.orig[len("if (") : -1]
        mutated = head + "if (!(" + body + "))" + line[m.col + len(m.orig) :]
    else:
        assert line[m.col : m.col + len(m.orig)] == m.orig, (m, line)
        mutated = line[: m.col] + m.repl + line[m.col + len(m.orig) :]
    lines[m.line - 1] = mutated
    return "\n".join(lines)


# ── 실행 ──────────────────────────────────────────────────

COMPILE_ERR_RE = re.compile(r"(Error:|Failed to load|Compilation failed|lib/.*\.dart:\d+:\d+: Error)")


def prepare_workdir(base: Path, idx: int, ref: str | None = None) -> Path:
    wd = base / f"w{idx}"
    if wd.exists():
        # 사용자가 지정한 --workdir 안의 기존 데이터를 지우지 않는다. 러너가 만든 사본임을 표식으로 확인한다.
        if not (wd / ".mutate-workdir").exists():
            raise SystemExit(f"{wd} 가 이미 있고 이 러너가 만든 사본이 아니다 — 지우지 않고 중단한다. 다른 --workdir 를 써라.")
        shutil.rmtree(wd)
    wd.mkdir(parents=True)
    (wd / ".mutate-workdir").write_text("mutate.py workdir\n")
    if ref:
        # 지정한 커밋의 lib/test 로 사본을 만든다(변이 전/후 비교용). 작업 트리는 읽지 않는다.
        # cwd 가 하위 폴더면 git archive 의 경로 지정은 cwd 기준이고 항목 이름도 cwd 기준이다.
        if ref.startswith("-"):
            raise SystemExit(f"--ref 는 옵션처럼 보이는 값을 받지 않는다: {ref}")
        oid = subprocess.check_output(["git", "rev-parse", "--verify", "--end-of-options", f"{ref}^{{tree}}"], cwd=MOBILE, text=True, encoding="utf-8").strip()
        arc = subprocess.Popen(["git", "archive", oid, "--", "lib", "test"], cwd=MOBILE, stdout=subprocess.PIPE)
        subprocess.check_call(["tar", "-x", "-C", str(wd)], stdin=arc.stdout)
        if arc.wait() != 0:
            raise SystemExit("git archive 실패")
        shutil.copytree(MOBILE / "assets", wd / "assets")
    else:
        for d in COPY_DIRS:
            if (MOBILE / d).exists():
                shutil.copytree(MOBILE / d, wd / d)
    for f in COPY_FILES:
        if (MOBILE / f).exists():
            shutil.copy2(MOBILE / f, wd / f)
    (wd / ".dart_tool").mkdir()
    for f in DART_TOOL_FILES:
        if (MOBILE / ".dart_tool" / f).exists():
            shutil.copy2(MOBILE / ".dart_tool" / f, wd / ".dart_tool" / f)
    absolutize_local_packages(wd)
    absolutize_l10n_dir(wd)
    return wd


def absolutize_l10n_dir(wd: Path) -> None:
    config = wd / "l10n.yaml"
    if config.exists():
        text = config.read_text(encoding="utf-8")
        text = re.sub(
            r"(?m)^(arb-dir:\s*)(\.[^\s#]*)\s*$",
            lambda m: m.group(1) + (MOBILE / m.group(2)).resolve().as_posix(),
            text,
        )
        config.write_text(text, encoding="utf-8")


def absolutize_local_packages(wd: Path) -> None:
    pubspec = wd / "pubspec.yaml"
    if pubspec.exists():
        text = pubspec.read_text(encoding="utf-8")
        text = re.sub(
            r"(?m)^(\s+path:\s*)(\.[^\s#]*)\s*$",
            lambda m: m.group(1) + (MOBILE / m.group(2)).resolve().as_posix(),
            text,
        )
        pubspec.write_text(text, encoding="utf-8")
    config = wd / ".dart_tool" / "package_config.json"
    if config.exists():
        data = json.loads(config.read_text(encoding="utf-8"))
        for pkg in data["packages"]:
            uri = pkg["rootUri"]
            if uri != "../" and "://" not in uri and not uri.startswith("file:"):
                pkg["rootUri"] = (MOBILE / ".dart_tool" / uri).resolve().as_uri()
        config.write_text(json.dumps(data, indent=2), encoding="utf-8")


def flutter_cmd() -> list[str]:
    parts = shlex.split(os.environ.get("FLUTTER_CMD", "flutter"))
    return [shutil.which(parts[0]) or parts[0], *parts[1:]]


def run_tests(wd: Path, tests: list[str], timeout: int) -> tuple[str, str]:
    """(status, tail). status: pass | fail | invalid | timeout"""
    try:
        p = subprocess.run(
            [*flutter_cmd(), "test", "--no-pub", *tests],
            cwd=wd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        return "timeout", ""
    text = (p.stdout or "") + (p.stderr or "")
    if p.returncode == 0:
        return "pass", ""
    # 컴파일 에러는 "변이가 무효" 다 — 점수에서 뺀다. 테스트 실패와 구분한다.
    if COMPILE_ERR_RE.search(text) and "Some tests failed" not in text:
        return "invalid", text[-300:]
    return "fail", text[-300:]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("-t", "--target", action="append", help="targets.json 의 name (여러 번 가능)")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--out", type=Path, default=Path("mutation-result.json"))
    ap.add_argument("--workdir", type=Path, default=None, help="사본을 만들 폴더(기본: 임시 폴더)")
    ap.add_argument("--timeout", type=int, default=240, help="변이 하나의 테스트 제한 시간(초)")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--list", action="store_true", help="변이 개수만 출력")
    ap.add_argument("--ref", default=None, help="이 git 커밋의 lib/test 로 돌린다(예: HEAD — 변경 전 점수)")
    args = ap.parse_args()

    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    targets = [t for t in cfg["targets"] if not args.target or t["name"] in args.target]
    if not targets:
        print("대상이 없다", file=sys.stderr)
        return 2

    all_mutants: dict[str, list[Mutant]] = {}
    sources: dict[str, str] = {}
    for t in targets:
        if args.ref:
            rel = MOBILE.relative_to(Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], cwd=MOBILE, text=True, encoding="utf-8").strip()))
            src = subprocess.check_output(["git", "show", f"{args.ref}:{rel}/{t['source']}"], cwd=MOBILE, text=True, encoding="utf-8")
        else:
            src = (MOBILE / t["source"]).read_text(encoding="utf-8")
        sources[t["name"]] = src
        ms = generate(t["name"], src, t.get("lines"))
        # 같은 (줄, 원본, 대체) 중복 제거
        seen, uniq = set(), []
        for m in ms:
            k = (m.line, m.col, m.orig, m.repl)
            if k not in seen:
                seen.add(k)
                uniq.append(m)
        cap = t.get("max", cfg.get("max_per_target", 40))
        if len(uniq) > cap:
            uniq = sorted(random.Random(f"{args.seed}:{t['name']}").sample(uniq, cap), key=lambda m: (m.line, m.col))
        for m in uniq:
            for eq in t.get("equivalent", []):
                if eq["line"] == m.line and eq["from"].strip() == m.orig.strip() and eq["to"].strip() == m.repl.strip():
                    m.status, m.reason = "equivalent", eq["reason"]
        all_mutants[t["name"]] = uniq
        print(f"{t['name']}: 변이 {len(uniq)}개", flush=True)
    if args.list:
        return 0

    base = args.workdir or Path(tempfile.mkdtemp(prefix="mut-"))
    base.mkdir(parents=True, exist_ok=True)
    jobs: "queue.Queue[tuple[dict, Mutant]]" = queue.Queue()
    for t in targets:
        for m in all_mutants[t["name"]]:
            if m.status == "pending":
                jobs.put((t, m))

    # 대상별 기준선(변이 없이 통과해야 한다) — 한 번만 확인.
    baseline: dict[str, str] = {}
    lock = threading.Lock()
    done = [0]
    total = jobs.qsize()

    def worker(idx: int) -> None:
        wd = prepare_workdir(base, idx, args.ref)
        while True:
            try:
                t, m = jobs.get_nowait()
            except queue.Empty:
                return
            name = t["name"]
            with lock:
                need_base = name not in baseline
                if need_base:
                    baseline[name] = "running"
            if need_base:
                existing = [x for x in t["tests"] if (wd / x).exists()]
                if not existing:
                    st, tail = "no-tests", ""
                else:
                    st, tail = run_tests(wd, existing, args.timeout * 2)
                with lock:
                    baseline[name] = st
                if st not in ("pass", "no-tests"):
                    print(f"[기준선 실패] {name}: {st} {tail}", flush=True)
            else:
                # 다른 워커가 기준선을 확인하는 중이면 잠깐 기다린다.
                while True:
                    with lock:
                        b = baseline[name]
                    if b != "running":
                        break
                    time.sleep(1)
            if baseline[name] == "no-tests":
                m.status, m.reason = "survived", "no-tests"
                continue
            if baseline[name] != "pass":
                m.status, m.reason = "invalid", "baseline-failed"
                continue
            src_file = (wd / t["source"]).resolve()
            if wd.resolve() not in src_file.parents:
                raise SystemExit(f"targets.json 의 source 가 작업 사본 밖을 가리킨다: {t['source']}")
            original = sources[name]
            t0 = time.time()
            try:
                src_file.write_text(apply(original, m), encoding="utf-8")
                st, tail = run_tests(wd, [x for x in t["tests"] if (wd / x).exists()], args.timeout)
            finally:
                src_file.write_text(original, encoding="utf-8")
            m.seconds = round(time.time() - t0, 1)
            m.status = {"pass": "survived", "fail": "killed", "invalid": "invalid", "timeout": "timeout"}[st]
            with lock:
                done[0] += 1
                print(f"[{done[0]}/{total}] {name} L{m.line} {m.orig.strip()!r}->{m.repl.strip()!r}: {m.status} ({m.seconds}s)", flush=True)

    threads = [threading.Thread(target=worker, args=(i,)) for i in range(args.workers)]
    for th in threads:
        th.start()
    for th in threads:
        th.join()

    # 결과 정리
    result = {"targets": {}, "baseline": baseline}
    for t in targets:
        ms = all_mutants[t["name"]]
        c = {s: sum(1 for m in ms if m.status == s) for s in ["killed", "survived", "timeout", "invalid", "equivalent"]}
        valid = c["killed"] + c["survived"] + c["timeout"]
        score = round(100 * (c["killed"] + c["timeout"]) / valid, 1) if valid else None
        result["targets"][t["name"]] = {
            "source": t["source"],
            "counts": c,
            "score": score,
            "mutants": [asdict(m) for m in ms],
        }
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")

    print("\n| 대상 | 변이 | 죽음 | 생존 | 시간초과 | 무효 | 동치 | 점수 |")
    print("|---|---|---|---|---|---|---|---|")
    for name, r in result["targets"].items():
        c = r["counts"]
        n = sum(c.values())
        print(f"| {name} | {n} | {c['killed']} | {c['survived']} | {c['timeout']} | {c['invalid']} | {c['equivalent']} | {r['score']}% |")
    if not args.workdir:
        shutil.rmtree(base, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
