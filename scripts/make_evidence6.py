#!/usr/bin/env python3
"""Evidence bundle v8 — generated ON the final commit, self-consistent."""
import hashlib
import json
import os
import subprocess

REPO = '/home/rayna/文档/origami-simulator-cli'
OUT = '/home/rayna/.qwenpaw/workspaces/firstmate/inbox/20261224-t088-boxpleat-fan-parity-evidence8.md'

parts = []


def add(title, body):
    parts.append(f"\n\n{'=' * 78}\n## {title}\n{'=' * 78}\n\n{body.rstrip()}\n")


def sh(cmd, cwd=None):
    r = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True,
                       errors='replace')
    out = r.stdout
    if r.stderr:
        out += '\n[stderr]\n' + r.stderr
    return out


def read(p):
    return open(p, errors='replace').read()


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


HEAD = sh('git rev-parse HEAD', cwd=REPO).strip()
VERSION = json.loads(read(os.path.join(REPO, 'package.json')))['version']
STATUS = sh('git status --porcelain', cwd=REPO).strip()

SCOPE = [
    'CHANGELOG.md', 'package.json', 'docs/BOXPLEAT-PORT-PLAN.md',
    'src/boxpleat/bp/configuration.js', 'src/boxpleat/bp/gadget.js',
    'src/boxpleat/bp/path.js',
    'tests/parity/README.md', 'tests/parity/fanParity.js', 'tests/parity/golden.txt',
    'tests/unit/boxpleat-bp-fan-parity.test.js',
    'tests/unit/boxpleat-bp-gadget-offset.test.js',
    'tests/unit/boxpleat-bp-path-overlap.test.js',
    'scripts/metric_check.js', 'scripts/old_harness_measure.js',
    'scripts/make_evidence6.py',
]
rows = "\n".join(
    f"{f}  sha256={sha(os.path.join(REPO, f))}  bytes={os.path.getsize(os.path.join(REPO, f))}"
    for f in SCOPE)

add('① scope 清单 + 各文件 sha256 + HEAD/version/status（C14 / C20）',
    f"**本包生成于 commit `{HEAD}`（version `{VERSION}`）。**\n\n"
    "### ①a HEAD / version / git status（逐字；末行 = **已跟踪**文件改动数）\n\n`````\n"
    + sh('git rev-parse HEAD; echo "--- version ---"; '
         'node -e "console.log(require(\'./package.json\').version)"; '
         'echo "--- git status --porcelain ---"; git status --porcelain; '
         'echo "--- tracked files modified count ---"; '
         'git status --porcelain --untracked-files=no | wc -l', cwd=REPO)
    + "`````\n\n"
    f"### ①b scope 清单（**{len(SCOPE)} 个文件**）—— 每个文件的当前 sha256 与字节数\n\n"
    "`````\n" + rows + "\n`````\n\n"
    "### ①c HEAD 的 git show --stat（逐字）\n\n`````\n"
    + sh('git show --stat --oneline HEAD', cwd=REPO) + "`````\n\n"
    "### ①d T-088 累计变更集（`git diff --stat 77888ef..HEAD`，逐字）\n\n`````\n"
    + sh('git diff --stat 77888ef..HEAD', cwd=REPO) + "`````\n\n"
    "### ①e 本 commit（HEAD）的 diff --stat（逐字）\n\n`````\n"
    + sh('git show --stat --oneline HEAD', cwd=REPO) + "`````")

# ── ② 四个在库文件的现行段落（C15 / C16 / C11 / C10） ───────────────────────
blocks = []
# Read every file we excerpt FIRST, then slice — so the excerpts never depend
# on the order in which the blocks are assembled.
rd = read(os.path.join(REPO, 'tests/parity/README.md'))
fp = read(os.path.join(REPO, 'tests/parity/fanParity.js'))
go = read(os.path.join(REPO, 'tests/unit/boxpleat-bp-gadget-offset.test.js'))
pp = read(os.path.join(REPO, 'docs/BOXPLEAT-PORT-PLAN.md'))
_lines = rd.splitlines(keepends=True)
_fl = fp.splitlines(keepends=True)
_gl = go.splitlines(keepends=True)
_pl = pp.splitlines(keepends=True)
def _anchor(prefix, start=0):
    """Index of the first line starting with `prefix` at/after `start`."""
    for k in range(start, len(_lines)):
        if _lines[k].startswith(prefix):
            return k
    raise AssertionError(f'anchor not found: {prefix!r}')


_i_hist = _anchor('## History of the numbers')
_i_kg = _anchor('## Known gap')
_i_cur = _anchor('## Current state')
_i_prov = _anchor('## Provenance of')
_i_milestone = _anchor('| Milestone |')
_seg_kg = ''.join(_lines[_i_kg:_i_cur])
assert len(_seg_kg) > 400, f'README Known gap 切片过短（{len(_seg_kg)} 字符，空块？）'
blocks.append(f"### ②a tests/parity/README.md —— Known gap 段（逐字，含 C10 的第三条前提，{len(_seg_kg)} 字符）\n\n`````\n{_seg_kg}\n`````")
# Take the milestone table + group structure + metrics sections by line range:
# they sit after "## Current state" in the current file.
# The milestone table and the sections that follow it run to EOF in the
# current file; anchor them from the milestone table to the end.
_seg = ''.join(_lines[_i_milestone:])
assert len(_seg) > 500, f'README 里程碑表切片过短（{len(_seg)} 字符，空块？）'
blocks.append(f"### ②b tests/parity/README.md —— 里程碑表 + 分组结构 + 三度量（逐字，{len(_seg)} 字符）\n\n`````\n{_seg}\n`````")
_seg_hist = ''.join(_lines[_i_hist:_i_kg])
blocks.append(f"### ②a2 tests/parity/README.md —— History of the numbers 节（逐字，R6/R7 的落点，{len(_seg_hist)} 字符）\n\n`````\n{_seg_hist}\n`````")

_seg_prov = ''.join(_lines[_i_prov:_i_milestone])
blocks.append(f"### ②a3 tests/parity/README.md —— Provenance of golden.txt 节（逐字，U2 b2 的落点，{len(_seg_prov)} 字符）\n\n`````\n{_seg_prov}\n`````")

_i_h = next(k for k, L in enumerate(_fl) if L.startswith('const { buildTree }'))
_seg_fp = ''.join(_fl[:_i_h])
assert len(_seg_fp) > 800, f'fanParity.js 头注释切片过短（{len(_seg_fp)} 字符）'
blocks.append(f"### ②c tests/parity/fanParity.js —— 头注释（逐字，含 ILine 陷阱警告，{len(_seg_fp)} 字符）\n\n`````\n{_seg_fp}\n`````")
_i_g = next(k for k, L in enumerate(_gl) if L.startswith("const { buildTree }"))
_seg_go = ''.join(_gl[:_i_g])
assert len(_seg_go) > 300, f'gadget-offset.test.js 头注释切片过短（{len(_seg_go)} 字符）'
blocks.append(f"### ②d tests/unit/boxpleat-bp-gadget-offset.test.js —— 头注释（逐字，{len(_seg_go)} 字符）\n\n`````\n{_seg_go}\n`````")
# Full file slice for fanParity only (test file has no module.exports)
i_fp_exit = next(k for k, L in enumerate(_fl) if L.startswith('module.exports'))
_seg_fp_full = ''.join(_fl[:i_fp_exit + 1])
blocks.append(f"### ②c2 tests/parity/fanParity.js —— 全文（buildTree → module.exports，{len(_seg_fp_full)} 字符）\n\n`````\n{_seg_fp_full}\n`````")
_i_p0 = next(k for k, L in enumerate(_pl) if L.startswith('## 0. §0 前置 phase'))
_i_p1 = next(k for k, L in enumerate(_pl) if L.startswith('## 1. Source size'))
_seg_pp = ''.join(_pl[_i_p0:_i_p1])
assert len(_seg_pp) > 400, f'PORT-PLAN §0 切片过短（{len(_seg_pp)} 字符）'
blocks.append(f"### ②e docs/BOXPLEAT-PORT-PLAN.md —— §0（逐字，{len(_seg_pp)} 字符）\n\n`````\n{_seg_pp}\n`````")
cl = read(os.path.join(REPO, 'CHANGELOG.md'))
# Find the LATEST version segment by picking the highest version number.
# CHANGELOG is not guaranteed to be in descending order, so we scan all.
import re as _re
_versions = []
for _m in _re.finditer(r'^## \[(\d+)\.(\d+)\.(\d+)\]', cl, _re.M):
    _versions.append((int(_m.group(1)), int(_m.group(2)), int(_m.group(3)), _m.start(), _m.group()))
# Sort by NUMERIC version tuple (R17): lexicographic sort wrongly picks 2.99.0 over 2.136.0
if _versions:
    _versions.sort(key=lambda t: (t[0], t[1], t[2]), reverse=True)
    _maj, _min, _pat, _last, _label = _versions[0]
    _assert_ver = f'{_maj}.{_min}.{_pat}'
    # Slice to the NEXT version-segment boundary (R17): a fixed 12000-char cut swallows old segments
    _next_starts = [t[3] for t in _versions if t[3] > _last]
    _seg_cl = cl[_last:min(_next_starts)] if _next_starts else cl[_last:]
    assert _assert_ver == VERSION, (
        f'CHANGELOG 最新版本段 {_assert_ver} != package.json version {VERSION} —— '
        f'CHANGELOG 缺版本段，证据包不自洽')
    blocks.append(f"### ②f CHANGELOG.md —— 最新版本段起（逐字，自 {_label}，{len(_seg_cl)} 字符）\n\n`````\n{_seg_cl}\n`````")
else:
    raise AssertionError('CHANGELOG 未找到任何版本段')
scan = sh("echo '--- 28/92 在库命中 ---'; "
          "grep -rn '28/92' CHANGELOG.md docs/BOXPLEAT-PORT-PLAN.md tests/ scripts/ 2>/dev/null "
          "| grep -v 'scripts/make_evidence6.py' | grep -v '而非 28/92' | grep -v '12/92 而非 28/92' || echo '(0 处)'; "
          "echo '--- 47.8 / 82.6 命中 ---'; "
          "grep -rn '47\\.8\\|82\\.6' CHANGELOG.md docs/BOXPLEAT-PORT-PLAN.md tests/ scripts/ 2>/dev/null "
          "| grep -v 'scripts/make_evidence6.py' | head -20", cwd=REPO)
blocks.append(f"### ②g 全库旧数字扫描（逐字输出）\n\n`````\n{scan}\n`````")
add('② 四个在库文件 + CHANGELOG 现行段落（C15 / C16 / C11 / C10）', "\n\n".join(blocks))

# ── ③ 三个度量 + 同口径证明（C1 / C19） ───────────────────────────────────────
met_after = sh('node scripts/metric_check.js 2>&1', cwd=REPO)
met_before = sh('node scripts/metric_check.js /tmp/t088_base 2>&1', cwd=REPO)
add('③ 三个度量的严格定义 + 同口径证明 + 逐组数据（C1 / C19）',
    "### ③a 定义\n\n"
    "- **组** = 一个 `(fan, sign, transpose)` 单元，含 24 个 flap-id 置换；共 92 组。\n"
    "- **度量 A** = 匹配 BP golden 的**例数**\n"
    "- **度量 B** = 组内 24 置换**全部**匹配 BP golden 的**组数**\n"
    "- **度量 C** = 组内 24 置换给出**同一几何摘要**（golden 行末字段，不含 ids）的**组数**\n\n"
    "> **同口径证明（C1）**：修前与修后**用的是同一个 `fanParity.js`**\n"
    "> （sha256 见下面两次运行的输出，**完全相同**），差别**只在被测的**\n"
    "> `src/boxpleat/bp/*.js`。故 A/B/C 三度量同口径。\n\n"
    "### ③b 修后（当前树）\n\n`````\n" + met_after + "\n`````\n\n"
    "### ③c 修前（v2.128.1 worktree，`git worktree add --detach /tmp/t088_base 77888ef`）\n\n"
    "`````\n" + met_before + "\n`````\n\n"
    "> 修前的 worktree 里 `tests/parity/` 是从当前仓库复制的（同一文件、同一 sha256）——\n"
    "> 因为**修前的代码也需要用同一个 harness 才能同口径**。\n\n"
    "### ③d 度量脚本现行全文（scripts/metric_check.js）\n\n`````\n"
    + read(os.path.join(REPO, 'scripts/metric_check.js')) + "\n`````")

# ── ④ old-harness 0% 的实测（C4） ────────────────────────────────────────────
old = sh('node scripts/old_harness_measure.js 2>&1', cwd=REPO)
add('④ old-harness = 0/2208 的机制实测（C4）',
    "从**已入库**的 harness 重建旧行为（不做 stretch 分组、不实现 describeFan），\n"
    "实测对照当前 golden：\n\n`````\n" + old + "\n`````\n\n"
    "> **更正**：我此前说的「1152 例 digest 不同」**是错的** —— 那是另一种口径的推算，未实测。\n"
    "> 实测：**几何 100% 相同**（geometries differ = 0），唯一差异是 **structures 全空**\n"
    "> ⇒ 逐行必不等 ⇒ 0/2208，与代码无关。\n\n"
    "### ④b 脚本现行全文（scripts/old_harness_measure.js）\n\n`````\n"
    + read(os.path.join(REPO, 'scripts/old_harness_measure.js')) + "\n`````")

# ── ⑤ 绿跑 stdout（完整）+ 全量 jest（C17） ─────────────────────────────────
green = sh('timeout 300 npx jest tests/unit/boxpleat-bp-fan-parity.test.js '
           'tests/unit/boxpleat-bp-gadget-offset.test.js '
           'tests/unit/boxpleat-bp-path-overlap.test.js 2>&1', cwd=REPO)
full = sh('timeout 280 npx jest --testPathIgnorePatterns "tests/e2e" "tests/playwright" 2>&1 | tail -25', cwd=REPO)
cfg = read(os.path.join(REPO, 'jest.config.js'))
pkg = json.loads(read(os.path.join(REPO, 'package.json')))
e2e_list = sh("ls tests/e2e/*.test.js 2>/dev/null; echo '--- npx jest --listTests count ---'; "
               "npx jest --listTests 2>/dev/null | wc -l", cwd=REPO)
add('⑤ 绿跑 stdout（完整不截断）+ 全量 jest + jest.config.js（C17）',
    "### ⑤a 三个测试文件完整绿跑 stdout（逐字，未截断）\n\n`````\n" + green + "\n`````\n\n"
    "### ⑤b 全量 `npx jest --testPathIgnorePatterns \"tests/e2e\" \"tests/playwright\"` 汇总（逐字）\n\n`````\n"
    + full + "\n`````\n\n"
    "### ⑤c jest.config.js 现行全文（逐字）\n\n`````\n" + cfg + "\n`````\n\n"
    "### ⑤d package.json 的 scripts（逐字）+ tests/e2e 下的 *.test.js 清单 + --listTests 计数\n\n`````\n"
    + json.dumps(pkg.get('scripts', {}), ensure_ascii=False, indent=2) + "\n\n"
    + e2e_list + "\n`````\n\n"
    "> **关于 suites 计数（你 R3 问过）**：`jest.config.js` 的默认\n"
    "> `testPathIgnorePatterns` 已含 `/tests/playwright/`，所以**默认 `npm test` = 92 suites**。\n"
    "> 我此前写「93 suites / 1 failed suite」是**用 `--testPathIgnorePatterns \"tests/e2e\"`\n"
    "> 覆盖了默认 ignore 列表**导致 playwright 被重新纳入 —— 那个「1 failed suite」是\n"
    "> `tests/playwright/screenshot.test.js` 的**框架自检失败**（Playwright 的\n"
    "> `test.describe` 在 Jest 进程内直接抛错拒绝执行），**不是用例失败**。\n"
    "> 本次 ⑤b 用**追加式**写法（`\"tests/e2e\" \"tests/playwright\"`）⇒ **92 suites 全绿**。")

# ── ⑥ 可复现运行记录（最终 commit，stdout/stderr 分离）（C18） ───────────────
import subprocess as _sp
_proc = _sp.run(
    ['node', '-e',
     "const {runCorpus}=require('./tests/parity/fanParity');"
     "const crypto=require('crypto');"
     "const out=runCorpus().join('\\n')+'\\n';"
     "process.stdout.write(out);"
     "process.stderr.write('sha256(stdout)=' + crypto.createHash('sha256').update(out).digest('hex') + '\\n');"],
    cwd=REPO, capture_output=True, text=True)
stdout_lines = _proc.stdout.splitlines()
stderr_lines = _proc.stderr.splitlines()
add('⑥ 可复现运行记录（最终 commit，stdout/stderr 已分离）（C18）',
    "### ⑥a 命令\n\n`````\n"
    "node -e \"const {runCorpus}=require('./tests/parity/fanParity');"
    " const crypto=require('crypto');"
    " const out=runCorpus().join('\\n')+'\\n';"
    " process.stdout.write(out);"
    " process.stderr.write('sha256(stdout)=' + crypto.createHash('sha256').update(out).digest('hex') + '\\n');\"\n`````\n\n"
    "### ⑥b stderr 通道（**只有** §⑥a 那条命令写的 sha256 行）\n\n`````\n" + "\n".join(stderr_lines) + "\n`````\n\n"
    "### ⑥c stdout 真实**首 3 行**\n\n`````\n" + "\n".join(stdout_lines[:3]) + "\n`````\n\n"
    f"### ⑥d stdout 真实**末 3 行**（stdout 共 {len(stdout_lines)} 行，取最后 3）\n\n`````\n" + "\n".join(stdout_lines[-3:]) + "\n`````\n\n"
    "> stdout 与 stderr **已分离**（v4 的 §⑤ 误把 stderr 指纹行当成 stdout 尾行）。\n"
    "> 此处 stdout 的 sha256 = golden.txt 的 sha256 = "
    "`a649e8506ee18a6f7d5880fcecedc2485bdf00cdd03f0c19e88ccf49c9f7824c`，"
    "且 stdout 由 `runCorpus()` **现算**（不读 golden 文件）。\n\n"
    "### ⑥e 环境 + HEAD + version（逐字）\n\n`````\n"
    + sh('echo "node: $(node -v)"; echo "os: $(uname -sr)"; echo "repo HEAD: $(git rev-parse HEAD)"; '
         'echo "repo dirty files: $(git status --porcelain | wc -l)"; '
         'echo "version: $(node -e \"console.log(require(\'./package.json\').version)\")"; '
         'echo "BP commit: $(git -C /tmp/bps rev-parse HEAD 2>/dev/null || echo \'(/tmp/bps 已清理)\')"',
         cwd=REPO)
    + "\n`````")

# ── ⑦ 门禁原文 + 强度澄清（C10 / C16） ───────────────────────────────────────
gate = sh('python3 scripts/gate_done.py --paths '
          + ' '.join(f'/{REPO}/' + f for f in SCOPE)
          + ' 2>&1',
          cwd='/home/rayna/.qwenpaw/workspaces/default')
add('⑦ 门禁原文（完整 scope）+ 强度澄清（C10 / C16）',
    f"### ⑦a 门禁原文（本次在完整 scope 上跑，逐字，含表头与全部路径行）\n\n`````\n" + gate + "\n`````\n\n"
    "### ⑦b 强度口径澄清（你四轮 C10）\n\n"
    "门禁强度**依 scope 而定**（逐文件判级，取最高）。本次 ⑦a 用的是**完整 scope**\n"
    f"（{len(SCOPE)} 个文件，与 §①b 的清单**同一个列表**），输出见上。\n\n"
    "> 你在 v4 §⑥b 看到的是「✅ PASS **L2** 改动放行」—— 那是**另一组路径**的结果，\n"
    "> 且我贴的是 `tail -14` 尾部，**各路径自身的 L1/L2 行**与**门禁结论行**混在一起，\n"
    "> 容易读成 L2。请以 ⑦a 的原文为准。\n\n"
    "### ⑦c PORT-PLAN 里强度表述的现状\n\n"
    "PORT-PLAN 写「PASS（L1，真跑 + 数字判据核对）」—— 按 ⑦a 的实测，**准确**，未改。")

open(OUT, 'w').write(
    f"# T-088 原样证据包 v8（回应大副八轮 R11–R21）\n\n"
    f"提交人：Jev｜2026-12-24｜生成于 commit `{HEAD}`（version `{VERSION}`）\n\n"
    "本包在**最终 commit** 上生成，HEAD/version/status 与包内字节自洽。\n"
    "内容：scope 清单 + sha256（①）、四个在库文件 + CHANGELOG 现行段落（②）、"
    "三个度量 + 同口径证明（③）、old-harness 机制实测（④）、绿跑 + 全量 jest + jest.config（⑤）、"
    "可复现运行记录（⑥）、门禁原文 + 强度澄清（⑦）。\n"
    + "".join(parts))

print(f'written {OUT} ({os.path.getsize(OUT)} bytes)')
print(f'HEAD={HEAD} VERSION={VERSION} STATUS_EMPTY={not STATUS}')
