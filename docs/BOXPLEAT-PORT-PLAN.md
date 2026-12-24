# BP Studio port plan (T-066, option b)

Goal: reuse BP Studio's box-pleating algorithm (MIT) instead of guessing
COrigami F.1.1. Source cloned at `/tmp/bps`
(`https://github.com/bp-studio/box-pleating-studio`, v0.8.8, MIT).

## 0. §0 前置 phase（preflight）

本 plan 的每个阶段条目都对应一份 preflight/postmortem，落在主项目
`~/文档/Unbuntu_system/consulting/unbuntu-system/research/`。

| 阶段 | preflight | postmortem |
|---|---|---|
| T-088 fan parity 归零（v2.129.0–v2.130.0） | `t088-boxpleat-fan-parity-preflight.md` | `t088-boxpleat-fan-parity-postmortem.md` |

T-088 的结论：fan parity（2208 例 = 23 fans × 24 置换 × 2 sign × 2
transpose，count + 几何，排序无关）从 **30.4%（672/2208）→ 100%（2208/2208）**，
每组（fan × sign × transpose）24 个置换全部匹配 BP 的组数从 **12/92 → 92/92**（= BP 基准）。
其中 **早期记录的「~50%」「47.8%」「12/92」一律作废** —— 三个数分属不同口径，
来源与作废依据逐条列在 `tests/parity/README.md` 的 *History of the numbers*：
「~50%」出自坏仪器（两侧比较器同错，ridge 几何全序列化成 `NaN,NaN`，整条 sweep
退化为只比计数）；「47.8%」出自仪器修好但旧 harness 未按 stretch 分组、无
`describeFan`；「12/92」是坏仪器口径下的读数。

**注意「12/92」同名两义**：当前 harness 实测的修前**度量 B / C** 恰为 **12/92**
（92 组中 12 组的 24 置换全部匹配 BP 且几何摘要收敛为 1 个值）—— 这是**有效且
可比**的数，与上面作废的那个不是一回事。
详见 postmortem §4。

## 1. Source size and shape

`src/core/design/layout/` alone: **~9,400 lines across 40 TypeScript files**
(layout + junction + contour + trace + pattern), on top of shared geometry
(`src/core/math/geometry/*`: Point/Vector/Line/RationalPath/polyBool/sweepLine)
and a global `State` singleton.

Key files (line counts):

| Module | Lines | Role |
|---|---|---|
| `configuration.ts` | 242 | set of Partitions cut from overlapping junctions |
| `partition.ts` | 316 | per-overlap split + displacement reference |
| `repository.ts` | 292 | search over configurations/patterns |
| `junction/validJunction.ts` | 250 | valid overlap junction between flaps |
| `pattern/device.ts` | 363 | smallest movable unit (gadgets + addOns) |
| `pattern/gadget.ts` | 255 | corresponds to a single JOverlap; 4 anchors; pieces |
| `pattern/piece.ts` | 268 | region in a gadget (`ox,oy,u,v` + detours/shift) |
| `pattern/quadrant.ts` | 320 | one quadrant of a flap, tracing start/end |
| `pattern/pattern.ts` | 122 | devices + positioning (`singleJunctionPositioner`/`jointPositioner`) |
| `pattern/positioners/*` | ~500 | positioning |
| `contour/*` | ~1,700 | rough contours, carving, bands, combine, regularization |
| `trace/*` | ~1,000 | hinge contour tracing |
| `generators/*` | ~1,000 | configuration/pattern enumeration |

Tests that act as an oracle (`test/specs/pattern/`):

- `twoFlap.spec.ts`: two flaps radius 6 at (0,0) and (11,5) →
  **1 configuration, 2 patterns, 1 device; "universal GPS" gadget has 2 pieces, slack 0.25**
- `threeFlap.spec.ts`, `fourFlap.spec.ts`, `bridge.spec.ts`, `fanRelay.spec.ts`,
  `searching.spec.ts` (315 lines), `positioning.spec.ts`
- `cp/axisParallel.spec.ts`, `cp/genericCP.spec.ts` (CP export)

Test helpers (`test/specs/pattern/util.ts`) build a tree via
`createTree(edges, flaps)` where each flap is `{ id, x, y, width, height }`
with a stick length (`length: radius`).

## 2. Port phases (proposed)

| Phase | Scope | Deliverable |
|---|---|---|
| P0 | geometry primitives needed by layout: Point/Vector/Line/RationalPath + tiny polyBool subset | `src/boxpleat/bp/geom.js` + tests |
| P1 | tree node heights + AABB + `ValidJunction` (overlap of two flap boxes) | junction for 2 flaps |
| P2 | `Configuration`/`Partition`/`Device`/`Gadget`/`Piece`/`Quadrant` for the **two-flap** case → reproduce `twoFlap.spec.ts` expectations (1 config, 2 patterns, 1 device, 2 pieces) | first BP-valid stretch pattern |
| P3 | `Pattern` positioning (singleJunctionPositioner) + 3/4-flap cases | more oracle tests |
| P4 | contour tracing (`trace/`) + contour combine → **CP output** (axis-parallel) | FOLD file |
| P5 | run our `origami kawasaki/maekawa/pipeline` on the BP CP; wire into `src/boxpleat/solving.js` | end-to-end dinosaur attempt |

**Status**: P0 + P1 done (v2.78.0) — `src/boxpleat/bp/{fraction,geometry,tree,junction}.js`,
oracle two-flap junction verified.
P2 done (v2.79.0 + v2.80.0) — `gops.js`, `gadget.js`, `configuration.js`:
two-flap oracle fully reproduced (1 configuration / 2 patterns / 1 device,
2 pieces, slack 0.25). Not ported yet: multi-junction jointPositioner,
joiners, contour tracing, addOns, device.$init. Next: P3 / 3-flap & 4-flap oracles.

P3 prep (v2.81.0) — `geometry.js` got `Matrix` / `Line` / `getIntersection`,
new `path.js` (toLines/shift/join + simplified `pathsOverlap`).
**Limitation found**: BP Studio's `generalConfigGenerator.$checkPreconditions`
only accepts ≤2 joints, each joint 2 or 3 junctions (`FAN_SIZE=3`);
a single 6-flap star is rejected. Our dinosaur star needs rivers/joints
(or extending BP's supported cases).

## 3. Risks / open questions

- BP Studio code depends heavily on its own geometry library and on the
  `State` singleton; a port needs a thin adapter layer rather than a copy.
- Their model has **flap + river tree with explicit positions/sizes**, unlike
  our stick-figure star + rectangle packing. We may need to map our packing
  to their "flap positions and sizes" input.
- Time estimate: P0–P2 is a few sessions; P3–P5 larger. Not attempted yet.

P2–P3 status (v2.90–2.98): threeFlap / bridge / split-join / fan / base+standard join
oracles all match BP live oracle. Dinosaur BP layout (dinosaur-layout.json) →
BP `LayoutController.getCP` produces the crease pattern (378 lines → FOLD
`src/boxpleat/bp/dinosaur-cp.fold`, 213 V / 378 E / 168 faces); our
`origami pipeline` on it: PASS (G2–G4 N/A — detectCurved flags 4 deg2 turns>5°;
standalone `kawasaki` 40/40 OK, `maekawa` 37/40).

Dinosaur layout v3 (all 6 flaps covered, v2.101/2.102): stretches 1,5 / 2,4 / 3,5 / 3,6,
device axisParallels 2/3/2/0 match BP oracle. CP (BP oracle getCP, 213 V / 385 E, 174 faces):
- `origami kawasaki` 44/44 OK
- `origami maekawa` 40/44 (4 vertices M=V: vertex 17/53/64/88, even degrees 8–10, no U edges)
- `origami pipeline` PASS (G2–G4 N/A: curved 4 deg2 turns>5°)

Health check (BP `checkHealth`, boundary [-16,16]^2) on dinosaur v3 layout:
`{ invalidJunctions: 2, unsolvedStretches: 0 }` — 2 invalid junctions exist
(pairs whose AABB collides but validity formula fails; they are ignored by stretch
grouping). A random search restricted to `invalidJunctions == 0` (400k samples)
only reached coverage 4/6 flaps (2 valid junctions), so v3 (6/6 covered with 2
invalid junctions) was kept.

Maekawa violations (4 vertices on v3 CP, M=V at deg 8–10): a hill-climbing
search over the 157 M/V edge variables (44 Maekawa constraints) reaches
0 violations by flipping 12 edges — so the geometry is Maekawa-consistent
(Kawasaki 44/44 already); the 4 violations most likely stem from BP's CP
export assignment when hinges are exported as auxiliary.

Global flat-foldability check: our repo has no Akitaya-style face-overlap CSP
(`origami selfintersection` is 3D-only; `origami fold` kinematic ran but with
default --angle 90 yields non-planar z — not a flatness oracle). So the
maekawa-fixed CP is only **locally** validated (Kawasaki 44/44, Maekawa 44/44).

Coverage check (v2.110): our computed device lines (4 stretches × drawRidges+axisParallels = 40)
are all covered by BP CP edges (40/40). Device region contours also appear in BP CP
(mostly as auxiliary U edges or M/V). Remaining to self-generate the CP:
hinge contour tracing (~3,400 lines in BP trace/ + contour/ + AAUnion sweep-line booleans),
outside-device pleats (axisParallel.ts needs node graphics from tracing), and assignRidges.
(assignRidges — BP's own M/V assignment — is **not** ported; v2.137.0 adds our own
CSP M/V solver, see below. BP-parity unverified.)

B-layer incremental ports (v2.123–v2.128):
- **v2.123 (B1)**: Repository validity checks ported + BP oracle 4/4 match.
- **v2.124 (B2 prep)**: configGenerator validity gate + pipeline-level validity.
- **v2.125 (B1)**: NodeSet port + Repository $nodeSet wiring; 7/7.
- **v2.126 (B2)**: Repository light surface wiring; 7/7.
- **v2.127 (B3)**: Quadrant class port (full); BP oracle all-fields match.
- **v2.128 (B4)**: B-layer trace-input surface — Device.$traceRidges,
  Configuration.$freeCorners/$sideDiagonals/$overlapMap. BP oracle:
  8 devices / 50 traceRidges / 8 freeCorners / 8 sideDiagonals / 4 overlapMap
  across 4 stretches (1-5/2-4/3-5/3-6), **bit-exact**.
  Full suite: **85 suites, 1033 tests, all pass**.

T-088 fan parity 归零（v2.129.0–v2.130.0）:
- **v2.129.0**: gadget 级 offset 从未下发给 piece（BP `Gadget` 构造器有
  `pieces.forEach(p => this.offset && p.$offset(this.offset))`）+ slack 碰撞区域
  漏掉 addOn（BP 用 `getRegions(device)` = gadget + addOn 轮廓）。
  后果链：offset 错位 → 碰撞判定把「仅顶点接触」误判为重叠 → slack 0 变 11 →
  `checkSpanBounds` 在 depth=1 提前剪枝 → relayedJoin 的 2-device 组合永不到
  Pattern 阶段 → BP 3 config / JS 1 config（伪装成「F02 3-vs-1 枚举缺口」）。
  fan parity 30.4%（672/2208）→ 82.6%。
- **v2.129.1**: `hasOverlappingDevices` 的 `{ edgeContact: true }` 与 BP 语义不符
  （BP 的 `Overlap.$test` 判面积重叠，边界接触不算）→ 合法配置被误杀。
  该选项由 v2.100.0 引入并掩盖了 v2.129.0 的问题。fan parity 82.6% → **100%**。
- **v2.130.0**: parity harness 入库 —— `tests/parity/fanParity.js`
  （23 fan corpus + JS 侧驱动，含 `normLine` 修正与 `describeFan` 移植）、
  `tests/parity/golden.txt`（BP 派生的 2208 行期望值）、
  `tests/parity/README.md`（再生步骤 + ILine 陷阱警告）、
  `tests/unit/boxpleat-bp-fan-parity.test.js`（回归测试）。
  判据：2208/2208 逐条一致（含 structures），置换不变性 92/92。
- 复核：收工门禁 `gate_done.py` PASS（L1，真跑 + 数字判据核对）。
  独立复核未做（看门狗已过期）——待大副三档判定。

M/V 赋值求解器（v2.137.0）—— CP 自生成第 4 步，**自研不是 BP 移植**:
- **口径**：BP 的 `assignRidges` **未移植**。本版是自研 CSP 求解器
  （`src/boxpleat/assignment.js`），把「折痕图 → M/V」当约束满足问题解。
  与 BP 的一致性**未验证**（无 oracle 对照）。
- **算法**：局部必要条件（Maekawa |M−V|=2 / Kawasaki 扇区交替和 / Big-Little-Big /
  T 型交点判 F）+ 全局一致性（变量=顶点局部模式，约束=共享折痕取值一致，
  MRV + 回溯，节点上限 200000）。不可行顶点如实标出（`infeasibleVertices` + 原因）。
- **数字判据**（`scripts/mv-assignment-report.js`，7 样本实跑；**v2.137.1 已按大副第十一轮复核更正**）：
  - 完全可解 5/7；不可解 2 个 —— `snowflake6` = 6 × **奇价顶点**，`rings8` = 8 × 奇价 + 40 × **Kawasaki 破裂**（混合）；
  - Maekawa：before 51 = **真修复 41** + **随分母退出消失 10**（后者没被修）；
    检查分母 **97 → 43**（54 个顶点退出检查集）；
  - Kawasaki：before 40 → after 0 = **全部**来自分母退出（几何判据，赋值改不了几何）；
  - 求解器自检失败 0；复核方 = FoldAnalyzer（**奇价顶点上两端口径不同**，见下）；
  - **本批（7 样本）整图结论 = 不通过**（不可行顶点 54 > 0 且 after 分母 < before 分母）。
- **未覆盖**：全局平折（面重叠 / 层序 / 刚体运动）仍未验证；CLI 输出已明写。
- **复核口径**：solver 用经典式 |M−V|=2，FoldAnalyzer 对奇价顶点用推广式 |M−V|=1
  ⇒ 奇价顶点上**不构成互相独立复核**（偶价顶点上同判据）。**待 rayna 裁定**统一口径。
- **验证**：单测 15 + 4 = 19 例；全量 jest **95 suites / 1085 passed / 9 skipped**。
- **第十一轮大副复核**：判**部分成立**（C1/C3/C5 成立，C2/C4 部分成立），6 条整改点
  已在 v2.137.1 全部处置（归因更正 / 归零拆解 / 整图结论行 / 外部复核口径收紧 / 局部全局边界 / caveat）。
