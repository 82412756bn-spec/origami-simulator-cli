# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2.181.0] - 2026-12-29

### perf(planarize): tSplit4 fresh-edge skip（同轮生成的边本轮不再被切，下一轮重扫）

- `tSplit4`：每轮 iteration 内记录 `freshPairs`（本轮先序候选新增的边，端点对 pKey 归一）；
  后续候选若命中 fresh 边则跳过（同轮不切），下一轮 iteration 重新扫描时仍可评估
- 修掉 M6-20 发现的生成-消费冲突（it4: `(1014,6730)@990` 生成 `990–6730`，同轮 `(990,6730)@694` 又切它 → ping-pong）
- 84 例回归（planarize，DFG_RULE4=0/1 两配置）：82 ok / 2 err，与 S0 基线逐文件 `(V_eff,E,orbits,genus)` **diff 0**
- 6 个代表模型最终结构等价：边集合 common=E、adjacency diff 0、rotation diff 0（helloworld / origamisimulator / miura-ori / reschBarbell / waterbomb / langHoneycomb）
- reschTri（收敛实验）：S0 16636 → S1 14772（−1864，−11.2%）；20 轮中途差 2 边/2 face，23 轮收敛后完全一致
- 新增单测 `tests/unit/planarize-tSplit4-s1.test.js`（S1 == S0 最终边集）
- 110 suites / 1178 tests 全过 · doc-check ✅ · v2.181.0

## [2.180.0] - 2026-12-29

### fix(planarize): repairTies Phase C 可达性 —— A/B 无变化时不再提前 break（langHoneycomb 通过）

- `repairTies`：A（contract）/B（delete）有变化 → `continue` 进入下一 pass（重建 adjS/VV）；
  A/B 都没变化 → 继续跑阶段 C（split 短端点落在长边内部），不再提前 `break`
- 修复「只剩靠 Phase C 才能解的 tie 时，循环提前 break 永远跑不到 C」的控制流缺陷
- langHoneycomb：ties 2 → 0，V 6923 · E 13343 · orbits 6422 · Euler 2 · genus 0（DFG_RULE4=0）
- 84 例回归（planarize）四组口径：
  - 原版 8337c2c · rule4 关：81 ok / 3 err · rule4 开：81 ok / 3 err
  - 本次 · rule4 关：**82 ok / 2 err** · rule4 开：**82 ok / 2 err**
  - 成功案例全部 genus 0 / inter 0 / ties 0；ReschTriTessellation、byu solar driven 仍 err
- 口径注：`DFG_RULE4=0` 关闭 rule4（历史基线），未设置/`1` 开启 rule4（默认行为）；
  6 个文件的 V/E/orbits 在两种 rule4 下有差异（genus 均 0），reschBarbell 在 rule4 开时 V 30224→30223
- 109 suites / 1176 tests 全过 · doc-check ✅ · v2.180.0

## [2.179.0] - 2026-12-29

### fix(planarize): splitInteriorHits —— 每条边的多个内部交点一次切完（miura-ori genus 10 → 0）

- 新增 `splitInteriorHits(P, SP, eps, scale)`（`src/solver/defox/planarize-pipeline.js`）：
  收集全部 `interiorIntersections` → 交点 eps 聚类（共点复用一个顶点）→ 按原始边 ID 聚合 → 按 t 排序 → 每条边只替换一次，生成完整分段链
- 修掉旧内联逻辑的 bug：同一条边被多个 hit 命中时，`dropSet` 的 `if (dropSet.has(k)) continue` 跳过后续 hit，
  但 `P.push` 仍执行 → 留下 deg-0 孤立交点顶点，交叉未切分
- miura-ori：inter 11 → 0 · pinch orbit 8 → 1 · deg0 16 → 3 · V 1661 · E 2554 · orbits 895 · Euler 2 · genus 10 → 0
- 84 例回归：81 ok（全部 genus 0、inter 0、ties 0）/ 3 err 不变（langHoneycomb ties 2、reschTriTessellation、byu solar driven）
- 独立置换验证：darts 5108（twin 5108/5108）、独立 faces 895 = orbits 895
- 45 hits → 29 clusters（min centre 1.03 eps）· 40 条含交点边（21 条 multi-hit）
- doc-check ✅ · v2.179.0

## [2.178.0] - 2026-12-27

### fix(defox): seg_comp 自反性（self-compare 0 + null 判断）—— 对 6 张 precision-error 无净效果

- `L_eps_2_V_EV_EL` 的 `seg_comp`：加 `if (si === sj) return 0;`；`pi != undefined` → `pi != null`
  （SV[si][1] 是 null 时 null != undefined 为 false → 跳过 return 0 分支 → self-compare 返回 -1）
- 实测（Squaremaze/cross，self-find 探针）：最小修改后首败 ev=1 → ev=2（target 4, path [3,6]），
  fails 117 千→116 千，TlenEnd 仍 214 → 6 张图的 precision-error 未解决
- 109 suites / 1176 tests 全过 · doc-check ✅ · v2.178.0
## [2.177.0] - 2026-12-27

### chore(diag): P1/P2 二次尝试（无果）—— 记录 5 条失败路径

- `side=false`（polygami/cross）→ 仍 precision-error
- 全 eps 扫描（i=3..40）→ 每个 eps V=0
- 抖动 Vf（1e-12…1e-4）→ P 仍 0
- rebuildFaces → solve-mv → computeFaceOrders（15 个 vf-undefined）→ 无新 ok
- presolve assign-error → solve-mv 重试（4 文件）→ 只有 waterbomb-base OK（--search 本来就能救）
- docs/OFFICIAL-BASELINE.md 追加「P1/P2 二次尝试」段；无代码改动
- 109 suites / 1176 tests 全过 · doc-check ✅ · v2.177.0
## [2.176.0] - 2026-12-27

### chore(vendor): defox-revendor 自动重打本地补丁（dry-run 9/9 same）+ 关闭 stale 的 P2 条目（P9）

- `scripts/defox-revendor.js` 加 `LOCAL_PATCHES`：重转后自动重打两个本地补丁
  （`DEFOX_DEBUG_T` 诊断 + `V_FV_2_VV` visited guard）→ dry-run 9/9 same（之前 8 same + conversion.js DIFF）
- `STATUS.md` P2 / `TODO-LEGACY.md`：`computeJunctions`「点 flaps 返回 0」标未复现（v2.146.1 已记；threeFlap 点 flap 测试 3 valid）
- `src/solver/defox/README.md` 本地补丁段更新
- 109 suites / 1176 tests 全过 · doc-check ✅ · typecheck OK · v2.176.0
## [2.175.0] - 2026-12-27

### fix(generator): rings8 ring0 退化 + snowflake6 孤立点（P7）

- `generateRings8`：ring 0 的 r=0 生成 8 个与中心重合的顶点（+16 条零长边）→ ring0 直接引用中心顶点；
  跳过 ring0 的环边/斜向边，ring0 扇区改为单个三角形 → V 49→41 · 无重复坐标 · 无零长边
- `generateSnowflake`：只用到 allLayers[0]，其余 18 个顶点无人引用（deg-0 孤立点）→ 清掉未用顶点并重编号（V 25→7）
- 仍存在（设计层，未改）：rings8 8 个 deg5 奇价顶点 · snowflake6 6 个 deg3 奇价顶点（原样）
- 测试更新 3 个文件（survivor-baseline / strict / report-verdict）到新数字：
  Maekawa 43=43+0 · Kawasaki 32=0+32 · rings8 Kawasaki 33/32（JSON 往返仍是 32）· 探针 -0 敏感=无（rings8 不再产 -0）
- 109 suites / 1176 tests 全过 · doc-check ✅ · typecheck OK · v2.175.0
## [2.174.0] - 2026-12-27

### fix(pipeline/deliver): curved 1D（无闭合面）→ G5 faces N/A + deliver 静态帧

- `pipeline` G5 faces：`curved && faces 0` → N/A（detail `N/A (curved: 无闭合面 · faces 0)`）——与 G2–G4 的 curved 口径一致
- `deliver` `makeFrameFn`：无 `faces_vertices` → 静态帧（不调模拟器，animation/steps/stepsMd/preview 照出）
- 结果：`Curved/Treble_Clef` · `Curved/wavy_pleats` FAIL → PASS；77 例 68→70 · 84 例 74→76；auto-solve 71→73 / 77→79
- 测试：109 suites / 1176 tests 全过（没改测试）· doc-check ✅ · v2.174.0
## [2.173.0] - 2026-12-27

### fix(face-overlap): nested 面（face-with-hole）不算 overlap → Crossing_curves PASS

- `detectFaceOverlaps`：交集面积 ≈ 较小面面积（≥99.9999%）且两面面积差 >1% → 记入 `nested`，
  不算 `overlaps`（完全重合的两个面仍算 overlap）
- 来源：Curved/Crossing_curves 的 2 个连通分量（主 + 孤立 4 顶点方块）→ 简单多边形表示不了「带洞的面」→ 大面盖住小面
- 结果：Crossing_curves pipeline FAIL → PASS；77 例 67→68 · 84 例 73→74；auto-solve 70→71 / 76→77
- 测试：face-overlap.test.js +1（nested 例）→ 109 suites / 1176 tests 全过
- docs/OFFICIAL-BASELINE.md 更新 + 加 v2.173.0 段
- v2.173.0
## [2.172.0] - 2026-12-27

### perf(layer-order): 默认 --limit 1 + --search 时间预算（30s）→ 77 例基线 2516s → 1189s

- `layer-order` 默认 `--limit 1`（原 Infinity = 枚举全部解 → honeycombKiri 单跑 >260s；limit=1 现在 8.8s）；
  `pipeline --auto-solve` / `global-flatfold` 内 `computeFaceOrders` 也传 `limit:1`
- `findFlatFoldableAssignment` 加 `timeLimitMs`；`layer-order --search` 默认 30s 预算（新选项 `--search-time <sec>`）；
  `pipeline --search` 也 30s → 超时返回 `reason:'time-limit'` + `inconclusive:true`
- 实测：77 例基线 2516s → **1189s**；84 例 1492s；25 例 411s
- 结果变化：auto-solve PASS 77 例 69→70 · 84 例 75→76
- 更正：上版把 --search 慢归因于「奇数度 Maekawa」——归因错，实为 limit=Infinity + 无时间预算
- 109 suites / 1175 tests 全过 · doc-check ✅ · v2.172.0

## [2.171.0] - 2026-12-27

### fix(assignment): 奇数度顶点用广义 Maekawa |M−V|=1 → kirigami-triangle solve-mv 可解

- `enumerateVertexPatterns`：奇数度顶点不再直接判 `odd-degree-maekawa-unsatisfiable`；
  targets = (d±1)/2；Kawasaki 只在偶数度查；self-check 也改奇数度期望 |M−V|=1
  （与 FoldAnalyzer.analyzeMaekawa 的口径一致）
- kirigami-triangle：solve-mv feasible:true（maekawa 270 checked / 0 violation；kawasaki 131 / 0）·
  `pipeline --auto-solve` PASS
- 基线：solve-mv feasible 5→6 (25) · 14→15 (77) · 13→14 (84)；
  auto-solve PASS 22→23 · 68→69 · 74→75；pipeline 默认 PASS 不变（20/67/73）
- 测试更新：boxpleat-assignment 奇数度用例改为「可解 |M−V|=1」；
  boxpleat-survivor-baseline 数字 51=51+0（原 43+8）→ 109 suites / 1175 tests 全过
- ⚠️ 副作用：`layer-order --search` 变慢（77 例基线 2516s）
- v2.171.0

## [2.170.0] - 2026-12-27

### fix(face-overlap): G5b 加相对重叠阈值（浮点 sliver 不再算重叠）

- `detectFaceOverlaps`：新增 `relativeOverlapEpsilon`（默认 1e-10）—— 只有
  `area > minOverlapArea(1e-9)` **且** `area / min(faceAreaA, faceAreaB) > 1e-10` 才算重叠
- 实测依据：flower-tower / Tessellations/FTpoly7 的 17 处「重叠」面积 1.4e-9…7.5e-9、面面积 ~1e6 → 相对 1.7e-15…2.65e-12（浮点噪声）；
  Crossing_curves 那 1 处 area 5509 = 小面 100% → 真重叠仍 FAIL
- 基线：pipeline PASS 25例 19→20 · 77例 66→67 · 84例 71→73；auto-solve 21→22 / 67→68 / 72→74
- 测试：face-overlap.test.js +2 例（浮点噪声 sliver 不算 · 真重叠仍算）→ 109 suites / 1175 tests 全过
- docs/OFFICIAL-BASELINE.md 更新数字 + 加「v2.170.0」段
- v2.170.0

## [2.169.0] - 2026-12-27

### docs(research): Origamizer 0.47 原版实物实测（/home/rayna/下载/Origamizer047）

- exe 2.4MB 2008-08-29 PE32 GUI · imports OPENGL32/GLU32 · 字符串里有 wxWidgets 类名
- Readme 工作流：Open OBJ → Flood/Cut（剪盘）→ Develop（迭代优化）→ Angle Condition（充分条件）→ CP Generation → Split ETM → DXF
- exe UTF-16 字符串：Penalty for Angle Condition (2D and 3D) · Avoid Intersection Penalty · Split too wide edge tucks according to 2D width condition · Draw Tuck Proxy/Real Tuck · Flood from a face
- Model/ 8 个 .obj（bell8x8 81V/64F · bunny170 171V/327F · donut 128V/128F · double_donut 238V/240F · hypar8x8 81V/64F · mask3_eye 119V/192F · test_surface_triang 289V/512F · 乱码名 81V/64F）
- 无 wine → 跑不了 exe，只静态看；docs 加「6. Origamizer 0.47 原版实物」段 · v2.169.0

## [2.168.0] - 2026-12-27

### docs(research): 深挖 Origamizer 0.47 / Freeform Origami 1.1 / Origami Editor 3D 1.3.5

- 新增 `docs/research/2026-12-27-three-origami-tools-deepdive.md`（reference；INDEX 加行）
- 原版三家都是闭源（Origamizer Win32 0.47 / Freeform Java / OE3D Java）；汉化包 gitee 只有 exe 或 404
- 找到 **Origamizer 的开源复现**（GitHub API 实测）：
  - `MFSaavedra/open-origamizer`（C++20·GPL-3·74 文件·2026-11）：mesh / cut / molecules / layout（TVCG10 §6 两步映射，HiGHS LP/QP）/ check
  - `KoyanoBunsho/mac_origamizer_open`（Python·MIT·99 文件·2026-12）：geometry / mesh / unfold / molecules / single_sheet / surface_wrap / tucking / exporters / GUI
  - `susiDX/Origamizer`（Python·2019·6 文件）
- Freeform Origami / Origami Editor 3D：GitHub 无源码实现 → 只到功能清单层
- v2.168.0

## [2.167.0] - 2026-12-26

### chore(diag): 坐标量化（round 2 位）实验 —— 未成功；1e-3 近邻是 DEFOX 交点不是输入顶点

- 实验：normalize 后加 `quantizeVertices(decimals)`（round → 合并 → 重映射边）→ rebuildFaces → computeFaceOrders
  - cranes：decimals 2 → vf-undefined · decimals 1 → presolve:assign-error
  - polygami：decimals 2 → V 仍 2056 → precision-error；decimals 1 → constraints 崩
  - cross：decimals 2 → constraints 崩；decimals 1 → precision-error
- 关键发现：polygami 输入顶点本来就是转换器 round(2) 的 → 再量化不变；
  之前看到的 271.7650146484375 vs 271.76597595214844 是 DEFOX 扫描交点 push 进 V 的点 → 事后量化管不到
- 结论：量化 / snap / 近邻阈值三条路都不通；下一步只能动 DEFOX `L_eps_2_V_EV_EL` 的 arrangement
- docs/OFFICIAL-BASELINE.md 增段；指标不变 · 109 suites / 1173 tests 全过 · v2.167.0

## [2.166.0] - 2026-12-26

### chore(diag): precision-error 第二条路径（crossings=0）—— 同源 sliver（转换器 round 2 位产生 1e-3 近邻）

- Polygami/polygami（2056V/4134E）：crossings 0 · tSplits 0 · minEdge 3.53 · 无重复坐标 · 无面内共线 · 无 non-adjacent overlap
- `DEFOX_DEBUG_T=1` 日志：T 残留 47 / 38 / 18 / 28 / 29 / 108 / 152 / 238 / 301 / … 段（全 ep:[vi,null]）
- v0 坐标显示 ~1e-3 近重复簇（271.7650146484375 vs 271.76597595214844）→ 转换器 round(x,2) 把近邻坐标分成两顶点
- 结论：两条 precision-error 路径同源 —— DEFOX arrangement 对 ~1e-3 sliver 敏感；得在「转换器/规范化」阶段量化/吸附
- docs/OFFICIAL-BASELINE.md 增「precision-error 第二条路径」段；指标不变 · 109 suites / 1173 tests 全过 · v2.166.0

## [2.165.0] - 2026-12-26

### feat(2d): splitCreasesAtCrossings 加 nearVertexTolerance（默认 0）；cranes 实验未成功

- `splitCreasesAtCrossings(foldData, { nearVertexTolerance })`：交点落在已有顶点（原顶点 + 已新建）
  `≤ tol` 内 → 直接用该顶点不新建；`normalizeFaces(foldData, options)` 透传；**默认 0 = 行为不变**
- cranes 实验（55 crossings，最近顶点距 1.49e-4…1.44e-3）：tol 1e-3/2e-3 → precision-error · 5e-3 → cell undefined ·
  1e-2 → vf-undefined · 3e-2 → presolve assign-error —— **没有 OK**
- 77/84 里 precision-error 的 5(+1) 文件（Polygami/polygami · Squaremaze/cross/helloworld/origamisimulator ·
  Tessellations/reschBarbell · needsCollisions/byu solar driven）**crossings = 0** → 与拆交点无关（另一路径）
- 结论：precision-error 至少两条路径；near-vertex 阈值未解决
- 测试：tests/unit/crease-pattern-near-vertex.test.js（3 例：默认新建 · tol=1e-3 吸附 · tol=1e-9 仍新建）→ 109 suites / 1173 tests 全过
- docs/OFFICIAL-BASELINE.md 增「拆交点近邻顶点阈值实验」段；指标不变 · v2.165.0

## [2.164.0] - 2026-12-26

### feat(baseline): --corpus 扩展到官方 77 / 84 例

- `scripts/official-baseline.js` 新增 `--corpus <dir>`（递归扫 .svg；name 取相对路径）
  默认行为（25 例 origami_svgs）不变（实测复跑一致：pipeline 19/25 · auto-solve 21/25 · layer-order 4 · --search 6）
- 77 例（goods/origami-examples）→ `benchmarks/official-77-baseline.json`：
  import 77/77 · convert 77/77 · validate 77/77 · kawasaki 7913/9307（22 文件全过）· maekawa 10201/11651（19 全过）·
  solve-mv 14 · layer-order 11 · --search 14 · **pipeline PASS 66/77 · auto-solve 67/77**
- 84 例（~/.origami/simulator/assets）→ `benchmarks/official-84-baseline.json`：
  import 84/84 · validate 84/84 · kawasaki 8823/10562（21 全过）· maekawa 11506/13231（21 全过）·
  **pipeline PASS 71/84 · auto-solve 72/84**
- 新失败类：Curved/Treble_Clef · Curved/wavy_pleats（G5 faces + G6 deliver）；doc/cuts · doc/hinges（84 才有的 doc 图）
- docs/OFFICIAL-BASELINE.md 增「扩展到官方 77 / 84 例」表
- 108 suites / 1170 tests 全过 · doc-check ✅ · v2.164.0

## [2.163.0] - 2026-12-26

### chore(diag): 近邻顶点吸附实验（未成功）—— 单纯 snap 不解决 precision-error

- 流程 A（normalize → snap(eps) → extractPlanarFaces）：cranes / lang-cardinal 全 eps → vf-undefined
- 流程 B（normalize → snap(eps) → rebuildFaces ×3）：
  cranes 全部 eps 仍 cell:precision-error · lang-cardinal eps 0.01 → constraints 崩 · miura-ori / flower-tower → constraints 崩
- 判断：snap 后 rebuildFaces 会重新 T-split 再造近邻点 → 下一步应改「拆交点时跳过/吸附落在近邻顶点的交点」
- docs/OFFICIAL-BASELINE.md 增「近邻顶点吸附实验」段；指标不变；108 suites / 1170 tests 全过 · v2.163.0

## [2.162.0] - 2026-12-26

### chore(diag): T 树残留（precision-error 续）—— 残留段 = 近重复顶点（~1e-3）产生的 sliver

- `src/solver/defox/conversion.js`：`L_eps_2_V_EV_EL` 的 `T.length != 0` 分支加 env-gated 诊断
  （`DEFOX_DEBUG_T=1` 时把 T 里残留段倒出来：`{si, ep, SA, SL, v0}`）
- cranes iter2 实测：残留 10 / 31 / 23 / 5 / 36 段，全部 `ep:[vi, null]`（插入未关闭）
- 残留顶点成簇、彼此距离 ~1e-3（例 829.447017 vs 829.447708）、角度差 ~1e-5
  → 是 normalize 拆交点产生的近重复顶点 sliver，DEFOX 扫描不关闭 → `precision-error`
- 未解（属几何规范化策略变更）：normalize 阶段把「交点落在近邻顶点」合并/吸附，或不拆这种交点
- docs/OFFICIAL-BASELINE.md 增「T 树残留」段；指标不变；108 suites / 1170 tests 全过 · v2.162.0

## [2.161.0] - 2026-12-26

### chore(diag): cell:precision-error 调查（A 选项）—— 排除 eps / 微小边 / 非相邻共线重叠；根因未定

- 给 `X.L_eps_2_V_EV_EL` 打日志（cranes iter2）：eps 1.9e-5 → 1.1e-12 每次 V=0 → 不是 eps 问题，
  而是函数末尾 `if (T.length != 0) return [[],[],[]]`（线段扫描有残留）
- 排除：微小边（minLen 0.001/0.01/0.05/0.2 丢边；0.001 仍 precision-error，更大退回 vf-undefined）；
  `dedupeVertices` eps 1e-3..0.1；非相邻 collinear-overlap（classifySegmentPair 计数 = 0）
- 结论：根因未定（在 DEFOX 扫描残留里，下一步需在 T 树打日志）
- docs/OFFICIAL-BASELINE.md 增「cell:precision-error 调查」段
- 无功能改动；指标不变（layer-order 4/25 · --search 6/25 · pipeline 19/25 · auto-solve 21/25）
- 108 suites / 1170 tests 全过 · doc-check ✅ · v2.161.0

## [2.160.0] - 2026-12-26

### feat(baseline): 加 layer-order --search 维度 → 6/25（无 search 4/25）

- `scripts/official-baseline.js`：每个文件多跑一次 `layer-order <fold> --json --search`
  （换 M/V 赋值重试，G-SOLVER-GLOBAL），结果记入 `row.layerOrderSearch` / `summary.layerOrderSearchOk`
- 基线实测：**layerOrderSearchOk 6/25**（比 `layerOrderOk` 4/25 多 2：
  bird-base `searched=true tried=11` · waterbomb-base `searched=true tried=1`）
- 其余指标不变：pipeline PASS 19/25 · auto-solve PASS 21/25 · solve-mv 5/25
- docs/OFFICIAL-BASELINE.md 增 `layer-order --search ok` 行
- 108 suites / 1170 tests 全过 · doc-check ✅ · v2.160.0

## [2.159.0] - 2026-12-26

### chore(diag): layer-order 失败根因调查落档 + DEFOX constraints 错误带 stack

- `src/solver/defox/index.js`：constraints 阶段异常的错误对象多带 `stack`（前 6 行）——便于定位 "cannot read properties of undefined"
- `docs/OFFICIAL-BASELINE.md` 新增「layer-order 失败根因」段：3 类（vf-undefined 15 · presolve:assign-error 4 · constraints 崩 2）的实测证据与已试过的方法
- 本轮无功能改动（只诊断）；layer-order 4/25 · pipeline 19/25 · auto-solve 21/25 不变
- 108 suites / 1170 tests 全过 · doc-check ✅ · typecheck OK · v2.159.0

## [2.158.0] - 2026-12-26

### feat(layer-order): vf-undefined 自动修复链（rebuildFaces → dropF）→ layer-order 3 → 4/25

- `layer-order`：`computeFaceOrders` 失败且 error === `vf-undefined` 时自动重试：
  `rebuildFaces`（剪悬挂点 + 重建面）→ 仍失败且有 F 线 → `dropFacetEdges` 再试；
  成功时结果带 `autoRepaired: 'rebuild' | 'rebuild+dropF'`（其它失败路径不变）
- 基线：`layerOrderOk` **3 → 4/25**（bistable-curved 由 autoRepaired=rebuild 救回）
  · pipeline PASS 19/25 · auto-solve PASS 21/25 不变
- 调查记录：layer-order 仍 21/25 失败 —— vf-undefined 15 · presolve assign-error 4 · constraints 2；
  迭代 rebuild 能把覆盖率归零但会撞下一道墙（cell:precision-error / presolve / constraints），
  说明不是单点修复能解决的
- docs/OFFICIAL-BASELINE.md 的 layer-order 失败分布改为动态生成
- 108 suites / 1170 tests 全过 · doc-check ✅ · v2.158.0

## [2.157.0] - 2026-12-26

### fix(pipeline): autoSolve 的 faceOrders 先过 analyzeFaceOrders 自洽检查；未结 2 件事收口

**① square-twist `--auto-solve` G5c cyclic（已修）**
- `pipeline --auto-solve`：computeFaceOrders 返回 ok 后，先用 `analyzeFaceOrders` 复核
  （invalid / self / conflict / cycle）。不自洽 → 视为「没拿到 FO」
  （`autoSolve.faceOrders = {ok:false, stage:'validate', error:'inconsistent faceOrders (cycle=true …)'}`），
  不把 FO 塞给 G5c。
- 结果：square-twist `--auto-solve` **FAIL → PASS**；基线 `pipelineAutoSolveVerdicts` **20 → 21/25**
- 原因（已定位）：DEFOX `edges_Ff_2_FO` 的符号只由 `Ff[f2]` 定（pair 关系，非全序），
  square-twist 的 4 个面恰好成环（5→7→6→8→5）；不是 remap 方向问题

**② 4 个几何级 Kawasaki FAIL（结论：数据/规范化取舍，不改判据）**
- 违例顶点全部是 normalize 拆交点新建的顶点（官方 FOLD 没有这些顶点：flappingBird 官方 23V/32E，Kawasaki 7/7 过）
- 对比实测：「只 T-split、不拆交点」→ 只有 **10/25** OK（vs 拆交点 19/25）→ **维持拆交点**
- 记为已知取舍（data/normalization），不软化 Kawasaki 判据

**验证**：108 suites / 1170 tests 全过 · doc-check ✅ · typecheck OK · v2.157.0

## [2.156.0] - 2026-12-26

### feat(baseline): Step 4 —— `--twice` 确定性 / 稳定性检查 → DETERMINISM OK

- `scripts/official-baseline.js --twice`：同一基线连跑两次（两次独立 sweep），
  做规范化（去 `generatedAt`，临时路径 `/tmp/official-baseline-*` → `<TMP>`）后逐字段比对；
  不同 → 打印差异路径并 exit 1
- 实测：**DETERMINISM OK — 两次基线除 generatedAt / 临时路径外完全一致（25 rows）**
  （未规范化时仅 26 处不同：1 处 generatedAt + 25 处 G1 input 的 tmp 路径）
- docs/OFFICIAL-BASELINE.md 增「确定性 / 稳定性」段
- v2.156.0

## [2.155.0] - 2026-12-26

### feat: Step 3 —— solve-mv 接入 faces 规范化 + 基线加 `--auto-solve` 维度 + 剩余 FAIL 诊断

- `fold-solve-mv.js` 读入时也走 `normalizeFaces`（与 pipeline / layer-order 一致）
  → 基线 `solveMvFeasible` **4 → 5/25**
- `scripts/official-baseline.js` 新增 `pipeline --auto-solve` 维度（per-file verdict + mvFeasible / faceOrders）
  → 基线 `pipelineAutoSolveVerdicts` **PASS 20/25**
- **Step 3 诊断（剩余 6 FAIL）**：
  - M/V 赋值层（2）：bird-base · waterbomb-base → `--auto-solve`（solve-mv）后 PASS
  - 几何层 Kawasaki 违例（4）：flapping-bird（6 顶点）· frog-base（1）· flower-tower（73）· kirigami-triangle（130 顶点全 Maekawa 违例）
  - 违例顶点全部是 normalize 时「交点拆分」新建的顶点 → 不是口径 bug
- ⚠️ **新发现 bug**：square-twist 常规 pipeline PASS，但 `--auto-solve` 后 FAIL（G5c faceOrders cyclic 28 entries）——
  raw 与 remap 后的 faceOrders 都有环（不是 remap 的方向问题）→ 待查 DEFOX `edges_Ff_2_FO`
- 108 suites / 1170 tests 全过 · v2.155.0

## [2.154.0] - 2026-12-26

### feat(import): 通用 SVG 折痕解析 → 官方 25 例 `origami import` 8/25 → 25/25

- 新增 `src/utils/svg-crease-import.js`（移植主项目 `evolution/svg_to_fold.py` 的解析口径）：
  `<line>` / `<polyline>` / `<polygon>` / `<rect>` / `<path>`（M/L/H/V/C/S/Q/T/A/Z +
  曲线按尺度自适应采样 2–6 段）；stroke 优先级：属性 → style 内联 → class → `<style>` CSS 块；
  颜色 → 赋值：红 M · 蓝 V · 黑 B · 黄 F · 其它 U；顶点按 2 位小数取整去重
- `svgToFold` 路由：有 `<g id="creases">`（generate 写的 SVG）→ 原路径；否则 → 通用解析
- 基线：`cliImportOk` **8/25 → 25/25**（其余指标不变：pipeline PASS 19/25 · layer-order 3/25）
- 测试：`crease-import.test.js` +1 例（官方式 SVG：line + CSS class + polyline 逗号连写）
  → 108 suites / **1170** tests 全过 · v2.154.0

## [2.153.0] - 2026-12-26

### feat(faces): 读入时 faces 规范化 → 官方 25 例 pipeline PASS 0 → 19/25

- 新增 `src/utils/normalize-faces.js`：FOLD 读入时若 faces 不一致（相邻重复顶点 /
  面边不在 edges_vertices —— 官方 SVG 转换产物 25/25 都踩到）→ `splitCreasesAtCrossings`
  → `splitEdgesAtVertices` → `extractPlanarFaces` 重建面；兜底逐面清洗（去重复顶点 + 丢缺失边面）
- 接线：`pipeline` 的 `runPipeline` 与 `layer-order` 命令读入时自动规范化（报告带 `facesNormalized`）
- 基线（`scripts/official-baseline.js --compare`，官方 25 例）：
  - G5 faces **0/25 → 25/25** · G5b overlap **7/25 → 24/25** · layer-order ok **0 → 3/25**
  - **pipeline PASS 0 → 19/25**（剩 6 FAIL：5 个 kawasaki/maekawa 几何违例 + flower-tower 重叠）
  - G2/G3/G4 通过数 23→20 / 24→23 / 23→20（拆分交点后检查到的顶点变多，属更真实的检查）
  - baseline 脚本现在保存每个 gate 的 detail 文本
- 测试：`tests/unit/normalize-faces.test.js`（7 例）· 108 suites / **1169** tests 全过 · v2.153.0

## [2.152.0] - 2026-12-26

### chore(samples): 清掉剩余非官方样本（fixtures / test/merge / dinosaur-cp）+ 官方 25 例全量基线

**清 ②③⑤** → `~/文档/origami-sample-quarantine/`（`step2.sha256.txt`）：
- `tests/fixtures/` 7 个（6 .fold + flat-crane.cp）→ `quarantine/fixtures/`
- `test/merge/` 5 个（没人引用）→ `quarantine/test-merge/`
- `src/boxpleat/bp/dinosaur-cp*.fold` 2 个 → `quarantine/boxpleat-bp/`

**测试改成只用官方 / 项目例子 / 合成数据**（107 suites / 1162 tests 全过）：
- commercial-renderer · deliver · pipeline · fold-commands · mcp-server · dieline-exporters
  → `examples/sample-crane.fold`（数字：vertices 96→5；deliver 的 passCount>0 断言改成「报告完整」）
- fold-batch → `examples/sample-crane.fold` + `showcase/folding-carton/folding-carton.fold`；
  「kawasaki 失败 exit 1」改用 tmp 里的合成坏图
- kawasaki-criterion → 官方语料副本 `goods/origami-examples/FOLD`（加 skipIfAbsent 守卫）；删 normalized 模板那条
- defox-big-graph → 重写为 `generatePattern('miura', rows=5, cols=5)`（36V/60E → faceOrders 300）
- 删 `tests/unit/boxpleat-bp-dinosaur-cp.test.js`

**A 方案全量基线（新）**：`scripts/official-baseline.js` → `benchmarks/official-25-baseline.json`
+ `docs/OFFICIAL-BASELINE.md`（25 个官方 SVG → 导入/转换/validate/kawasaki/maekawa/solve-mv/layer-order/pipeline）：
- CLI `import` 8/25 · 主项目转换器 25/25 · validate 25/25
- kawasaki 809/891（8 个文件全过）· maekawa 866/1383（9 个全过）
- solve-mv 4/25 · layer-order 0/25（全卡 `import:face-edge-missing`）· pipeline **0/25 PASS**
- 支持 `--compare <prev.json>` 做前后对比

## [2.151.0] - 2026-12-26

### chore(samples)!: 移出模板库 + root 26 个本地加工 .fold；删除依赖模板库的 template/intent 模式

按用户 2026-12-26 指示（「把这批也清掉」）：本地加工的样本全部移出仓库 → 隔离区
`~/文档/origami-sample-quarantine/`。

- **隔离**：root 26 个 `.fold` → `quarantine/root-fold/`（+ `root-fold.sha256.txt`）；
  `templates/` 整目录（20 .fold + manifest.json / families.json / generator-status.* /
  template-status.json / LICENSE）→ `quarantine/templates/`；
  `scripts/verify-against-official.js` / `scripts/analyze-coverage.js`（依赖模板库）→ `quarantine/scripts/`
- **删模块**（模板库的消费方）：`src/utils/template-transform.js` · `intent-map.js` ·
  `intent-recognize.js` · `generator-status.js` · `src/commands/intent.js`
- **CLI 改动**：`generate` 去掉 `--template/--intent/--motif/--symmetry/--copies/--rotate`
  （`--scale` 保留，pattern 模式用）；`deliver` 去掉 `--template/--intent/--motif/--symmetry/--copies/--rotate`；
  `intent` 命令删除（commands 50 → 49）
- **测试**：6 个文件复制到 `tests/fixtures/`（birdBase · miura-ori · miura-ori-normalized ·
  flat-crane · hypar · cranes），8 个测试文件改路径；删 `generate-template.test.js` ·
  `intent-recognize.test.js`；`face-overlap.test.js` 只留 detectFaceOverlaps
- **文档**：README（删「模板模式」「意图模式」两节）· COMMAND-REFERENCE · AGENT-SKILL ·
  MODULE-MAP · VERIFICATION-AGAINST-OFFICIAL（历史快照注记）· STATUS 数字同步
- 108 suites / **1168** tests · v2.151.0

## [2.150.2] - 2026-12-26

### chore(samples): 本地加工语料移至隔离区（benchmarks/corpus-*）

- `benchmarks/corpus-normalized`（78）+ `benchmarks/corpus-rebuilt`（77）→ 移到
  `~/文档/origami-sample-quarantine/`（含 README：来源 / 为什么移出）
  —— 两者本就在 `.gitignore`（可再生产物、从未入库），移走 **git 无变化**
- 复核：**仍入库的本地加工样本** = root 26 个 `.fold` + `templates/` 20 个 `.fold`
  —— 被 7 个测试文件与 `deliver --template` 功能引用（改它们要改测试，待定）
- 官方原始素材备份：`~/.origami/simulator/assets/`（84 SVG，MIT © 2018 Amanda Ghassaei）
- v2.150.2。

## [2.150.1] - 2026-12-26

### improve(defox): 清晰的 `face-edge-missing` 错误 + 剩余未解类复核

- `buildContext` import 的 catch：若 faces 的边不在 `edges_vertices` 里 → `error:'face-edge-missing'` +
  `detail:'N face edge(s) not in edges_vertices'`（原来是 `Cannot set properties of undefined`，rebuilt 语料 33 例的症状）
- **复核结果**：
  - `--rebuild-faces` 对 import/constraints/cell 三类 45 例 → 修好 **3**（openSinkBase · singlesquaretwist …），
    其余转 vf-undefined / presolve assign-error / cell precision
  - `--search` 对 presolve assign-error 11 例 → 只 sample-crane 有效（本来就 ok），其余仍 assign-error（几何不可平折）
  - 剩余（vf-undefined 不连通面图 · cell precision 7 · constraints 4 · timeout 2）→ 数据形态，非代码可解
- 110 suites / 1191 tests · typecheck ✅ · v2.150.1。

## [2.150.0] - 2026-12-26

### feat(layer-order): `--rebuild-faces` —— vf-undefined 的自动修复尝试（剪悬挂点 + 重建面）

- 新 `src/utils/rebuild-faces.js`：`rebuildFaces(fold)` — 剪 deg≤1 悬挂点及其边（重编号）→ `splitEdgesAtVertices`
  → `extractPlanarFaces`，修「faces 只覆盖部分顶点」（sweep 里 vf-undefined 92/204 例的头号原因：deg-1 悬挂端点）。
- `origami layer-order <file> --rebuild-faces`：`computeFaceOrders` 失败时用重建后的 fold 再试；
  成功时 `rebuiltFaces:true`（`--out` 写重建后的 fold）。
- **抽样 20 个 vf-undefined 文件**：2 个直接 ok（airplane、Carved_Cylinder）、部分推进到 constraints 阶段，
  其余仍 vf-undefined（face 图不连通 — 重建也修不了）。
- 新 `tests/unit/rebuild-faces.test.js`（2 例）→ **110 suites / 1191 tests** · v2.150.0。

## [2.149.0] - 2026-12-26

### test(sweep): 全量样本 sweep（204 个 .fold）+ 修 3 类崩溃（no-faces / 死循环 / 越界边）

- **全量 sweep** 204 个 `.fold`（templates 20 · corpus-normalized 78 · corpus-rebuilt 77 · examples · 根目录 · boxpleat bp）:
  - `analyze` 203/204 → **204/204**（修 goldfish.fold）
  - `solve-mv`：可行 68 · 正常返回 200（4 个 fail：2 超时 + 2 坏数据）
  - `layer-order`：ok 20；**崩溃 70 → 0**（全变干净的 `ok:false`）
- **3 类崩溃修复**：
  1. `buildContext`：IO 调与后续包 `try/catch`；`FV` 空 → `folded-state:no-faces`（原 `undefined is not iterable`，34 例）
  2. `V_FV_2_VV` 的 `while` 死循环（face 朝向不一致 → next 图成环 → push 到 16.9 亿 → V8 fatal，21 例 rebuilt）：
     加 visited guard → 这些文件改报 `import:Cannot set properties...`（face 边不在 edges_vertices，clean 错误）
  3. `FoldAnalyzer` 构造器：edges 端点越界（`goldfish.fold` 引用 vertex 13 / 只有 0..12）→ 过滤 + `invalidEdgeIndices`；
     `findTJunctions` 也加端点判空
- 新 `tests/unit/defox-guards.test.js`（3 例）→ **109 suites / 1189 tests** 全过
- `src/solver/defox/README.md` 记本地补丁（V_FV_2_VV guard）· v2.149.0。

## [2.148.3] - 2026-12-26

### fix(fold-merge/fold-diff): 2D FOLD 的 dist 成 NaN（merge 静默 no-op）+ 单边修改分支写反

- **`fold-merge.js` / `fold-diff.js` 的 `dist()`**：`Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2])` 对 2D 坐标（无 z）→ NaN
  → 所有 `d < tolerance` 为 false → merge 变成静默 no-op（一切当「没改」）。缺 z 按 0 算。
- **`mergeVertices` 的「仅一方改」条件写反**：`else if (oursDist < threshold)` 注释写 “only ours moved”，但那表示 ours 没动
  → 单边修改永远取 base。对调后：only-ours → ours · only-theirs → theirs；delta / average 也做 2D z 兜底。
- 测试：新 `tests/unit/fold-merge.test.js`（6 例）· `fold-diff.test.js` +2 例（2D 回归）→ fold-merge 覆盖 **0.42% → 76.95% Stmts**
- 全量覆盖：Statements 68.23% → **69.13%** · Lines 68.91% → **69.88%** · Functions 76.57% · Branches 59.2%
- 108 suites / **1186** tests · v2.148.3。

## [2.148.2] - 2026-12-26

### test(coverage): 补 crease-pattern-validator / fold-v2 单测 · 全量覆盖升至 68.9% · 修 STATUS 过期行

- 新 `tests/unit/crease-pattern-validator.test.js`（8 例）→ 该文件覆盖 **0.35% → 82.15% Stmts / 84.28% Lines**
- 新 `tests/unit/fold-v2.test.js`（5 例）→ 该文件覆盖 **0.6% → 45.05% Stmts / 48.48% Lines**
- 全量 unit 覆盖：Statements 66.66% → **68.23%** · Lines 67.25% → **68.91%** · Functions 74.62% → 75.85% · Branches 56.65% → 58.4%
- `docs/STATUS.md` 修过期行：e2e（20 用例 → 22/22 本地 sim）· git（HEAD `ed7dd86`/tag `v2.127.0` → 最新 tag `v2.148.1`）·
  补「覆盖率」行
- 107 suites / 1178 tests · v2.148.2。

## [2.148.1] - 2026-12-26

### docs: COMMAND-REFERENCE 补新命令 + README 本地模拟器用法

- `docs/COMMAND-REFERENCE.md` 新增：`import`（.svg/.cp → FOLD）· `cp`（最小 CP 编辑器）· `pipeline`（8 门 + `--auto-solve`/`--search`/`--three`/`--video`）·
  `piece-match` · `sim-serve`。
- `README.md`：新增「本地 OrigamiSimulator（v2.146.0）」用法（`~/.origami/simulator` · `sim-serve` ·
  `ORIGAMI_SIM_BASE/DIR/PORT`）；更新「已知约束」里过时的「仍要打开 origamisimulator.org」说法。
- v2.148.1。

## [2.148.0] - 2026-12-26

### feat(deliver): 分步解说稿 `steps.md`（G-OUTPUT-DELIVER done）+ G-* 定档

- `deliver` 新增 **`<base>.steps.md`**（文字解说，与 steps.svg 同批 `stepIndices`）：头（顶点/面/边 · 目标折角 M/V ·
  取样）；每步写「折叠深度 max|z| · 离开平面的顶点数 · 本步新增顶点」。
  新增 `buildStepsMarkdown(frames, options)`（导出）；report 加 `artifacts.stepsMd` / `bytes.stepsMd`；
  pipeline **G6 deliver** 现在要求 stepsMd 非空并在 detail 里带其字节数。
- 测试：`deliver.test.js` +2（steps.md 断言 · buildStepsMarkdown 直测）；`pipeline-chain` e2e 加 `.steps.md` 断言。
- **G-\* 定档**（`docs/GOALS.md`）：G-INPUT · G-SOLVER-MV · G-SOLVER-FO · G-OUTPUT-FOLD · G-OUTPUT-DELIVER ·
  G-PIPELINE → **done**；G-SOLVER-GLOBAL 仍 partial（Akitaya → backlog）。
- 105 suites / 1165 tests · e2e 22 · typecheck 0 · v2.148.0。

## [2.147.0] - 2026-12-26

### decide + test: 12 周路线重排 · 全链 e2e · Akitaya→backlog · dinosaur 冻结 · defox re-vendor

- **12 周路线重排**（`docs/GOALS.md` 里程碑）：M1 / M4 → **done**（M1：v2.146.1 input+cp+ORIPA+coverage；
  M4：全链 e2e），M2 剩 Akitaya → backlog，M3 剩成片 → `--three` 3D html（含 frames 动画）+ 新增 `--video`。
- **全链 e2e**：`tests/e2e/pipeline-chain.test.js` —— `sample-crane.fold --auto-solve --three`（产物：animation.svg /
  steps.svg / preview.html / 3d.html）· `generate crane → crane.svg → pipeline --auto-solve --three` → PASS（2 条，1.0 s）。
- **pipeline `--video`**：透传 deliver 的 mp4 输出（Playwright + FFmpeg）。
- **Akitaya CSP → backlog**（船长裁）：现有 `global-flatfold` 枚举搜索够用；`solution-limit` 现在带
  `inconclusive: true`（「信息不足」≠「不存在」）。
- **dinosaur-cp 36 顶点 → 冻结**（船长裁）：expected-fail fixture；根因 = COrigami packing 与 BP junction 模型不兼容。
- **`scripts/defox-revendor.js`**：从 `~/文档/defox-source/src/flatfolder` 重放 ESM→CJS 转换（dry-run 9/9 same；`--write` 写回）。
- 「点 flaps 返回 0」未复现（dinosaur 点 flap 布局 6 junction / 4 valid）→ STATUS 标 stale。
- 105 suites / 1164 tests · e2e 22（20+2）· typecheck 0 · v2.147.0。

## [2.146.1] - 2026-12-26

### docs+test: 补齐 G-INPUT 验收（ORIPA 可读实测 · cp-editor 覆盖率）+ GOALS 里程碑更新

- **ORIPA 可读**：`origami cp` 产出的 `.fold`（正方形+对角线 4V/5E/2F）→ ORIPA CLI `-f out.fold -a`
  读入并折叠成功（输出 953 B）。
- **cp-editor 覆盖率**：补 2 个用例（角平分线命中「边中间」→ 新建顶点+切边；addLine 新建 2 个顶点）
  → Stmts **93.57%** · Lines **100%** · Funcs **100%** · Branch 71.11%。
- `docs/GOALS.md`：G-INPUT 现状 补「ORIPA 可读 ✅ / 覆盖率」；里程碑 **M0 done**（v2.138.0）、
  M1 / M3 / M4 → partial。
- 105 suites / **1164** tests 全过 · v2.146.1。

## [2.146.0] - 2026-12-26

### feat(local-sim): 全部本地化 —— 本地 OrigamiSimulator 取代 origamisimulator.org

- **`~/.origami/simulator/`**：OrigamiSimulator（MIT，Amanda Ghassaei）静态站副本（去 `.git`）；**`index.html` 里的 Google Analytics gtag 已删**。
- 新 **`src/utils/local-sim.js`**：`getBaseUrl()`（`ORIGAMI_SIM_BASE` → 本地 `~/.origami/simulator` → 线上兜底）·
  `ensureLocalSimServer()`（127.0.0.1:8765 懒起静态服 · `unref()` 不挂进程）· `startLocalSimServer({port,unref})` ·
  `hasLocalSim/isLocal`；env：`ORIGAMI_SIM_BASE` / `ORIGAMI_SIM_DIR` / `ORIGAMI_SIM_PORT`。
- 5 处 `BASE_URL` → `getBaseUrl()`：`src/index.js` · `utils/browser.js` · `utils/presets.js` · `utils/preset-cache.js` ·
  `commands/remote-verify.js`（浏览器 launch 前 `ensureLocalSimServer()`）。
- 新命令 **`origami sim-serve [--check] [--port n]`**（看状态 / 起本地静态服）。
- **修 bug**：`load --file` / `screenshot` 的 `Import SVG` 按钮只判 `count()>0` 就 click → `.fold` 不弹 SVG 对话框、
  按钮不可见 → 30s 超时。改成 `isVisible()` 之后才点。
- 实测：`load --preset cranes` **69s → 8.6s** · `screenshot` 4.5s · **e2e 20/20 通过（67s）**（原来 500s 跑不完）。
- 测试：BASE_URL 断言改 `getBaseUrl()`（4 个测试文件）· 105 suites / 1162 tests · `typecheck` 0 errors。
- 数字：commands 50 · srcFiles 175 · srcLines 45,256 · v2.146.0。

## [2.145.5] - 2026-12-26

### docs: STATUS 清掉已办事项（oracle / pipeline / tag）+ tag v2.145.4

- `docs/STATUS.md`：缺口 #1 更新（ORIPA 实测 ✅、GUI 网页版 `docs/cp-editor.html`）· P0「faceOrders 无独立 oracle」
  → ✅ ORIPA 对照一致 · 待决 #4「pipeline 接 solver」已办删掉 · #6 第二 oracle ✅ · #5 发布线（tag v2.143.0 已建）。
- **tag `v2.145.4`**（annotated，已 push）。
- e2e 在线尝试：`origamisimulator.org` 当前可达 → `node tests/e2e/run-e2e.js` 跑 >500s 仍未结束（jest `testTimeout=180s`）→ 放弃；
  仍按 `E2E_OFFLINE=1` 的 11 passed / 9 skipped 记。

## [2.145.4] - 2026-12-26

### chore(types): TS 36 → 0 —— 全量 `checkJs` 通过（`tsconfig include = src/**`）

- 修最后 36 个 checkJs 错误：
  - `remote-verify`（`Element.offsetParent/innerText` → cast）· `template`（重名 `CommercialRenderer` → 别名）
  - `crease-pattern-generator-v3`（options JSDoc 改可选 · `metadata.type` cast · `saveSVG` 补 JSDoc）
  - `solver/defox/index.js`（`inferFaceOrders` 的 `@returns` 改成合法 TS 联合**（原来写 `{...}` 里的 `...` 不是 TS 语法）** ·
    `ctx.error` / `P.length` cast）
  - `cp-editor`（cp 参数类型）· `face-binding`（options 字段可选 + `offset`）· `face-overlap`（+`connectedComponents`/`badIncidence`）
  - `intent-recognize`（`LEXICON` JSDoc 元组类型 · plan cast · `@returns` 补字段）
  - `fold-simulator`（`accum.firstTransformed` 类型）· `procedural-texture`（getContext cast）· `template-transform`（`gap` 可选）
  - `commercial-renderer`（`window.outputData` cast）· `crease-pattern-validator`（`skipFaceValidation` 可选）·
    `dieline-parser`（删冗余 `module.exports.DielineParser`）
- **`tsconfig.json` include 扩到 `src/**/*.js`** → `npm run typecheck` 全量通过（**0 errors**）。
- 105 suites / 1162 tests 全过；srcLines 45,080 · v2.145.4 · STATUS 的 TS 债项抹掉。

## [2.145.3] - 2026-12-26

### chore(types): TS 95 → 36（逐文件修 JSDoc / 加 cast / 抽 helper）

- `utils/dieline-pdf-exporter.js`：`this.constructor.mmToPt(...)` → 模块级 `mmToPt()` 函数（TS 里 constructor 是 Function 类型）· −11
- `src/index.js`：`page.evaluate` 里的浏览器 `globals` / `Element.value` / `btn.click` → `/** @type {any} */` cast · −15
- `boxpleat/grid-size.js` · `packing.js` · `solving.js`：`StickFigure` 类型（InstanceType/typedef）、`bumpedForSymmetry`、
  segments/ridgeEnds 的返回类型放宽 · `commands/fold-simulate.js` 重名 `SpringMassSolver`（别名）
- 一批小 cast：`cp-edit` `hit.point` · `deliver` `window.showFrame`/`mapped.*` · `fold-stl` `String(out).match` ·
  `fold-helpers` `options.debug` · `fold-import` `r.errors`/`r.stats.*` · `generate` mapped.* · `intent` candidateTemplates ·
  `layer-order` s.reason · `bind` 补 `uv` · `api/server.stop()` 加 `@returns {Promise<void>}` · `face-binding` 补 `options.scale`
- 105 suites / 1162 tests 全过 · srcLines 45,072 · v2.145.3（TS 剩 36）。

## [2.145.2] - 2026-12-26

### chore(types): TS 119 → 95（JSDoc 补字段 + 类型收窄）

- `boxpleat/assignment.js`：`analyzeVertex` 返回补 `boundary` · `solveAssignment` options 补 `relaxUnsatisfiable` ·
  返回补 `infeasibleVertices` / `selfCheck`。
- `solver/defox/index.js`：`computeFaceOrders` 的 `@returns` 写成可判别联合（`ok: true` / `ok: false` 两分支带各自字段）。
- `commands/pipeline.js` / `solver/global-flatfold.js`：给 TS 收窄失败处加 `/** @type {any} */` cast。
- 全量 `checkJs`：**119 → 95 errors**；抽查 26 测试通过；srcLines 45,061 · v2.145.2。

## [2.145.1] - 2026-12-26

### docs: ORIPA faceOrders 对齐成功（oracle 验证通过）；TS 133 → 119

- **ORIPA 对照达成**：读 ORIPA 源码 `FoldedModelElementConverter.toFaceOrders`（`g.isFaceFront()` 为假时翻号）+
  用折叠后 `faces_vertices` 的 signed area 当 `isFaceFront` 代理 → 24 种 face 置换里找到匹配
  （`frontPositive=true`，perm `[2,1,0,3]`）→ **6/6 与我们的 `layer-order` 一致** → 更新 ORIPA 研究笔记。
- **TS 133 → 119**：删 13 行冗余 `module.exports.X = X`（TS2309）· 4 个文件加
  `/** @typedef {import('commander').Command} Command */`。
- 测试抽样 20 通过（pipeline / cp-edit / crease-import）；srcLines 45,051 · v2.145.1。

## [2.145.0] - 2026-12-26

### chore(types): 336 → 133 —— 78 个 vendor/port 文件加 `// @ts-nocheck`；ORIPA faceOrders 对照排查

- **TS 类型债**：对 `src/solver/defox/*`（除 index.js）和 `src/boxpleat/bp/**` 共 **78 个** vendor/port 文件加
  `// @ts-nocheck`（它们是上游的忠实镜像，不为类型妥协）→ 全量 `checkJs` **336 → 133 errors**（余 133 全在自家代码，
  最大头是 `src/index.js` 15 · `defox/index.js` 12 · `dieline-pdf-exporter.js` 11 · `commands/pipeline.js` 6 …）。
- **ORIPA faceOrders 对照**：先把我们 4 面的 face id 对 ORIPA 的 face id 做 24 种置换穷举 → 无一恰好同/反（最好 5/6）。
  查 ORIPA 源码 `FoldedModelElementConverter.toFaceOrders`：**`g` 为背面时号要翻**（`if (g.isFaceFront()) upper→+1 else -1`）——
  与我们的 `Ff` 翻转同源 ⇒ 直接比必须先对齐「面朝向 / 编号」；留作下一步（oracle 已能跑，差最后一步映射）。
- 105 suites / 1162 tests 全过；`STATUS` TS 行更新、srcLines 45,060 · v2.145.0。

## [2.144.0] - 2026-12-26

### docs: ORIPA CLI 实测 + dinosaur 补线尝试 + GUI CP 编辑器

- **ORIPA 实测**：装 JDK21（Temurin，无 sudo，TUNA mirror → `/tmp/jdk-21.0.13.1+2`）+ `oripa-zh`（`oripa-1.79-all汉化.jar`）；
  发现 ORIPA 有 CLI 模式：`java -jar oripa.jar <input.fold> -f <out.fold> -a`
  - `examples/sample-crane.fold` 原样 → `Input crease pattern is not locally flat foldable.`（与我们 Maekawa 判定一致）
  - 经 `solve-mv` 后 → 折叠成功（`out.fold` 1566 B，`file_frames[0].faceOrders` 6 对）
  - 两边 face 编号 / 符号语义未对齐（ORIPA 折叠后重排）→ 留「对照映射」下一步
  - 新增 `docs/research/2026-12-26-oripa-cli-verification.md`（+ INDEX 登记）
- **dinosaur-cp 36 顶点**：试自动补线 — 17/27 奇度有「补到已有顶点」的解；加边后 36 → **31/32** 但
  **Kawasaki 9 → 17/21**（偶度化后的顶点露出不平衡）→ 自动补线不够 → 要重画设计（STATUS 缺口 #3 更新）
- **GUI CP 编辑器（最小）**：`docs/cp-editor.html` —— 单文件 canvas（点选放点/连线 · M/V/B · 导出 .fold）
- 本轮未动：TS 剩余 336。105 suites / 1162 tests 未变 · v2.144.0。

## [2.143.1] - 2026-12-26

### chore(types): TS 类型债 −22 errors；`tsconfig include` 扩到 6 模块 + tag v2.143.0

- 修 checkJs 错误（均为 JSDoc 类型标注，无行为改动）：`fold-analyzer.js` 17 · `crease-pattern-2d.js` 3 · `svg-crease-parser.js` 2
  - `validateFlatFoldability(options)` 调用去掉多余实参；`detectSymmetry` 的 `symmetries` 加 JSDoc（含 `axis`）；
    `analyzeLayers` 的 `result` 加 JSDoc（含 `faceOrders?`）· `facesPerLayer: Record<number,number>`；
    `analyzeHoles` 的 `Array<{...}>` → `Array<object>`；`analyzeFaceNormals` result 加 JSDoc（`signedAreaSum` 元组）；
    删掉重复的 `module.exports.FoldAnalyzer`；
    `checkLocalFlatFoldability`：`sk.skippedOddValence` 断言 any（`/** @type {any} */`）· `d.m/d.v` → `d.M/d.V`
    （此前读的是不存在的字段 → undefined）；`svg-crease-parser`：`parseFloat(tokens[++i] || 0)` → `'0'`
  - `tsconfig include` 扩到 `src/types` + 5 模块（`face-orders` · `piece-match` · `crease-pattern-2d` · `svg-crease-parser` · `fold-analyzer`）
    → `npm run typecheck` 通过；全量 src `checkJs` 基线 **346 → 336 errors**。
- **tag `v2.143.0`**（annotated，已 push）：master 自 v2.71.5 之后首个 tag（`v2.127.0` 仍只在 chore 分支）。
- 105 suites / 1162 tests 全过；`STATUS` P1 去掉「tag 落后」；srcLines 44,982 · v2.143.1。

## [2.143.0] - 2026-12-26

### feat(cp): 最小 CP 编辑器 `origami cp`（G-INPUT `todo → partial`）

- 新 **`src/utils/cp-editor.js`**：`newSquareCP`（4 顶点/4 B 边）· `addLine`（端点吸附已有顶点/新建；
  零长、重复边被拒）· `angleBisector`（两条关联边的角平分线 → 射线求交 → 切边/复用端点 → 加边；
  已有该边 / 边不关联 被拒）· `finalizeCP`（T-split → `extractPlanarFaces` → `vertices_edges` → `edges_foldAngle`）。
- 新 **`origami cp`** 子命令组：`cp new [--size]` · `cp line <file> --from x,y --to x,y [--assign]` ·
  `cp bisector <file> --vertex n --edges a,b [--assign]` · `cp finalize <file>`（都带 `-o` / `--json`）。
- 实测：`cp new` → 4V/4E/1F；`cp line` 对角线 → 5E/2F；`cp bisector` 角 0 → 命中 (1,1) → 5E/2F；
  `cp finalize` → 完整 FOLD（faces_vertices 已补）。
- 测试 +6（`tests/unit/cp-edit.test.js`）→ **105 suites / 1162 tests** 全过。
- `docs/GOALS.md`：**G-INPUT `todo → partial`**（CLI 版，无 GUI）；`STATUS` 能力表加「编辑」行。
- 数字：commands 49 · srcFiles 173 · srcLines 44,970 · v2.143.0。

## [2.142.0] - 2026-12-26

### fix(defox): 空 `faces_vertices: []` 崩 + 大图（flat-crane 1069 FO）进单测

- **修 bug**：`faces_vertices: []`（空数组）→ DEFOX `io.js` 走「有 faces」分支 → `FV[0]` undefined → `M.expand` 崩。
  `buildContext` 现在把空数组当「没有 faces」（删 key 让 IO 按边重建）。实测 `flat-crane.fold`（64V/133E，faces []）
  不再 throw → `presolve assign-error`（合理结论）。
- **大图单测**：新增 `tests/fixtures/flat-crane.cp`（3461 B，来自 origami-simulator 预设 flat-crane.svg）+
  `tests/unit/defox-big-graph.test.js`：`cpToFold` → `dropFacetEdges` → `computeFaceOrders` → **FO 1069**（333 ms）；
  另测空 faces 不崩。
- `tests/fixtures/` 新目录（第一个 fixture）。
- **TS 探针**：把 `crease-pattern-2d.js` / `svg-crease-parser.js` 加进 `tsconfig include` 会带出 `fold-analyzer` 的 17 个
  错误（合计 22）→ 本轮**不扩**，留类型债（`tsconfig include` 仍 = types + 2 模块）。
- 测试 **104 suites / 1156 tests** 全过；`STATUS` 去掉「大图未进单测」债项；srcLines 44,671 · v2.142.0。

## [2.141.0] - 2026-12-26

### fix(defox): F（facet）线兼容性 — `layer-order --drop-f`（`dropFacetEdges`）

- **复现**：`origami import flat-crane.cp` → 64V / 133E / 70F（含 4 条 F 线）→ `layer-order` 报
  `presolve: assign-error (taco-tortilla)`；同 CP 去掉 F 线 → ok（faceOrders 1069）；F→U / F→B 试过都无效。
- **修**：`src/solver/defox/index.js` 新增 **`dropFacetEdges(foldData)`**（删 `edges_assignment==='F'` 的边 →
  `extractPlanarFaces` 重建面）；`layer-order --drop-f` 用它 → **faces 66 · faceOrders 1069 · solutions 5**。
- 测试 +2（`tests/unit/defox-drop-f.test.js`）→ **103 suites / 1154 tests** 全过。
- `docs/STATUS.md`：缺口 #4「F 线」标 ✅ 有解；P0 技术债去掉「F 线崩只 catch」。`srcLines` 44,663 · v2.141.0。

## [2.140.0] - 2026-12-26

### feat(solver): `global-flatfold` 搜索（G-SOLVER-GLOBAL `todo → partial`）+ `--search`

- 新增 **`src/solver/global-flatfold.js`**：`findFlatFoldableAssignment(foldData, {limitSolutions=200})` ——
  DFS 枚举本地合法 M/V 赋值（`enumerateVertexPatterns`）→ 用 `computeFaceOrders`（DEFOX 3-state CSP）当判据 →
  第一个通过即返回（witness 全局可平折）。**指数级搜索**（Akitaya 多项式算法未做）。
- **`layer-order --search`**（`--search-limit`）：computeFaceOrders 失败 → 搜替代赋值；成功时 `--out` 写含新赋值+faceOrders 的 fold。
- **`pipeline --auto-solve --search`**：solve-mv 首解 → layer-order 失败 → 搜索 → 实测 crane 变绿：
  `G5c faceOrders: 120 entries · invalid 0 · self 0 · conflict 0 · cyclic false` → verdict PASS。
- 实测：crane 第 **5** 个一致解通过（tried 5，47 ms）；另发现 **`generate crane` 的原生赋值本来就能过**
  （`layer-order crane.fold` → FO 120）—— 是 `solve-mv` 换了赋值之后才失败（`solve-mv` 只看局部）。
- `docs/GOALS.md`：**G-SOLVER-GLOBAL `todo → partial`**；`STATUS` 缺口 #7 标注有解（`--search`）。
- 测试 +2（`tests/unit/global-flatfold.test.js`）→ **102 suites / 1152 tests** 全过；srcFiles 171 / srcLines 44,635。

## [2.139.0] - 2026-12-26

### feat(pipeline): 三段串联 — `.svg`/`.cp` 输入 + `--three` 3D HTML（G-PIPELINE todo → partial）

- **`pipeline` 输入支持 `.svg` / `.cp`**：新 `loadPipelineInput()`（`.fold` 走 JSON.parse；`.svg`/`.cp` 走 `crease-import`）
  → 一条命令即可 `input → solver → output`。
- **`--three`**：`buildFrames` + `generateWebGLHTML` 写 `<name>.3d.html`（Three.js 3D；带帧动画）；
  `runPipeline` 返回 `three` 路径。`fold-webgl.js` 导出 `generateWebGLHTML`；`pipeline.js` 导出 `loadPipelineInput`。
- 实测全链：`origami pipeline examples/sample-crane.fold --auto-solve --three -o out/`
  → 8 门 PASS + `<name>.3d.html`（16,854 B）+ animation/steps/preview；
  `origami pipeline crane.svg --auto-solve --three` → 8 门 PASS（G5c N/A：crane layer-order 仍 assign-error，见 STATUS 缺口 #7）。
- `docs/GOALS.md`：**G-PIPELINE `todo → partial`**；G-OUTPUT-FOLD 现状 加 `--three`。
- 测试 +2（loadPipelineInput svg · pipeline --three）→ **101 suites / 1150 tests** 全过；srcLines 44,494。

## [2.138.0] - 2026-12-26

### feat: 类型层起步（GOALS M0）+ `origami import`（.svg/.cp → FOLD，G-INPUT）+ crane layer-order 定位

- **`src/types/`**（GOALS M0）：`fold.d.ts`（`FoldData` / `Point` / `FaceOrder` / `EdgeAssignment` / `CreasePattern` / `FoldedState`）·
  `solver.d.ts`（`AssignmentResult` / `FaceOrdersResult` / `FaceOrdersCheck` / `PipelineGate`）· `index.d.ts` barrel；
  每个字段注了来源（FOLD v1.2 规范 / 本仓库读写处）。
  - 新增 `tsconfig.json`（`allowJs` + `checkJs`）+ devDeps `typescript`(7.1.2) · `@types/node`；
    `package.json` 加 `"typecheck": "tsc --noEmit"`。
  - **include 目前只含 `src/types` + 两个零错误模块**（`utils/face-orders.js` · `utils/piece-match.js`）→ 通过；
    全量 src 的 `checkJs` **基线 346 errors** 已量出（记入 STATUS 技术债，逐步扩 include）。
  - `piece-match.js` 的 `opts` JSDoc 类型化（4 个 TS2339 修掉）。
- **`origami import <file.svg|file.cp>`**（G-INPUT 第一步）：新 `src/utils/crease-import.js`
  （`svgToFold` —— 读 generate 的 `<g id="creases">`+ 颜色：红M 蓝V 黑B 灰F；`cpToFold` —— ORIPA/DEFOX `.cp` 文本，
  type 0=U 1=B 2=M 3=V 4=F）+ `src/commands/fold-import.js`（`-o out.fold` · `--json`）。
  导入后做 T-split 再 `extractPlanarFaces`（生成器 svg roundtrip：crane 13V/28E/16F ✓）。
- **② crane → layer-order `presolve: assign-error (taco-tortilla)` 定位**：**不是几何不可能** ——
  穷举本地合法赋值（5 个内点，本地模式 112/8/8/8/8）→ 第 **5** 个一致解通过 DEFOX（FO 120 条）。
  即 `solve-mv` 的「第一个解」不是全局可平折；**本轮不修**（记 STATUS 缺口 #7）。
  另测 5 个预设：fish ✓·miura ✓·tiger ✓ · star ✗·crane ✗（同样 taco-tortilla）。
- 测试：+5（`tests/unit/crease-import.test.js`）→ 全量 **101 suites / 1148 tests** 全过；`npm run lint` 0 err。
- 数字：commands 48 · srcFiles 170 · srcLines 44460 · v2.138.0；`docs/STATUS.md` / `GOALS.md` 已同步。

## [2.137.15] - 2026-12-26

### fix(wiring): T-split 补面覆盖 + pipeline `--auto-solve` + lint 修好 + 清死代码 + faceOrders 口径

- **T 型接点切边**（`splitEdgesAtVertices` in `crease-pattern-2d.js`，`normalizeCreasePattern` 的 crossings 步之后调）：
  `detectCreaseCrossings` 把「顶点落在边内部」归 endpoint-touch，`splitCreasesAtCrossings` 不切 → `extractPlanarFaces`
  看不到断点。实测 `generate crane`：faces 只盖 **9/13**（4 个 deg1 悬空点落在边界边上）→ 切后 **13V / 28E / 16F，盖 13/13**。
- **`pipeline --auto-solve`**（可选）：先 `solveAssignment`（solve-mv）→ `computeFaceOrders`（layer-order）→ 再验门；
  返回 `autoSolve: { mv, faceOrders }`；G5c 失败时 detail 写 `N/A (no faceOrders; layer-order failed: …)`。
  实测：sample-crane 原样 **FAIL**（G4 Maekawa 1 违规）→ `--auto-solve` 后 **PASS + G5c 6 条 faceOrders**。
- **lint 修好**：`eslint` 进 devDependencies（^10.17.0）+ 新增 `eslint.config.js`（最小 flat config，仅解析级）
  → `npm run lint` 现在能跑：0 errors / 2 warnings（2 条 unused eslint-disable）。
- **删死代码**：`src/crease-pattern-generator.js`（244L，无 require）· `src/solver/defox/{solver2,nath}.js`（未接线）
  + `tests/unit/defox-ui-helpers.test.js`；`src/solver/defox/README.md` 11→9 文件。
- **字段口径**：`fold-analyzer.analyzeLayers()` 现在也认 FOLD 标准 `faceOrders`（新增 `faceOrdersToLayers`
  in `face-orders.js`：`[[f,g,s]]` → 每面层号；有环 → null）；原 `face_orders` 仍支持。
- 测试：+3（face-orders 2 · pipeline auto-solve 1）；全量 **100 suites / 1143 tests** 全过。
- **新发现（未修，记 STATUS 缺口 #7）**：T-split 后 `generate crane` → `layer-order` 过了 `vf-undefined`，
  但 `presolve: assign-error (taco-tortilla)` —— 该 M/V 赋值不是全局可平折。

## [2.137.14] - 2026-12-26

### feat(piece-match): OrigamiPieceFinder 形状检索移植（作者授权）+ 新命令 `piece-match`

- **授权**：rayna 2026-12-26 声明为作者并授权「可自由使用」→ `docs/research/2026-12-26-origami-piece-finder.md`
  `status: reference → adopted`；`docs/INDEX.md` 参考项目/融合表 加 OrigamiPieceFinder → ✅ 已 port。
- **`src/utils/piece-match.js`**（零依赖 CJS 重写，不搬 Java 字节码）：`parsePieceData`（`v x y` / `n i j k`）·
  `normalizeShape`（外接框归一）· `rotatePolygon`（10° 步进）· `pointInPolygon` ·
  `xorAreaRatio`（64×64 栅格近似原版 Area XOR → Jaccard 距离）· `similarity` · `rankCandidates`（top-N）
- **CLI**：`origami piece-match <outline.json> --library <candidates.json> [--top --angle-step --grid --json]`
- **`scripts/opfinder-db-to-json.py`**：opfinder `db/*.db`（sqlite）→ candidates JSON
- **实测**：1fold（4 条）自匹配 `score=0`；2fold（37 条）0.43 s 出 top-5
- **测试**：`tests/unit/piece-match.test.js` 12 例 → 全量 **101 suites / 1143 tests** 全过
- **STATUS**：commands 46→47 · srcFiles 169→171 · srcLines 44214→44504 · unitSuites 100→101 · unitTests 1131→1143
  （`docs/GOALS.md` 注明属 G-INPUT 的「检索」路径，G-INPUT 仍 todo）
- **没搬**：`HuMoments`/`MomentMatch` · `ColoredAreaMatch` colored/white 层 · `Diagram.fold` 折叠回放

## [2.137.13] - 2026-12-26

### docs(research): OrigamiPieceFinder 的 Gitee 汉化仓库核查

- clone `https://gitee.com/wenchengzhiyi/origami-piece-finder-zh` → `/tmp/origami-piece-finder-zh`（35 MB，2 commits，2026-10-14）
- **也没有源码**：`opfinder_1.0_win.zip`（2011 原版 13 MB）+ `OrigamiPieceFinder1.0-汉化定版.jar`（5 MB fat-jar，3696 条）+ docs/许可/截图
- 「汉化」= 只改 4 个 class（2026-06-08）：`StringResource_en`(3397→3362) · `SuggestFrame`(13060→13123) ·
  `PrintFrame`(7893→7929) · `MainFrame`(5273→5273)；机制 = 启动固定 `-Duser.language=en`，加载被改成中文的 `StringResource_en`
- 授权：原软件**无开源许可**，README 写「仅供学习、研究、个人使用，严禁商用」
- 小坑记进笔记：README 推荐的 `opfinder_1.0_win.zip` 是 **2011 原版（未汉化）**，中文界面在 `汉化定版.jar` 里
- 更新 `docs/research/2026-12-26-origami-piece-finder.md`（source 加 gitee URL + 新节）

## [2.137.12] - 2026-12-26

### docs(research): OrigamiPieceFinder 代码级补充（`~/下载/opfinder_1.0_win/opfinder-1.0/`）

- 发布包：50 个 `.class`（无 `.java`，本机无 JDK → Python 解析 class 文件头/方法表）。
- 包结构：`opfinder` 9 · `opfinder.matching` 6 · `opfinder.geom` 8 · `opfinder.comp` 22（Swing UI）· `opfinder.file` 5。
- 关键类：`Database`（SQLJet，`origami(id,prev,data)`）· `Matching`（`compare/insertSort/calcSumOfArea/setAngleAndScale`）·
  `MomentMatch`（Hu 矩，RetrievalPanel 用）· `ColoredAreaMatch`（whole/colored/white Area XOR）· `ColoredMomentMatch`（死代码）·
  `HuMoments` · `Diagram`（`fold/setZvalues/setFacesSide/reconstruct/…`）· `GeomUtil` · `RetrievalPanel.retrieval`。
- **4 个 db 用 sqlite3 直读**：1fold **4** · 2fold **37** · 3fold **1,507** · 4fold **136,284**
  （论文表 4 / 37 / 1,505 / 139,844 → 3fold 差 2、4fold 差 3,560）。
  `data` = `v x y` + `n i j k` 行；**prev 链 100% 可达**（无悬空）→ 可回溯折叠步骤。
- 枚举（建库）**不在 1.0**（无 generator 类 + 论文自述未实现）→ 只有检索。更正旧说法：`.class` 可做**类-方法级**（无源码）。
- 更新 `docs/research/2026-12-26-origami-piece-finder.md`（source 加本机路径）。

## [2.137.11] - 2026-12-26

### docs(research): OrigamiPieceFinder 1.0 研究（旧调研只有一行 → 补齐到算法级）

- 新增 `docs/research/2026-12-26-origami-piece-finder.md`（据官方页 + 论文 インタラクション2011 + 微信文章）：
  - 它是 **Windows 桌面 Java 程序**（不是网页）；**检索**（预枚举 ≤4 歩折叠 139,844 个形状 / 70.9 MB 库 → top-20）
    而不是生成；输入 = 轮廓多边形 + 彩色区域 + 五官部件；相似度 = 外接框归一化 + 10° 旋转 + XOR 面积；
    聚类 145 代表（线性 440s → 聚类 0.6–3.8s，且会漏检）；每条库记录带父指针可回溯折叠步骤。
  - 结论：与我们 INPUT「给参考 → 出方案」**理念契合，路径不同**（检索 ≠ 生成）；可借 3 点
    （输入模型 / XOR 相似度 / 聚类两阶段检索）；闭源 → 不能做模块-函数级逆向。
  - 旧 `2026-12-25-origami-11-software-module-survey.md` 里它只有一行（无前后端/模块级）→ 本笔记第一次补到算法级。
- `docs/INDEX.md` 登记；`doc-check` 过。

## [2.137.10] - 2026-12-26

### docs(research): 存量研究资料归档（A 方案）— 17 篇副本进 `docs/research/`

- 从外部各处把**核心分析文档副本**归档到 `docs/research/`（统一加 frontmatter `date/source/status`）：
  - `~/下载/…/research/` 4 篇：`3w2h-plan`(adopted) · `origami-pipeline` · `origami-project-plan` · `origami-survey`
  - `~/文档/Unbuntu_system/origami-survey/` 3 篇：`11-software-module-survey` · `origami-11-survey` · `origami-software-survey`
  - consulting `research/` 9 篇：`origami-vision-decision` · `GRADIENT0-RESULTS` · `packaging-line-audit` · `packaging-window` ·
    `qwen-svg-research-note` · `t066-mature-methods-research` · `t066-tiger-collection-audit` ·
    `t088-boxpleat-fan-parity-preflight` · `video-stepdiagram-to-crease-pattern-proposal`
  - `~/文档/Unbuntu_system/research/t066-cp-mv-assignment-postmortem.md` 1 篇
- `docs/INDEX.md` 新增「已归档副本」表（副本 ↔ 原件）；`docs/research/README.md` 写明「**以 repo 内副本为准**」。
- 仍留外部（未搬）：`t066-baseline-2026-12-16/`（13M 含图）· `.ai-partner/research/` 9 篇旧研究 · `memory/` · `digest/` · `/tmp/origami-survey/` 源码克隆。
- doc-check ✅（links 45 · orphan 38 md · research frontmatter 18）。

## [2.137.9] - 2026-12-26

### docs: 目标对照（GOALS.md）+ docs/research 增量入口 + doc-check 扩到 10 条

- **新增 `docs/GOALS.md`** — 「有没有偏离目标」的对照表：3W2H 的交付物 × 验收判据 × 现状 × status
  （G-INPUT · G-SOLVER-MV · G-SOLVER-FO · G-SOLVER-GLOBAL · G-OUTPUT-FOLD · G-OUTPUT-DELIVER · G-PIPELINE）
  + 里程碑 M0–M4 + 用法规则（对不上 G-* 就补目标或不做；改 status 要带证据）。
- **新增 `docs/research/`**（增量入口）+ `README.md`（命名 `YYYY-MM-DD-slug.md`；必填 frontmatter
  `date` / `source` / `status ∈ adopted|reference|rejected`；4 步增量流程）
  + 首份示例 `2026-12-26-defox-flat-folder-eval.md`（adopted）。
- **`scripts/doc-check.js` 扩到 10 条**：+7 孤儿文档（`docs/**/*.md` 除 INDEX 外必须被 INDEX 提到）
  · +8 `docs/research/*.md` 必须有 frontmatter（date/source）· +9 `GOALS.md` 的 G-* status ∈ {done,partial,todo}
  · +10 INDEX 里的外部路径存在性（warn only，/tmp 易失）。
- `docs/INDEX.md` 加 GOALS / research 入口；`docs/STATUS.md`「相关出口」补两行。
- 实测：doc-check ✅（links 25 · orphan 21 md · research frontmatter 1 · GOALS 7 行）。

## [2.137.8] - 2026-12-26

### docs(license/refs): BP Studio 归属补齐 + INDEX「引入级」图例 + parity README 路径更正

- **`src/boxpleat/bp/LICENSE`** 新增 — BP Studio 的 MIT 原文（Copyright (c) 2020-PRESENT Mu-Tsun Tsai；
  上游 `44e77d4` / v0.8.8）。此前仓库只有 `templates/LICENSE`（Amanda Ghassaei）与 `src/solver/defox/LICENSE`。
- **8 个 sweep 文件补 attribution header**（`Source: ... (MIT)` + `Copyright (c) 2020-PRESENT Mu-Tsun Tsai`）：
  `aaEventProvider` `aaUnion` `chainer` `events` `heap` `intersector` `statusBST` `sweepLine`
  — 此前 69 个 bp 文件里 61 有 header、8 个没有。
- **`docs/INDEX.md` 新增「引入级」图例**：已 vendor / 已 port / 在线 oracle / 只读参考 / 未融合
  （含「代码在仓库？/ 是 npm 依赖？」两列）+ 明写「**没有任何参考项目是 npm 依赖**」；
  融合情况表的状态词改成与图例一致。
- **`tests/parity/README.md`**：`currently at /tmp/bps`（该路径不存在）→ 改成「自行 clone，commit `44e77d4`（v0.8.8）」。
- 附带：`STATUS.md` 的 `srcLines` 44166 → 44214（8 个 header 增加）。

## [2.137.7] - 2026-12-26

### docs(index): 参考资料 / 参考项目 / 项目分析 / 融合情况 登记表

- `docs/INDEX.md` 的「项目外」4 行 → 完整登记：
  - **用户给的参考资料**：微信文章《折纸辅技｜11 款折纸软件汉化版》（`~/下载/mp.weixin.qq.com-…/`）
  - **调研 / 项目分析**：`~/文档/Unbuntu_system/origami-survey/11-software-module-survey.md` · `~/下载/…/research/{origami-pipeline,origami-3w2h-plan,origami-project-plan,origami-survey}.md` · consulting（vision-decision / GRADIENT0 / t066-baseline）+ `t066-cp-mv-assignment-postmortem.md` + memory 12-15/22/25/26 + digest + 语料 + 预设缓存
  - **参考项目源码**：DEFOX/step-folder（`~/文档/defox-source` 215584b）· BP Studio（上游 `44e77d4` v0.8.8，**本机无 checkout**）· Origami Simulator · ORIPA / Oriedita / DeltaMod（`/tmp/origami-survey/`，易失已标注）
  - **融合落点表**：DEFOX → `src/solver/defox/`+`layer-order` ✅ · BP Studio → `src/boxpleat/bp/` ✅ · Origami Simulator → `remote-verify`/presets ✅ · ORIPA 只读 ⚠️ · Oriedita/DeltaMod 未融合 ⚠️

## [2.137.6] - 2026-12-26

### docs: 出口统一（STATUS / INDEX）+ doc-check 工程化

- 新增 **`docs/STATUS.md`** — 「现在是什么状态」的**唯一出口**（machine-checked 关键数字表 + 已落地能力 / 缺口 / 技术债 / 待决策）。
- 新增 **`docs/INDEX.md`** — 文档导航 + 唯一出口表 + 历史快照登记 + 维护规则。
- 新增 **`scripts/doc-check.js`** + `npm run docs:check` — 校验：STATUS 的 version/commands/srcFiles/srcLines 与磁盘一致 ·
  INDEX 链接可达 · 活跃文档不得残留 "N suites / M tests" 过期数字 · README 须链 STATUS。
  CI `.github/workflows/test.yml` 增加 `Docs sync check` 步骤。
- 文档去重 / 校正：
  - README 质量表（27 suites / 660 tests，2026-11-26）→ 删数字，改成指向 `docs/STATUS.md`
  - `docs/VERIFICATION-BOUNDARIES.md` §4：D2「templates 20/20 不合格」作废 — 已由 `8dd1e46`(v2.72.4) 修（2026-12-26 复核 20/20 clean）
  - `docs/COMMAND-REFERENCE.md`：加「命令清单唯一出口 = `origami --help`」+ 补 `solve-mv` / `layer-order` 两段
  - `docs/PROJECT.md` `ARCHITECTURE.md` `RELEASE-CHECKLIST.md` `VERIFICATION-AGAINST-OFFICIAL.md` `origami-simulator-cli.md` + `TESTS.md`：头部加「历史快照」banner
  - `docs/AGENT-SKILL.md`：去掉「v2.67.x，39 命令」过期数字 → 指向 STATUS / --help
  - 新增 `docs/MODULE-MAP.md`（169 文件模块/函数地图）

## [2.137.5] - 2026-12-26

### feat(layer-order): G5c faceOrders 自洽检查 + inferFaceOrders（部分 FO → CSP 校验/补全）

- **`src/utils/face-orders.js`** — `analyzeFaceOrders(faceOrders, nFaces)`：`invalid` / `self` / `conflict` / `cycle`（Kahn 拓扑）。
  pipeline **G5c faceOrders** 改用它：ok = invalid 0 且 self 0 且 conflict 0 且 !cycle；detail 加 `conflict` / `cyclic`。
- **`src/solver/defox/index.js`** — 新增 `inferFaceOrders(foldData, partialFO)`（CSP 校验/补全）与 `faceOrdersToBA0`
  （公式取自 DEFOX `defox/y.js` 的 `Y.FO_Ff_BF_2_BA0`）；抽出 `buildContext()` 供两个入口共用。
  - 实测：sample-crane FO 一致 ok；翻一个符号 → `presolve assign-error`（taco-taco）；3 条部分 FO → 补全为 6 条。
  - 注：上游 `distortionfolder/distortion.js::infer_FO` 调 `X.SE_2_ExE` 等 5 个**不存在的**函数（死代码，实测 grep 0 命中）
    → 没搬它，沿用标准约束路径 `BF_BI_EF_SE_CF_SC_2_BT` 自己拼。
- **CLI** `layer-order` 新增 `--from-fo <json>`（部分 FO → 补全）/ `--verify <json>`（CSP 校验，矛盾 exit 1）；
  `<json>` 接受内联 JSON、`.json` 文件、或带 `faceOrders` 的 `.fold`。
- **vendor** `nath.js` + `solver2.js`（DEFOX UI 层里唯二 UI-free 的块，MIT）→ `src/solver/defox/`（11 文件）。
- 测试：新增 `tests/unit/face-orders.test.js`（6）、`tests/unit/defox-ui-helpers.test.js`（3）；
  `layer-order.test.js` +3（infer 三例）、`pipeline.test.js` G5c +2（conflict / cycle）。
- 文档：`docs/TODO-LEGACY.md` §2 更新（有效平折态求解：部分完成）；README 加 `layer-order` 一行；
  `src/solver/defox/README.md` 更新为 11 文件 + API。

## [2.137.4] - 2026-12-26

### feat(solver): vendor DEFOX flat-folder + `origami layer-order`（faceOrders 求解）

- **`src/solver/defox/`** — DEFOX / step-folder 的 `src/flatfolder/` 核心 9 文件
  （math · note · constraints · avl · parallel · solver · conversion · svg · io），MIT © 2022 Jason S. Ku。
  ESM→CJS 机械转换（只改 import/export，逻辑未动）；`LICENSE` 原样保留 + `README.md` 记来源与坑。
- **`src/solver/defox/index.js` → `computeFaceOrders(foldData, {side, limit, remapFaces})`** — 复刻原 `compute.js`
  的 7 步 actions：IO → Vf/Ff → cell 图 → 变量 BF/BI → 约束 BT/CC → presolve → solve → `FO`（faceOrders）。
  - **face 映射**：DEFOX 的 `M.sort_faces()` 会按面积**原地重排** `faces_vertices` ⇒ 用 faceKey（顶点集合）把
    face id 映回**输入 `faces_vertices` 下标**（`faceMap.defoxToInput`）。
  - 失败分阶段如实返回：`import` / `folded-state`（Vf undefined，面不覆盖全部顶点）/ `cell`（precision）/
    `constraints`（如 F 线触发 BI 缺项）/ `presolve`（assign-error，带约束类型 + 面号）/ `solve`（component-error）。
- **CLI**：`origami layer-order <file.fold> [--json] [--out <file>] [--limit <n>] [--side +|-]`
  - exit 0 = 有解；1 = 任一阶段失败。
  - 前置：几何合法 + M/V 已赋（先跑 `origami solve-mv`）。**它不解 M/V、不修几何**。
- **`scripts/defox-bridge.js`** — bridge 脚本版：`node scripts/defox-bridge.js <in.fold> [out.fold] [--solve-assign] [--json]`
  （可先跑 M/V 求解再求 faceOrders，含 face 映射）。
- **实测**（sample-crane，先 `solve-mv`）：`faceOrders` **6 条** = 严格全序 2 > 0 > 3 > 1；`faceMap` unmapped 0。
  原始 sample-crane（2M2V 非法）→ `presolve assign-error`（taco-taco）。
- **已知坑**：DEFOX 的 F（facet）线会打崩 `add_constraint`（BI 缺项，上游源码留 `debugger;`）——
  官方 flat-crane.svg 带 4 条 F 线 → 崩；剥掉 F 线后同一份 CP → FO 1069 条（246 ms）。
- **仍未验证**：faceOrders 的语义（谁在上）无独立 oracle；DEFOX 与我们的 face 编号只能靠 faceKey 对齐（不保证面顶点序相同）。

### feat(pipeline): 新门 G5c faceOrders

- `pipeline.js` 在 G5b 之后新增 **G5c faceOrders**：有 `faceOrders` 时校验格式
  （`[f, g, s]` · f/g 是有效面 id · s ∈ {-1, 0, 1}）；无则 `N/A (no faceOrders)`（不阻塞）。
- 测试：`pipeline.test.js` 门列表更新 + 新增 G5c 正反用例；新增 `tests/unit/layer-order.test.js`（6 例）。
- 全量单测：**98 suites / 1119 tests 全过**。

## [2.137.3] - 2026-12-25

### fix(report): 量具加固 + 归因补全 + 结论由数据算出（第十三轮大副复核 + 第十二轮遗留 2 项）

第十三轮大副复核总判 **部分成立**（R1/R2/R4/R5/R6/R7/R8 成立，R3 部分成立），3 条新发现全部处置；
同时补销**第十二轮遗留未处置**的 2 项（整改点 5 判定行硬编码、整改点 6 文档侧「整图结论」措辞）。

**R1 量具弱于主张（分母相等 ≠ 顶点集合相等）→ 口径 B+**

- 新增 `src/boxpleat/survivor-baseline.js::buildSurvivorBaseline()`：
  旧口径 B 的前提「survivor 检查集 == after 检查集」**没有实现保证** —— 实现不清理
  before 自带的 U/F/B，本批「before=U/F/B 但求解器赋 M/V」的**冲突边恰好 0 条**才凑巧成立。
  新口径把冲突边对齐成求解器的 M/V ⇒ 检查集相等**由实现保证**，并**返回冲突边清单**。
- 报告改印**逐顶点**检查集对账（不再只比分母个数）：本批 **7/7 逐顶点一致**，
  冲突边合计 **0 条** ⇒ 报告注明「全部闭合 ⇒ 检查集相等是实现保证，不是巧合」。
- 回归锁定：`tests/unit/boxpleat-survivor-baseline-strict.test.js` —— 注入一条冲突边后，
  旧口径 B 的检查集**不再**等于 after（证明旧口径是巧合），新口径仍逐顶点相等。

**R1 补充：量具对 bug#2 类几何污染零鉴别力 → 新增「几何保真探针」**

- 报告新增「几何保真探针」段：把**被实际分析的那张图**与其 JSON 往返副本分别算一次 Kawasaki，
  两者不同 ⇒ 该样本几何判据**依赖 -0 保真**。本批 rings8：图中 -0 **6 个**，
  保 -0 → Kawasaki 违规 0，JSON 往返 → 违规 1 ⇒ 敏感。
- 探针有鉴别力：对 -0 敏感的样本，任何「深拷贝毁 -0」的污染会让两列相等 ⇒ 敏感=否 ⇒ 测试打穿；
  对 -0 不敏感的样本，探针不会报警（但也不构成"安全"证据）。

**R2 atan2 因果式 → 第三版（V8 实测 + rings8 端到端复现）**

- 实测结论：折叠器算射线角用 `Math.atan2(oy - vy, ox - vx)`，**-0 咬人的唯一情形是
  dx 与 dy 同时为 ±0**（重合顶点；rings8 的 v0..v8 九个顶点全部重合在原点）：
  `atan2(±0,-0)=±π` vs `atan2(±0,+0)=±0` ⇒ 该射线翻转 180°。
  `dy ≠ 0` 时 `atan2(dy,±0) === atan2(dy,+0) === ±π/2`（**完全相同**）；
  `dx ≠ 0` 时 `atan2(±0,dx)` 与 `atan2(+0,dx)` 同角 ⇒ **无几何差异**。
- 旧注释「`Math.atan2(-0,x)` 与 `Math.atan2(0,x)` 不同（-π vs 0）」**错**（-0 落在第一个参数上）；
  第十三轮 R2 的「第二个参数」**方向对、公式缺条件**（缺 `dy = ±0` 这个前提）。
- 端到端钉死：rings8 保 -0 → Kawasaki 违规 **40**；JSON 往返 → **41**。

**R3「消失 8」的归因补进报告**

- 报告新增「不可行顶点按归因」「随分母退出而消失的违规顶点的归因」两段：
  本批不可行 54 = **14 个口径产物**（snowflake6 6 + rings8 8，奇价：经典式 |M−V|=2 结构上不可满足）
  + **40 个真几何破裂**（Kawasaki 违约，赋值改不了几何）；消失的 8 个**全部**是口径产物。
- 归因标签注明：Kawasaki 定理**对奇价顶点不适用** ⇒ 这 14 个顶点「几何无从判定」，
  不能说它们几何是好的。

**第十二轮遗留 2 项（本版补销）**

- **整改点 5 判定行硬编码**：新增 `src/boxpleat/report-verdict.js`（纯函数
  `computeSampleVerdict` / `computeBatchVerdict` / `formatBatchVerdictLine`），
  报告只能**打印**它的输出。含「全 PASS」合成用例 ⇒ 写死「不通过」的实现会被测试直接打穿。
- **整改点 6 文档侧措辞**：本文件与 `docs/BOXPLEAT-PORT-PLAN.md` 里所有「整图结论」一律改成
  **「局部必要条件结论」**；2.137.0 段的旧**两条件**判定式更新为**三条件**
  （infeasible = 0 **且** after 违规 = 0 **且** after 检查分母 = before 检查分母）。

**记录冲突终结（第十二轮两个档位）**

- 正本已落盘：`reviews/2026-12-25-t066-mv-assignment-round12.md`（第十二轮）、
  `reviews/2026-12-25-t066-mv-assignment-round13.md`（第十三轮）。
- **第十二轮总判 = 不成立**（分项：成立 5 条、不成立 2 条、报告侧成立文档侧不成立 1 条）。
  2.137.2 段写的「判**部分成立**（C1–C3 成立）」是**转述错误** —— 该轮原文用的是
  「整改点 1–6」编号，没有 C1–C3。**本版更正**。

**数字（本版实测，未变）**

- Maekawa before 51 → after 0 = **真修复 43 + 随分母退出消失 8**；检查分母 before 97 → after 43。
- Kawasaki before 40 → after 0 = **真修复 0 + 随分母退出消失 40**。
- 不可行顶点 54 = **14 口径产物 + 40 真几何破裂**；求解器自检失败 **0**。
- 逐顶点检查集对账 **7/7 一致**；冲突边 **0** 条。
- **奇价口径敏感性（更正）**：同一份 before 图，推广式 |M−V|=1 → 违规 51；
  经典式 |M−V|=2 → 违规 **57**（**+6**，不是 +14）。
  恒等式：偶价违规 43 + 推广式奇价违规 8 = 51；经典式 = 偶价 43 + 奇价 14 = 57。
  第十三轮复核给的「51 → 65（+14）」把**已经计入 51 的 8 个**（rings8 奇价顶点 before 就是
  M=4/V=1，|M−V|=3）又加了一遍 ⇒ 重复计数。详见 `reviews/...-round14.md`。
- 局部必要条件结论（**由数据算出**）：**5/7 样本 PASS**，本批 = **不通过**；
  失败条件 = 存在不可行顶点（2 样本，共 54 个顶点）、after 检查分母 ≠ before 检查分母（2 样本）。

**未决（待 rayna 裁定，未擅自实施）**

- 奇价顶点 Maekawa 口径：solver 经典式 |M−V|=2 vs analyzer 推广式 |M−V|=1（本版只补测量，未改判据）。
- 「定向只读复算」是否写进 AGENTS.md 契约（第十三轮大副提出，涉及其数据边界）。

**验证**

- 新增测试：`tests/unit/boxpleat-report-verdict.test.js`（11 例）、
  `tests/unit/boxpleat-survivor-baseline-strict.test.js`（13 例）。
- 全量 `npx jest`：**98 suites / 1131 tests / 1128 passed / 9 skipped**；
  唯一失败是 `tests/e2e/commands.test.js` 的 3 例**网络超时**（沙箱无外网，
  报错为 `loadPresetFromNetwork` 超时），**与本次改动无关**；
  `npx jest tests/unit` 全绿。

## [2.137.2] - 2026-12-25

### fix(report): survivor 基线口径收窄 + 深拷贝保 -0（第十二轮大副复核整改）

大副第十二轮独立复核总判 **不成立**（分项：成立 5 条、不成立 2 条、报告侧成立文档侧不成立 1 条），
指出 2 个**真 bug** + 1 个量具缺失 —— 本版全部处置：
（⚠️ 口径更正：2.137.3 起，本段原写的「判**部分成立**（C1–C3 成立）」是**转述错误** ——
该轮原文用的是「整改点 1–6」编号，无 C1–C3；正本见 `reviews/2026-12-25-t066-mv-assignment-round12.md`）

- **bug#1 `neutralize()` 口径宽化**（真修复被少算）：
  - 旧口径把 infeasible 顶点的**所有**关联边置 `'U'` —— 比求解器**宽**：
    求解器只把**两端都不可行**的边留成 `'U'`，「可行顶点 ↔ 不可行顶点」之间的边照样被赋 M/V，
    那些顶点**留在**检查集里、也**真被修好**；宽化把它们误清出基线。
  - 新口径（**口径 B**）：`survivor = before 图镜像求解器实际判为 'U'/'F'/'B' 的边`，
    其余边保留 before 原始 M/V ⇒ survivor 检查集与 after 检查集**逐顶点一致**。
- **bug#2 JSON 深拷贝毁掉 `-0`**（几何漂移）：
  - `JSON.parse(JSON.stringify(x))` 把 `-0` 变成 `0`，而 `atan2(-0, x) ≠ atan2(0, x)`
    ⇒ 顶点扇区角漂 ⇒ Kawasaki 判据跟着漂（rings8 顶点坐标实测有 6 个 `-0`）。
  - 新增 `deepCopyPreservingSignedZero()`（逐值递归，`Object.is(v, -0)` 保留符号）；
    顺带核对 `applyAssignment` 只用浅拷贝（`{...cp}`），**不**经 JSON ⇒ 未被污染。
- **量具缺失：分母对账** —— 报告新增 `survivor/after 分母对账` 判据（必须逐项相等），
  本批 **7/7 一致**（此前没有任何机制能发现口径宽化）。
- **数字更正**（口径变，数字随之变）：
  - Maekawa：before 51 → after 0 = **真修复 43** + **随分母退出消失 8**
    （此前口径 A 算成 41 + 10；消失的 8 个违规**没有被修**，只是不再被统计）；
  - Kawasaki：before 40 → after 0 = **真修复 0** + **消失 40**（几何判据，赋值改不了几何）；
  - 检查分母 before 97 → after 43 不变；求解器自检失败 0 不变；局部必要条件结论 = **仍不通过**不变。
- **第三种独立方法交叉验证**：逐顶点自算 Maekawa / Kawasaki 违规（不经 FoldAnalyzer、
  不经基线合成），拆分结果与报告脚本**逐字一致**（43/8/0/40）⇒ 口径闭合。
- **回归锁定**：新增 `tests/unit/boxpleat-survivor-baseline.test.js`（13 测试，全过）
  钉死两个 bug + 锁定拆分数字；逻辑抽到 `src/boxpleat/survivor-baseline.js` 供测试引用。
- **测试**：`E2E_OFFLINE=1 npx jest` → **96 suites / 1098 passed / 9 skipped（网络用例）/ 0 failed**。
- 未决（待 rayna 裁定，**本版未动**）：**奇价顶点的 Maekawa 口径** ——
  solver 经典式 |M−V|=2 vs analyzer 推广式 |M−V|=1，两者对奇价顶点结论不同。

## [2.137.1] - 2026-12-25

### fix(report): 拆开「违规归零」里的真修复与分母假象（第十一轮大副复核整改）

大副第十一轮独立复核判**部分成立**（C1/C3/C5 成立，C2/C4 部分成立），指出 6 条整改点 —— 本版全部处置：

- **归因更正**（此前写错）：
  - `snowflake6`：6 个不可行顶点**全是** `odd-degree-maekawa-unsatisfiable`（**奇价顶点**，不是 Kawasaki 破裂）；
  - `rings8`：48 个不可行顶点 = **8 × 奇价 + 40 × `kawasaki-violation`**（**混合**，不是"全是 Kawasaki 破裂"）。
- **归零拆解**（此前只报「Maekawa 51 → 0」，会被读成全部修好）：
  - Maekawa：before 51 = **真修复 41** + **随分母退出消失 10**（后者**没有被修**，只是不再被统计）；
    （⚠️ **历史口径**：41+10 已被 [2.137.2] 的口径 B 更正为 **43 + 8**，见下方 [2.137.3]）
  - 检查分母：before **97** → after **43**（54 个顶点因不可行被放松、退出检查集）；
  - Kawasaki：before 40 → after 0 = **全部**来自分母退出（几何判据，赋值改不了几何 ⇒ 真修复必为 0）。
- **局部必要条件结论**：报告新增判定式 + 结论行 —— **本批（7 样本）局部必要条件结论 = 不通过**
  （⚠️ 2.137.3 起：结论行改由 `src/boxpleat/report-verdict.js` **算出**，不再硬编码）
  （不可行顶点 54 > 0 且 after 分母 43 < before 97 ⇒「51 → 0」只对活下来的 43 个顶点成立）。
- **外部复核口径收紧**：solver 用**经典式** |M−V|=2，FoldAnalyzer 对**奇价**顶点用**推广式** |M−V|=1
  ⇒ 奇价顶点上两者不同判据，**不构成互相独立复核**（此前文案写「真正的外部复核，不是自证」，过强，已改）。
- **局部/全局边界**：caveat 补上「只覆盖局部必要条件，不验证全局平折（面重叠 / 层序 / 刚体运动）」。
- **数字未变（口径变）**：真修复 41 / 消失 10 / 分母 97→43 / Kawasaki 40 全消失 / 自检失败 0 / 可行 5 样本。
  （⚠️ **历史口径**：真修复/消失已被 [2.137.2] 更正为 **43 / 8**）
- 未决（待 rayna 裁定）：**奇价顶点的 Maekawa 口径** —— solver 经典式 vs analyzer 推广式，
  两者对奇价顶点给出不同结论，本轮只如实标注，未统一。

## [2.137.0] - 2026-12-25

### feat(boxpleat): M/V 赋值求解器 + `solve-mv` CLI（CP 自生成第 4 步）

CP 自生成的四步里，缺的是「给定折痕图 → 求 M/V 赋值」。本版补上这一层：
`solveAssignment()` 把 M/V 赋值当成**约束满足问题**解，不是逐顶点贪心。

- **局部必要条件**（每个内部顶点独立判定）：
  - **Maekawa**：|M − V| = ±2 ⇒ 度数 d 必须为偶数，M/V 计数只能是 (d±2)/2 两种之一；
  - **Kawasaki**：扇区角交替和相等（几何前提，与赋值无关）⇒ 破裂即判该顶点不可行；
  - **Big-Little-Big**：严格最小扇区两侧的折痕必须一山一谷（可关）；
  - **T 型交点**：度数 3 且两条共线 ⇒ 第三条判为平折痕 F（0°）。
- **全局一致性**：同一折痕两端顶点必须取同一值 ⇒ 变量 = 顶点局部模式，
  约束 = 共享折痕取值一致，用 MRV + 回溯求解（节点上限 200000，可调）。
- **不可行顶点的处置**：默认 `relaxUnsatisfiable=true` —— 几何本身不可行的顶点
  （Kawasaki 破裂 / 奇数度）被**如实标出**（`infeasibleVertices`，附原因），
  其余顶点照常求解；`--strict` 则整图判不可行（exit 1）。
- **CLI**：`origami solve-mv <file.fold> [--json] [--out <file>] [--strict]`
  - exit 0 = 所有受约束顶点满足局部平折必要条件；
  - exit 1 = 存在不可行顶点；exit 2 = 回溯超限未收敛。
- **数字判据**（`scripts/mv-assignment-report.js` 实跑，7 样本）：
  - 完全可解 **5/7**；不可解 2 个（`snowflake6` 6 顶点、`rings8` 48 顶点）；
    **⚠️ 归因已在 [2.137.1] 更正**（此前写「原因 = 几何本身 Kawasaki 破裂」**不成立**：
    `snowflake6` 是**奇价顶点**，`rings8` 是 8 奇价 + 40 Kawasaki 的混合）；
  - Maekawa 违规 **before 51 → after 0**（`after` 分母 = 仍可赋值的顶点，见下方口径；
    **⚠️ [2.137.1] 已拆解为 真修复 41 + 随分母退出消失 10**（该组数字为**历史口径**，
    已被 [2.137.2] 的口径 B 更正为 **真修复 43 + 随分母退出消失 8**）；
  - 求解器自检失败 **0**；`radialStar10` 21/21、`radialStar8` 17/17、`sample-crane` 1/1
    的 Maekawa 违规全部归零（由 FoldAnalyzer 复核；**⚠️ 奇价顶点上两端口径不同**，
    见 [2.137.1] 的「外部复核口径收紧」）。
- **口径警告（写在这里，避免被读成假完成）**：`after` 的分母是**仍可赋值的顶点**；
  几何不可行的顶点不参与 after 统计。所以 `after = 0/1` 意为「只剩 1 个顶点可比且合规」，
  **不是**「整图平折合规」。**局部必要条件结论** = `infeasible` 列全 0 **且** after 违规为 0
  **且** after 检查分母 = before 检查分母（三条**全部**满足才 PASS；2.137.3 起由
  `src/boxpleat/report-verdict.js` 算出）。
- **仍未验证**：本版只解**局部必要条件**（Maekawa / Kawasaki / BLB / T 型），
  **不验证全局平折**（面重叠、层序、刚体运动可行性）—— CLI 输出里也明写了这一句。

### test: 求解器 + CLI 两层单测

- `tests/unit/boxpleat-assignment.test.js`（15 例）：可行性 / 不可行检测 / T 型 / BLB /
  Kawasaki 判据 / 确定性 / 不改原图。
- `tests/unit/fold-solve-command.test.js`（4 例）：命令注册 / `--json` 输出 /
  `--out` 写回后 Maekawa 归零 / 几何不可行 → exit 1。
- 全量：**95 suites / 1085 passed / 9 skipped**（jest，无失败）。

## [2.136.2] - 2026-12-24

### fix(scripts/evidence): 销账大副九轮判定「部分成立」的不实陈述 + R22–R25

大副第九轮判定：**部分成立** —— ① 包**结构已判干净**（围栏配对 / ②f 单段 / 表格列数 /
标题与文件名一致 / scope **15** 文件 sha256 逐位一致）；② 但我**发布了三处不实陈述**。
本段逐条更正，并把成因（机制）修掉。

- **更正 1（假因果）**：2.136.1 段写的「修前一跑就崩 `int('#')` ValueError」**不成立**。
  修前基线 `ed0a63e` 的版本排序键是**字符串**排序（`t[1].replace('[','').replace('] - ','.')`），
  **不崩**；`git log --all -S 'int(t[1][1])'` **0 命中**。真相：我本轮**工作区里**写过一个
  `int()` 排序键并触发 ValueError，**从未提交**（git 历史无痕），却被我当成「修前基线的行为」
  发布出去。**真实病因**：字符串排序把 `## [2.99.0]` 判为比 `## [2.136.0]` 新 → 锚点落旧段；
  固定 `[:12000]` 切片把随后 **15** 个旧版本段一起吞进包里。
- **更正 2（与库内历史不符）**：2.136.1 段写的「围栏 5 开 3 闭 / 5 开 4 闭 / 3 开 5 闭，共 20 处」
  不成立 —— 5 反引号是**本轮才引入**的；修前生成器里只有 3-tick（48 处）与 4-tick（12 处）。
- **更正 3（数字口径）**：我对外报的「scope **10** 文件」是**我的校验脚本正则漏匹配**
  （只匹配 `tests/`、`scripts/`、`docs/` 前缀），真实是 **15** 个文件；
  大副独立核对 15/15 sha256 与磁盘逐位一致。
- **R22（路径可移植）**：生成器原先**硬编码** `REPO='/home/rayna/文档/origami-simulator-cli'`
  与 `OUT=...` → 在别处或别的 clone 跑会**静默读真实仓库**，使「从 commit 复现」类结论无效。
  （本轮我自己踩过：曾据此宣称「clone 复现成立」，实为无效测试，已撤回。）
  现 `REPO` 由 `__file__` 推导、`OUT` 走 `argv[1]` / `$EVIDENCE_OUT`。
- **R23（不变式 assert）**：生成器写包前**自检并 assert** —— 围栏长度全为 5 / 全部配对
  （CommonMark：闭合围栏长度须 **≥** 开启长度，更短的是内容）/ 块内无 `≥5` 裸围栏 /
  ②f 切片**恰含 1 个**版本段标题。不通过即 exit 非零，不会产出坏包。
- **R24（稳定校验和）**：字节数**不是**校验和（同 commit 多次生成实测 64812 / 64806 / 64822 bytes，
  差异来自 jest 计时 / spawn 扫描时间戳 / 看门狗经过时长）。现输出**规范化 sha256**
  （掩码计时、时间戳、自身校验和、绝对路径前缀）与侧车文件 `*.norm.sha256`，复核方可独立复算。
- **R25（v9）**：包标题与文件名统一为 `v9` / `...-evidence9.md`；新增 ⑧ 节
  （包自检结果 + 规范化校验和 + 掩码规则表）。
- **R26（自检自爆 · 已修）**：v9 生成器的围栏自检**第一版**用「扫描所有以反引号开头的行」
  判定围栏长度，把**嵌在 5 反引号块内的内层 3 反引号源文本**（`tests/parity/README.md` 的
  ` ```sh ` 两行）误判为坏围栏 → 生成器 `AssertionError` 退出、**产不出包**（实测
  `AssertionError: 存在非 5 反引号围栏: [(193, 3), (198, 3)]`）。改为：围栏长度只查
  **顶层围栏**（由 CommonMark 解析器给出的开启/闭合），内层短围栏按 CommonMark 规则算**内容**。
- **R27（规范化校验和仍不稳定 · 已修）**：R24 的掩码规则**不够** —— 同 commit 连跑两次生成，
  规范化 sha256 仍不等（`a0d1a962…` vs `e701b161…`）。逐行 diff 定位到 **4 处未掩码变动**：
  ① jest 把 `(N ms)` **挂在哪一行**每次会换（`✓ disjoint => NOT overlap (1 ms)` 时而在这行、
  时而在下一行）→ 只能**整段抹掉**，替换成 `(T ms)` 不够；② `Time: X s, estimated Y s` 的
  `estimated` 部分没被掩码，且有的跑法**根本没有 estimated** → 改掩整行 `Time: T`；
  ③ 门禁输出的「此后工具调用: N 次」实际文本是「工具调用**:** N 次」，
  原规则 `\d+ 次工具调用` **匹配不到**；④ 包**自己的文件名**写进了正文（侧车文件名那一行），
  复核方若改名则校验和随之变 → 新增 `<PKG>` 掩码。修正后同 commit 两次生成的规范化 sha256 **相等**。
  另补 `tracked files modified count` / `repo dirty files` 两处计数掩码。

## [2.136.1] - 2026-12-24

### fix(scripts/evidence): 销账大副八轮 R17–R21 —— 证据包编制缺陷

本轮只改**证据包编制**与**库内文档排版**，不改 BP 逻辑、不改 parity 结论。

- **R17（版本锚点 · 取错版本段，非崩溃）**：修前 `scripts/make_evidence6.py` 按**字符串**比较版本段标签，
  `'## [2.99.0]'` > `'## [2.136.0]'` → 锚点落到**旧段**；且切片用固定 `[:12000]` 字符，
  把随后的 **15** 个旧版本段一起吞进包里。改为按**数值三元组** `(major, minor, patch)` 排序
  （字符串排序会把 `2.99.0` 误判为比 `2.136.0` 新 —— CHANGELOG 里 `2.129.1` 就排在 `2.132.0` 之后）
  + 切到**下一个版本段起点**。
  > ⚠️ **更正（2026-12-24，见 2.136.2）**：本条此前写作「一跑就崩 `int('#')` ValueError」——
  > **该因果陈述不成立**：修前基线 `ed0a63e` 的排序键是**字符串**排序，不崩；
  > `git log --all -S 'int(t[1][1])'` **0 命中**。那是我本轮**工作区里从未提交的中间版本**的行为，
  > 被我误当作「修前基线的行为」发布。真实病因见上。
- **R18**：`tests/parity/README.md` 的 Known-gap 表存在**列数与表头不符**的畸形行，已修正。
- **R19**：证据包代码围栏此前**混用 3 反引号与 4 反引号**（修前生成器实测：3×48 + 4×12），
  破坏 CommonMark 配对，渲染会串块。全部**统一为 5 反引号**（内层嵌入源文件最长围栏 = 3，取 N+2 = 5）。
  > ⚠️ **更正（2026-12-24，见 2.136.2）**：本条此前写作「5 开 3 闭 / 5 开 4 闭 / 3 开 5 闭，共 20 处」——
  > 5 反引号是**本轮才引入**的，修前生成器里没有 5-tick，该描述与库内历史不符。
- **R20**：包标题写 `v8`、输出文件名却是 `...-evidence7.md` —— 两者统一为 `v8` / `...-evidence8.md`。
- **R21**：门禁 scope 此前不含生成器自身，`scripts/make_evidence6.py` 现已纳入被审范围。

## [2.136.0] - 2026-12-24

### docs(boxpleat/bp): 统一历史数字口径 + 修证据生成器编制错误

- **历史数字口径统一**（commit `60a92d9`）：库内曾同时存在三套互斥的「修前 parity」数字 ——
  「~50%」（退化仪器）、「47.8%」（未分组的旧 harness）、「30.4%」（v2.128.1 代码 +
  入库 harness + BP 派生的 golden）。本次统一以 **30.4%（672/2208）** 为唯一修前基准，
  其余一律标注为「退化仪器口径」并声明作废。
- **证据生成器编制错误修正**：修正 `scripts/make_evidence6.py` 的段落切分与版本锚点逻辑，
  消除「同一段落被重复引用」与「锚点指向错误版本段」两类编制错误。
- 复核证据：`tests/parity/README.md`、`docs/BOXPLEAT-PORT-PLAN.md` 同步更新口径说明。

## [2.135.0] - 2026-12-24

### chore(boxpleat/bp): 证据包 v6 生成器入库

- 新增 `scripts/make_evidence6.py`：把「证据包」从手工拼装改为**可重跑的生成器**，
  避免同一份证据在不同轮次被手工改写出互相矛盾的版本。
- 生成器逐段从在库文件**逐字**切片（含 `git show` / `git diff` / `sha256sum` 的原始输出），
  保证证据包内容可由脚本复现，而非人工转录。
- 本次入库即带 §1 scope 清单与 sha256 自校验：证据包生成时同时打印本包所引用的每个
  在库文件的 sha256 与字节数，供复核方逐一对账。

## [2.134.0] - 2026-12-24

### test(boxpleat/bp): 度量脚本自报 sha256 + old-harness 机制实测 + Known gap 补轮廓定向

- **度量脚本自报 sha256**（commit `74a8d4a`）：`tests/parity/fanParity.js` 在输出度量结果时
  一并打印自身 sha256，使「度量数字」与「跑度量的那份代码」绑定，杜绝换代码不改数字。
- **old-harness 机制实测**：补一轮「旧 harness 与新 harness 在同一输入上的几何差异」实测，
  证明两者的差异**仅在 structures 字段**（旧 harness 未按 stretch 分组导致取样口径不同），
  几何本身逐点一致 —— 排除「几何真的退化」这一误判路径。
- **Known gap 补轮廓定向**：`tests/parity/README.md` 的 Known gap 段补齐轮廓定向
  （orientation）这一已知未覆盖面的说明，避免 Known gap 被读成「已全面一致」。

## [2.133.0] - 2026-12-24

### test(boxpleat/bp): 度量 C —— 组内几何摘要去重数（真置换不变性）

- 新增度量口径 **C**：在同一 fan 组内对几何摘要**去重**后再比对。
  该口径对齐 BP 侧「同组内按几何等价类计数」的做法，使「换句话说同一组的排列顺序」
  不再影响判定 —— 即真正的**置换不变性**度量。
- 度量 C 落地后，92 组 fan 的置换不变性由 12/92 提升为 **92/92**；
  几何与计数口径合计 **2208/2208** 全过。

## [2.132.0] - 2026-12-24

### docs(boxpleat/bp): 分组口径更正（12/92 而非 28/92）+ 作废数字清理 + 门禁强度按原文

- **C1 实质更正**：修前分组结构此前被我写成「28 组全过 / 64 组全败 / 0 组部分过」——
  **错的**，我的脚本把**例数**写成了**组数**（`groups fully passing=672` 实为 672 例）。
  真实结构：**12 组 24/24 全过**（恰为 F01/F09/F16）+ **64 组 6/24 部分过** +
  **16 组 0/24 全败**（F11/F15/F20/F23）；672 = 12×24 + 64×6 = 288 + 384。
  而我此前**作废**的「12/92」恰好等于正确值，被我提升成的「28/92」在同一份数据里
  **没有对应**。**统一口径 = 度量 B（组内 24 置换全部匹配 BP 的组数）：修前 12/92，修后 92/92。**
  「度量 A（匹配 golden 的例数）」修前 672/2208 = 30.4%，修后 2208/2208 = 100%。
- **作废数字清理（C7）**：四个在库文件的旧数字统一改口径 ——
  `tests/parity/README.md` 里程碑表（并新增分组结构小节）、
  `tests/parity/fanParity.js` 头注释、
  `tests/unit/boxpleat-bp-gadget-offset.test.js` 头注释、
  `docs/BOXPLEAT-PORT-PLAN.md` §0 与阶段条目。
- **C11 坏字节**：CHANGELOG 中 3 个 U+FFFD（「提」字）已清除。
- **C10 门禁强度**：按门禁实际输出记，不再自行标注。
- **C6 old-harness 0% 的真实机制**：旧 harness **0/2208 产 structures**
  （我手写它时未实现 describeFan）⇒ 逐行必不等；**且**旧 harness 未按 stretch 分组
  ⇒ 几何也部分不同（1152 例 digest 不同）。两个独立机制，此前我的附注与主句自相矛盾。
- **C13 修复前红跑原始 stdout**已附（4 failed / 2 passed；两个 passed 是
  golden 自校验与例数，二者不依赖修复）。
- 验证：`npx jest --testPathIgnorePatterns "tests/e2e"` → **1055/1055 通过**（92 suites）；
  golden.txt sha256 仍为 `a649e850…7824c`（未变）。

## [2.131.0] - 2026-12-24

### docs(boxpleat/bp): 修前数字作废声明 + 复核证据补齐（大副二轮复核）

- **作废声明**：本 CHANGELOG 与 preflight/postmortem 中出现的修前数字
  **47.8%（1056/2208）**、**82.6%（1824/2208）**、**12/92**、**修前 3/23 fan 满分**
  **全部出自退化仪器或旧 harness 口径，一律作废，不得作基准**。
  统一替代口径：修前 **30.4%（672/2208）**（v2.128.1 代码 + 入库 harness + BP 派生的 golden），
  92 组中 12 全过 / 64 部分过（6/24）/ 16 全败，修前置换不变 **12/92**；修后 100%（2208/2208）、
  置换不变 92/92。**commit message 内的旧数字不可改**（历史不可变），引用时以本声明为准。
- **测试加固**（U2 b1）：`tests/unit/boxpleat-bp-fan-parity.test.js` 现断言
  golden.txt 的 sha256（`a649e850…7824c`）、行数（2208）与字节数（110064）——
  baseline 被静默改动无法通过。
- **新增** `tests/unit/boxpleat-bp-path-overlap.test.js`（U1 闭合，6 例）：
  `pathsOverlap` 与 BP `Overlap.$test` 的等价范围实测 —— **双向包含都判重叠**
  （p2⊂p1 与 p1⊂p2 均 true）、部分交叉 true、仅边接触 false、分离 false、
  仅共享顶点 false。残留差异面（自交/退化轮廓、顶点恰落在对方边界上）已写入
  `tests/parity/README.md` 与 postmortem §6。
- **provenance 补写**（U2 b2）：`tests/parity/README.md` 明写 golden.txt 由
  **BP 侧** commit `44e77d444dad0e892fb878c787b71c77841d0eea`
  （bp-studio/box-pleating-studio, v0.8.8）生成，**本仓库不含 BP 源码**，
  重新生成需外部 checkout。
- 复核：大副二轮裁定**有条件成立**，条件 U1–U6 已逐条处置（U1 前提经实测推翻，
  U2 采纳 (b) 并加 b1+b2 硬要求，U3/U4/U5/U6 见 postmortem §7）。

## [2.130.0] - 2026-12-24

### test(boxpleat/bp): fan parity harness 入库（2208 例逐条对齐 BP）

- **新增 `tests/parity/fanParity.js`**：23 fan × 24 置换 × 2 sign × 2 transpose
  的 corpus（2208 例）+ JS 侧驱动。含两个此前只存在于 /tmp 的东西：
  - `normLine` —— **修正版**。BP 的 `ILine` 是 `[IPoint, IPoint]`（两个 `{x,y}`
    点的数组），**不是** `{x1,y1,x2,y2}`；旧版按 `l.x1` 读会得到 `undefined`，
    把**两侧**的 ridge 几何全序列化成 `NaN,NaN`——整个 sweep 退化为只比计数，
    却报告「~50% parity」。**同口径**（v2.128.1 代码 + 入库 harness + BP 派生的 golden）
    真实值是 **30.4%（672/2208）**；早期记录的 47.8% 出自未按 stretch 分组的旧 harness。
  - `describeFan` —— BP oracle（`test/parity_fans.ts`）的配置描述函数，
    此移植到本仓库，2208 条 `structures` 现已逐条一致。
- **新增 `tests/parity/golden.txt`**：BP 派生的 2208 行期望值
  （`fan|ids|s|t|configs|structures|sha256(cfgs)[:16]`，几何摘要**排序无关**，
  故比较与 configuration 顺序无关）。
- **新增 `tests/unit/boxpleat-bp-fan-parity.test.js`**：回归测试，
  断言 2208 例逐条匹配。
- **新增 `tests/parity/README.md`**：再生步骤（BP 源码在 `/tmp/bps`，未入库）+
  ILine 陷阱警告 + 里程碑对照表。
- **修正 harness 的一处真错**：BP oracle 取的是
  `State.$stretches.get("1,2,3,4").$repo`（**按 stretch 分组**），
  旧 JS harness 把**所有** valid junction 塞进一个 Repository —— 多出来的
  junction 改变 joint 的 widths，进而改变 `describeFan` 的 `isMiddle`
  （F15 的 96 条 `structures` 差异由此而来）。现改用 `stretch.buildStretches`。
- **验证**（真跑，数字判据；**同口径** = v2.128.1 代码 + 本入库 harness + BP 派生的 golden）：
  - fan parity：**2208/2208 逐条一致**（含 `structures`）；23/23 fan 满分
  - 置换不变性 92/92（= BP 基准）；92 组全部通过（修前：12 全过 / 64 部分过（6/24）/ 16 全败）
  - `npx jest --testPathIgnorePatterns "tests/e2e"`：**1048/1048 通过**（91 suites；playwright 默认排除）
  - 收工门禁 `gate_done.py --paths ...` → **PASS (exit 0)**，改动强度 L1
- 独立复核未做（看门狗已过期），待大副三档判定。

## [2.129.1] - 2026-12-24

### fix(boxpleat/bp): hasOverlappingDevices 的 edgeContact 与 BP 语义不符 —— fan parity 82.6% → 100%

- **根因**（`src/boxpleat/bp/configuration.js` + `src/boxpleat/bp/path.js`）：
  BP 的 `hasOverlappingDevices` 用 `Overlap.$test`（扫掠线算法）判定**面积重叠**，
  「仅边界接触」（共享顶点/边）**不算**重叠。JS 端口传了
  `pathsOverlap(p1, p2, { edgeContact: true })`——该选项让**共线边接触也算重叠**，
  于是合法配置被误判为重叠 → `Pattern.$valid = false` → config 被丢弃。
  该选项是 v2.100.0（`8943506`）随恐龙 4-junction 改动一起引入的，
  当时**掩盖**了 v2.129.0 修的 offset 错位问题。
- **修复**：`hasOverlappingDevices` 改回 `pathsOverlap(p1, p2)`（BP 语义）；
  顺带删除 `path.js` 里已无调用者的 `collinearOverlap` 与 `edgeContact` 选项。
- **验证**（真跑，数字判据）：
  - fan parity（2208 条 = 23 fans × 24 置换 × 2 sign × 2 transpose，
    count+几何、排序无关；**同口径**）：**82.6% (1824/2208) → 100% (2208/2208)**
  - 置换不变性：**92/92**（与 BP 基准一致）；23/23 fan 全部 96/96 满分
  - `npx jest --testPathIgnorePatterns "tests/e2e"`：**1046/1046 通过**（90 suites）
  - 恐龙用例（`edgeContact` 当初的引入动机）**仍全绿**，且 M/V 分配从
    93/80 变为 100/90（更接近 BP 的 87/86）
  - 收工门禁 `gate_done.py --paths ...` → **PASS (exit 0)**，改动强度 L1

## [2.129.0] - 2026-12-24

### fix(boxpleat/bp): Gadget offset 未下发给 piece + slack 碰撞区域缺 addOn —— fan parity 30.4% → 82.6%

- **根因 1**（`src/boxpleat/bp/gadget.js`）：BP `Gadget` 构造器有
  `this.pieces.forEach(p => this.offset && p.$offset(this.offset))`——gadget 级
  offset 会下发给每个 piece。JS 端口只存了 `this.offset`，**从未下发给 piece**，
  于是 piece 的 `$points`/`$shape.contour` 全部缺这段平移。实测同一 fan 上
  BP 的 companion 区域轮廓与 JS 的差一个**恒定平移 (-5,+1)**（形状完全相同）。
- **根因 2**（`src/boxpleat/bp/configuration.js`）：BP
  `PositioningContext._setupSlackForOverlap` 的 obstacles / companions 用
  `getRegions(device)` = **gadget 轮廓 + addOn 轮廓**，并按轮廓**同一性**过滤
  （`c != g1Contour`）。JS 端口只取 `device.$gadgets`（漏 addOn），且用
  gadget 对象身份过滤。
- **后果链**：offset 错位 → connection-slack 碰撞判定错误（JS 把「仅顶点接触」
  判成重叠，BP 的 `Overlap.$test` 扫掠线判定为不重叠）→ slack 0 变 11 →
  spanBound 的 `checkSpanBounds` 在 depth=1 提前剪枝 → relayedJoin 的
  2-device 组合永远到不了 Pattern 阶段 → **BP 3 个 config、JS 只出 1 个**。
- **修复**：补上 gadget→piece 的 offset 下发；新增 `getDeviceRegions()`
  忠实实现 BP `getRegions`（gadgets + addOns），obstacles/companions 均改用它。
- **验证**（真跑，数字判据）：
  - fan parity（2208 条 = 23 fans × 24 置换 × 2 sign × 2 transpose，
    count+几何、排序无关）：**30.4% (672/2208) → 82.6% (1824/2208)**
    （口径：v2.128.1 代码 + 本 harness + BP 派生的 golden。
     早期记录的 47.8%（1056/2208）出自**未按 stretch 分组**的旧 harness，
     与此口径不可混）
  - 置换不变性（度量 B：组内 24 置换全部匹配 BP 的组数）：**12/92 → 92/92**（BP 基准 92/92），JS 不再对输入 flap 顺序敏感
    （修前的 12/92 出自**未修 normLine**、几何全 NaN 的退化比较器，不作基准；
     同口径下修前为 12/92）
  - 19/23 fan 达到 96/96 满分；F11/F15/F20/F23 仍 0/96（**另一个独立问题**，
    非本次修复范围）
  - `npx jest --testPathIgnorePatterns "tests/e2e"`：**1043/1043 通过**（89 suites）
  - `tests/e2e/commands.test.js`：**不作判据** —— 失败项全在 `describeNetwork` 组
    （需访问 origamisimulator.org），失败数随外网可用性波动（实测修前 7 failed /
    修后 4 failed，同一份代码）。**早先记录的「修前修后同样 1 个失败」是测量巧合。**
  - 收工门禁 `gate_done.py --paths ...` → **PASS (exit 0)**，改动强度 L1

## [2.127.0] - 2026-12-21

### feat(boxpleat/bp): Quadrant 类完整移植（B 层增量 3，BP oracle 全中）

- 新增 `src/boxpleat/bp/quadrant.js`：BP Quadrant（pattern/quadrant.ts）完整移植——
  构造器（$flap/q/f/o/w/$point）、$hasJunctionWith、$resolveStartEnd
  （+_findNeighbor/_startEndPoints，inside/outside 分裂 + 轴交换 + reverse）、
  $corner、$getOverlapCorner、x(d)/y(d)、getFactors；消费 JSON junction
  （ox/oy）+ tree。helpers（pointWeight/QV/comparator）仍在 quadrantUtil.js
  并 re-export。$checkValidity 留在 validity.js（quadrantIsValid）
- Repository 构造器改接 createQuadrants 语义：junction 按双角落 code 分组 →
  每 code 一个 Quadrant（带 junctions）→ directionalQuadrants 按 q 分组 +
  weight 升序（minQuadrantWeightComparator）。旧 makeQuadrant（无 junctions
  的简化版）删除
- **活 oracle**：/tmp/bps/oracle_quadrantSurface.ts 对照 BP 真实 Quadrant——
  threeFlap 三个 quadrant（code 6/8/14）的 q/f/o/w/$corner/$hasJunctionWith/
  $resolveStartEnd 全字段逐位一致（w=4/0/-2 与手算吻合）；directionalQuadrants
  [[2],[],[3,1],[]]（q2 按 weight 升序）一致
- **$resolveStartEnd 分裂路径**：threeFlap 全为 null（dormant），用手算合成
  案例覆盖——q0 分裂（startDivision [2,3] / endDivision [2,4]）、q1 reverse
  （轴交换 + 点反转）、全 inside→null、全 outside→无 division
- 移植中抓到并修复一个 port bug：_findNeighbor 误读 `j.o[axis]`（BP 是
  $o.{x,y}，JSON 移植应为 ox/oy 按轴取）——合成案例立即暴露
- 测试 +6；全量 **1031 passed**，无回归

## [2.126.0] - 2026-12-21

### feat(boxpleat/bp): Repository 轻表面接线（B 层增量 2，BP oracle 全中）

- Repository 新增：$oppositeMap（createQuadrants 语义：junction 两端互推）、
  `_index`（当前 configuration 索引，prototype 切换未移植恒 0）、
  `$junctions`（别名，repoTrace/patternContour 读取面）、
  `$configuration`（configurations[_index]）、$pattern
  （$configuration?.$pattern）、$direction（$f.x==$f.y ? FW : BW）
- **活 oracle**：/tmp/bps/oracle_repoSurface.ts 对照 BP 真实 Repository——
  direction=0(FW) / junctions=2 / configurationIsFirst / patternNonNull /
  patternIsFirst / patternDevices=1 / oppositeMap {1:[2],2:[1,3],3:[2]}
  ——**7/7 逐位一致**
- 延后（已注明）：$configuration.$sideDiagonals / $freeCorners 需
  Partition.$cornerMap + Device.$resolveCornerMap 层（B 增量 4-5），
  repoTrace 的 consumption 在那里落地
- 测试 +2；全量 **1025 passed**，无回归

## [2.125.0] - 2026-12-21

### feat(boxpleat/bp): NodeSet 移植（B 层第一增量，BP oracle 全中）+ Repository `$nodeSet` 接入

- 新增 `src/boxpleat/bp/nodeSet.js`：BP NodeSet（nodeSet.ts，173 行）忠实移植——
  构造器（$leaves/$nodes/$quadrantCoverage/_lcaMap 覆盖累积）、$distTriple、
  _dist/_lca（lcaMap+叶子回退）、getLeaves。$compare 未移植（应用层 diff，
  contour 链不用，已注明）。IntDoubleMap 内联为对称位打包 Map（BP getKey
  min<<16|max 语义一致）；tree 显式传入（BP 读 State）；$leaves 恒排序
  （BP 仅 DEBUG 排序，结果不变性已论证）
- Repository 构造器接入 `$nodeSet`（BP 构造顺序：quadrants → nodeSet →
  $isValid → configurations；无 tree 时 null，注明 deviation）
- **活 oracle**：/tmp/bps/oracle_nodeSet.ts 用 BP 真实 NodeSet 对照 threeFlap
  场景——quadrantCodes [6,8,14] / leaves [1,2,3] / nodes [1,2,3] /
  coverage 1→[6],2→[8],3→[14]（LCA 节点 0 删除）/ distTriple×3 排列
  {2,8,2}——**7/7 逐位一致**，且与手算结构预测吻合
- **交叉验证**：NodeSet.$distTriple（lcaMap 机制）与 tree.js distTriple
  （getLCA 机制）同值——两套 LCA 机制一致性确认（validity 与 contour 链
  各用其一）
- 另取 BP threeFlap $patternContours 目标值（B 层终点）：positive 6 排列
  全同 `(8,3),(7,13/3),(7,6),(16/3,6),(4,7),(4,8)`；negated `(-4,8),(-4,7),
  (-16/3,6),(-7,6),(-7,13/3),(-8,3)`——oracle 脚本
  /tmp/bps/oracle_patternContours.ts 可复跑
- 测试 +3；全量 **1023 passed**，无回归

## [2.124.0] - 2026-12-21

### fix(boxpleat/bp): configGenerator 接入 `$isValid` 门（BP 语义对齐）+ 管线级 validity 验证

- **探针发现真偏差**：BP `configGenerator.ts:43` 有
  `if(!repo.$isValid) return; // No need to search`——invalid repo 完全跳过
  搜索（0 configurations）。我们的 configGenerator 没有这道门，delta-point
  案例仍产出 1 个 config（BP 为 0）。已补门（configuration.js）
- **管线级验证**：BP 自带 validity spec 场景全部跑通并命中——
  threeFlap.spec「Checks nested overlaps」→ $isValid=false/0 configs；
  「Checks delta point」6 排列 → 全部 false/0；「Checks delta point in a
  legal layout」→ false/0；searching.spec「Signifies when no pattern is
  found」→ true/0（BP 经 $pattern=null+patternNotFound 通知，ours 经
  0 configs——可观测结果同、信号机制不同，已注明）
- 测试 +4（tests/unit/boxpleat-bp-validity.test.js 管线级 describe）；
  全量 **1020 passed**，无回归

## [2.123.0] - 2026-12-21

### feat(boxpleat/bp): Repository validity checks 移植（BP Quadrant.$checkValidity oracle 全中）

- 新增 `src/boxpleat/bp/validity.js`：BP Repository.$isValid 的结构检查部分
  （_checkValidity / _hasCrossingJunctions / Quadrant.$checkValidity /
  oneIsContainedInAnother / haveCommonSide / getDeltaPointOffsetFromCorner）
  的逐行移植；消费 oriented JSON junction + buildTree 结果
- configuration.js 的 Repository 构造器接入 `$isValid`（有 tree 时实算；
  无 tree 时默认 true，已注明为 documented deviation）
- **活 oracle 验证**：/tmp/bps/oracle_validity.ts 用 BP 真实 Quadrant.$checkValidity
  + ValidJunction（npx tsx 跑，无需装依赖）对照 4 例——
  nested-common=true / nested-no-common=false / delta-false(r=0.5)=false /
  delta-valid(r=1)=true，与我们侧逐位一致；距离源 r 双侧同值（buildTree 边长）
- crossing 检测为 BP 私有方法 _hasCrossingJunctions 的逐字移植，
  以手算期望冒烟（交点/平行两组）
- 测试 +7（tests/unit/boxpleat-bp-validity.test.js）；全量 1016 passed，
  boxpleat 38 suites / 190 tests passed

## [2.122.0] - 2026-12-21

### test(boxpleat/bp): 以 BP pattern specs 度量管线 + 修复 buildTree root 推导

用 BP 自带 `test/specs/pattern/*.spec.ts` 的 repository 级子集度量现有
管线（buildTree → computeJunctions → buildStretches → Repository.
$complete），发现并修复一个潜在偏差，其余全部命中。

- **修复 `tree.js` buildTree root 推导**：旧实现默认 `rootId = 0`，
  root 非 0 的树会被静默反转（junctions 全空）。改为 BP 忠实自动推导
  （BP Tree._setEdge 语义：root = 永不出现在 n2 的节点；显式传 rootId
  仍优先）。既有测试树 root 均为 0，行为不变（全量回归验证）。
  此 bug 由度量过程发现（searching.spec no-pattern 案例零 junction）。
- **新增 `tests/unit/boxpleat-bp-patternSpecs.test.js`**（characterization，
  +10 测试）：twoFlap universal GPS（BP 期望 1 config/2 patterns/1 device/
  2 pieces/slack 含 0.25——ours 全同，含 0.25 分数 slack）×2 排列；
  double relay（BP 4/1/2——全同）×2 布局×2 排列；threeFlap 排列不变性
  （BP 1/1——全同）×6 排列；positioning（BP 1/1/2——全同）；bridge 嵌套
  relay（BP 1 config/6 patterns——全同）；bridge fan-to-joint（BP 1/8——
  全同）；pattern-not-found 两案例（BP 经 $isValid/$pattern/patternNotFound
  信号；ours 经 0 configurations——可观测结果相同、信号机制不同，已注明）；
  buildTree root 推导两例（非 0 root + 星形树向后兼容）。
- **度量结论**：repository 级计数全部命中 BP；缺口如实记录在测试头部——
  ① Repository.$isValid/$pattern/validity checks（delta point、嵌套
  overlap）未移植；② partition 描述/device anchors/$getDraggingRange/
  contour 路径/gadget ridge 线需 graphics/partition 层（未移植）；
  ③ fourFlap/fanRelay 深度案例（expectFan/ridge containment）未覆盖。
- 全量 80 suites / 1009 tests 全过。

## [2.121.0] - 2026-12-21

### feat(boxpleat/bp): junction 层移植升级为 BP 忠实版 + 消费者迁移

将此前带偏差的部分移植（$q1/$q2 为 `{id,q}` 对象、保留 `$dir` 字段、
自有 toJSON 形状、InvalidJunction 无 `$getPolygon`）整体升级为 BP 忠实版，
并迁移全部消费者。过程中曾以新移植覆盖既有 junction.js/invasion.js 导致
18 个测试失败，随即恢复旧版、改为显式迁移方案修复（全量复绿为准出）。

- **新增 `src/boxpleat/bp/heap.js` + `binaryHeap.js` + `mutableHeap.js`**：
  BP shared/data/heap 三件照搬（1-based `_data`、`_moveForward/_moveBackward/
  _swap`、WeakMap 反查）。注意：sweep/heap.js 是旧的简化替身、非同构，
  两者不混用。
- **新增 `src/boxpleat/bp/aabbSide.js` + `aabb.js`**：BP 忠实 AABB（heap
  维护四边 `$base`/`$key`/margin）+ `$update/$points/$toValues/
  $toRoundedRect/$toPath/$intersects/$addChild/$removeChild/$updateChild`
  + `toCorners`。**tree.js 的内联简化 AABB 替换为 require('./aabb')**
  （消费者全部走 $update/$toValues/$points/$setMargin 方法面，语义一致；
  字段级访问仅 junctionTask.computeAABB 两处，已迁移）。
- **新增 `src/boxpleat/bp/rectangle.js`**：Rectangle（角点归一化 +
  `$contains/eq`）。
- **`src/boxpleat/bp/junction.js` 升级**：createJunction BP 公式不变
  （s/o/f/tip 与旧版一致），ValidJunction/InvalidJunction 改为从
  ./validJunction、./invalidJunction 再导出（BP barrel 语义）；`$q1/$q2`
  改为 BP 忠实数字码 `makeQuadrantCode(id,q) = (id<<2)|q`；`$dir` 字段
  移除（BP 不存储，经 `getQuadrant($q1)` 恢复）。
- **新增 `src/boxpleat/bp/validJunction.js`**：practical covering
  `$isCovered/$getCovering/$resetCovering`、`$invasion` 计算、
  `$isCloserThan/$getBaseRectangle/$toOrientedJSON`、BP 形状 `toJSON`
  （{c,f,ox,oy,sx}）+ `getStructureSignature`。
- **新增 `src/boxpleat/bp/invalidJunction.js`**：`$getPolygon` 走已移植
  RRIntersection（双通道 + `$processed`）；`_dist = d - a.$length -
  b.$length`（BP 语义；旧版存原始 d，无消费者受影响）。
- **`src/boxpleat/bp/invasion.js` 升级**：BP 忠实全量（新增
  `isCarvedQuadrant/getNewCarvings/radius/rebuild`，`updateInvasions`
  增加 carvedQuadrants 维护）；`expandPath` 统一走 ./contourExpand
  （即 BP contour/expand.ts 的既有移植，避免重复模块；本次曾短暂新增
  重复的 expand.js，已删除）。
- **消费者迁移**：configuration.js `junctionToJSON` = `{...j.toJSON(),
  tip}`（BP 形状 + tip 扩展，供轻量 Repository/ConfigGeneratorContext
  脚手架；Repository origin 推导不变）；junctionTask.js `$dir` →
  `getQuadrant($q1)`、`$AABB.$value` → `$toValues()`、`$AABB.$margin` →
  `_sides[0].$margin`（AABBSide 公有字段，注释说明）；stretch.js `qcode`
  双形态化（数字码直通）；rawPiece.js `qOf` 本就双形态、零改动；
  contour 测试 mkQ 改数字码；p0-p1 测试断言改数字码（$q1=4、$q2=10，
  删 $dir 断言）。
- **等价性判据（实跑，2026-12-21，迁移后复跑确认）**：5 组场景双侧
  bitwise 一致——F1 逐字复刻 BP 自带 junction.spec.ts 场景 1（BP 断言
  $s=(5,5)，复现 ✓，q1=12/q2=18/toJSON 全等）；F2 无效 junction +
  非空 ArcPolygon（2 段 6 点弧多边形）；F3 covering 链（practical
  covering 不传递）+ 比较/JSON/reset；F4 invasion 全链（fitsAt 严格
  不等号边界、carveLeaf 缺口、radius/getNewCarvings/rebuild/
  expandOuter 洞跳过）；F5 单元（Rectangle/MutableHeap/AABB/side
  cache）。测试 +10，**全量 79 suites / 999 tests 全过**。
- 已知未覆盖（如实记录）：BP junction.spec 的 app 级场景（merge 后重建、
  rendering cache）需 DesignController/Processor harness，属下一移植块；
  `distMap`/`getLCA` 之外的 treeUtils 未移植；computeAABB 的手工 union
  未改为 AABB 父子 heap 原生机制（BP TreeNode 架构，属 tree 层下一块）。

## [2.120.0] - 2026-12-21

### feat(boxpleat/bp): trace 层移植（trace/traceContext/repoTrace/quadrantUtil 部分）

- **新增 `src/boxpleat/bp/traceContext.js`**（BP traceContext.ts 移植）：
  `$getInitialNode`（side diagonal 分支 + 法向 ridge 分支）、`$trim`
  （冗余端点裁剪）、`getNextIntersection`（含 `isShiftTouchable` /
  `isCloser` / side diagonal 优先）、虚拟对角线判定（`startsAt` /
  `isCornerOnOutside`）。移植中纠正一处自引入的括号错误
  （`isShiftTouchable` 的 `(r1>0||r2>0) && (...)` 结构），与 BP 逐行对齐。
- **新增 `src/boxpleat/bp/trace.js`**（BP trace.ts 移植）：`Trace.$generate`
  主流程（初始节点 → `_mainLoop` 反射 → early stop → `$trim` →
  endsOnHinges/rawMode → `_giveUp`）、`_createFilteredRidges`
  （internal ridge 降为普通线段，与 BP 运行时一致地丢弃 `$division/$type`）、
  `createVirtualDiagonal`、`findStartDiagonal`。
- **新增 `src/boxpleat/bp/repoTrace.js`**（BP repoTrace.ts 移植）：
  `RepoTrace.$resolveStartEnd`（象限聚合 + startDivision/endDivision +
  相邻象限扩展）、`hasMultipleJoints`、`toSegment`、`hingeSideEnd`。
  Repository/Quadrant/Pattern 类未移植，按鸭式类型消费（文件头注明所需
  接口面）；BP `#if DEBUG` 的 `createTestCase` 未移植（调试专用）。
- **新增 `src/boxpleat/bp/quadrantUtil.js`**：pattern/quadrant.ts 的
  `pointWeight` / `QV` / `minQuadrantWeightComparator`（repoTrace 所需
  部分；完整 Quadrant 类移植时归并）。
- **geometry.js 扩展**：`Line.$pointIsOnRight`、`Line.$fromIPoint`。
- **path.js 扩展**：`pathToString` / `pointToString`。
- **等价性判据（实跑，2026-12-21）**：oracle 主场景逐字复用 BP 自带回归
  测试 `test/specs/trace.spec.ts`（15 条 ridge 含退化/intersection 射线
  `$type:3 $division`、2 条 side diagonal、有理坐标 1/2 与 127/2）——
  双侧输出一致且复现 BP 期望 `(2901/87,51),(2073/87,34),(23,34)`（最简
  形式 `(967/29,51),(691/29,34),(23,34)`）。另 3 组全一致：rawMode 变体
  （经 endsOnHinges 同结果）、startRidge 虚拟对角线变体
  （`(35,51),(35,819/17),(47/3,59)`）、RepoTrace.$resolveStartEnd 夹具
  场景（聚合 + startDivision + 相邻扩展）、$trim 4 边界例。测试 +6，
  全量 78 suites / 989 tests 全过。
- 已知未覆盖分支（如实记录）：`findStartDiagonal` 的多候选分支
  （需 HingeSegment 集成，hinges.q + $quadrants）、`_giveUp` 的
  invalid-junctions 路径（需 Repository 层）、BP `createTestCase`。

## [2.119.0] - 2026-12-21

### feat(boxpleat/bp): contour 层移植（rawPiece/quadrantGroup/leafGroup/regularization/combine/stacking）

- 新增模块（BP 同构移植，MIT）：
  - `rawPiece.js`（createRawPieces/createQuadrantPieces/getQuadrantShape/extendToBase/getLeafRect；
    CarvingKind 分类：outer/digested/always/invadedFromInside/covered）
  - `quadrantGroup.js`（createQuadrantGroups：共享叶按象限拆 piece）
  - `leafGroup.js`（collectNodeSets/createLeafSets/extractInvalidGroups）
  - `regularization.js`（regularize/removeSolidComponents：orphan cells = 形态学闭合，
    Bands 域计算 + fillRuns + glue/GeneralUnion 回填）
  - `combine.js`（combineContour/tryInsert/toGraphicalContours：pattern contour 插入、
    面积最小替换、stacking 分支）
  - `sweep/stacking.js`（Stacking：非交多边形 stacking 关系）
  - `direction.js`（BP shared/types/direction：quadrant code 打包/解包）
  - `state.js`（轻量 State registry：$junctions/$stretches/m.$tree.$nodes，
    调用样式与 BP 同构，后续可换全量实现）
  - `debug.js`（debugAssert）
- `path.js` 补 `toRationalPath`/`toPath`；`junction.js` ValidJunction 补
  `$isCovered`/`$getCovering`/`$involves`/`$setGeometricallyCoveredBy`/`$resetCovering`
- 移植偏离点（已注释标明）：`$q1/$q2` 本仓库为 `{id,q}` 对象（BP 为 int code），
  `rawPiece.js` 的 `qOf` 双形态适配
- **BP live oracle 对照**（tsx 实跑，同一 fixture 工厂，仅 Point 类与 $q 表示不同）：
  - 场景 A raw pieces（invasion/digested/covered/invalid 分支）逐位一致
  - 场景 B leafSets（collect/create/extractInvalidGroups）逐位一致（组序规范化后）
  - 场景 C regularize（窄缝 orphan band + glue 合并 inner）逐位一致
  - 场景 D combineContour 全管线（pattern 插入 + regularization + 图形 contour）逐位一致
  - Stacking 平面/嵌套（CW holes）+ tryInsert（backward 选择/along-path/off-path）逐位一致
- 测试 +14 → 全量 983 passed

## [2.118.0] - 2026-12-21

### feat(boxpleat/bp/sweep): GeneralUnion + RRIntersection 移植

- 新增 `src/boxpleat/bp/sweep/`：
  - `lineSegment.js`（LineSegment：$coefficients/$origin/$direction 细分不变）
  - `generalComparators.js`（event/status 比较器：位置→slope→type→wrapDelta→key）
  - `generalEventProvider.js`、`generalIntersector.js`（RELAXED_EPSILON 共线检测、
    crossPoint 吸附、violatedEnd、细分守卫）
  - `generalUnion.js`（GeneralUnion：generalEndProcessor 处理 `>>` 形态）
  - `arcSegment.js`（ArcSegment：圆交生成器、$inArcRange 向量判定、$anchor）
  - `arcChainer.js`（ArcChainer：弧控制点挂到路径点）
  - `rrIntersection.js`（RRIntersector/RREventProvider/RRIntersection/yIntercept）
  - `segment.js` 补 SegmentType 导出
- **fix(statusBST)**：`$insert` 改为 RavlTree 语义——等价 key 覆盖值而非重复插入。
  根因：`DivideAndCollect._processStart` 在 intersector 前插事件时会把同一事件
  re-queue 二次处理，数组 BST 无条件 splice 产生重复节点，`$delete` 只删一份，
  残留副本污染 `$getPrev` → `$wrapCount` 损坏 → isInside 误判（内接菱形 T-junction
  案例右半边界全部丢失，0 路径输出）。线性扫描做等价判定，不依赖二分路径在
  容差比较器下的一致性。
- **BP live oracle 对照**（tsx 实跑 BP Studio 同一输入）：GeneralUnion 6 例 +
  RRIntersection 4 例全部**逐位一致**（exact JSON match），含旋转 square 重叠、
  包含、共线部分共边、全重合、内接菱形 T-junction、圆角矩形 arc-arc/arc-line 交。
- 测试 +12 → boxpleat 33 suites / 143 tests；全量 76 suites / 969 tests passed

## [2.117.0] - 2026-12-19

### feat(boxpleat/bp/sweep): sweepLine + AAUnion / RoughUnion 移植

- 新增 `src/boxpleat/bp/sweep/`：
  - `heap.js`（BinaryHeap）、`statusBST.js`（有序数组 BST 替代 RavlTree）
  - `events.js`、`segment.js`（AALineSegment）、`aaEventProvider.js`（32-bit key 编码）
  - `intersector.js`（Intersector/AAIntersector）
  - `sweepLine.js`（SweepLine / DivideAndCollect / PolyBool / UnionBase / Initializer）
  - `chainer.js`（Chainer / UnionChainer）、`aaUnion.js`（AAUnion / RoughUnion / ListUnionFind）
- **BP live oracle 对照**：两个重叠正方形 union 的路径与 BP **完全一致**（8 顶点同序）
- 测试 +4 → boxpleat 32 suites / 131 tests passed
## [2.116.0] - 2026-12-19

### feat(boxpleat/bp): pointInPolygon 精确版移植

- 新增 `src/boxpleat/bp/pointInPolygon.js`（BP pointInPolygon.ts：PNPOLY 精确有理数 + 边界选项）
- 测试 +3 → boxpleat 31 suites / 127 tests passed
## [2.115.0] - 2026-12-19

### feat(boxpleat/bp): float.ts 移植（EPSILON 比较 / fixPath）

- 新增 `src/boxpleat/bp/float.js`：EPSILON、isAlmostZero、epsilonSame、fixZero、floatXyComparator、fixPath
- 测试 +4 → boxpleat 30 suites / 124 tests passed
## [2.114.0] - 2026-12-19

### feat(boxpleat/bp): contour/bands.ts 移植

- 新增 `src/boxpleat/bp/bands.js`：`Bands`（fromRects/fromPaths/union/subtract/intersect/transpose/erode/toRects/zip）
- 测试 +4 → boxpleat 29 suites / 120 tests passed
## [2.113.0] - 2026-12-19

### feat(boxpleat/bp): contour/glue.ts 移植

- `glue.js`：`glue(paths, rects)`（网格边共线消去 + 左边最优先成环）
- 测试 +2 → boxpleat 27 suites / 116 tests passed
## [2.112.0] - 2026-12-19

### feat(boxpleat/bp): invasion.ts 移植 + ValidJunction.$invasion

- `junction.js`：`$invasion`（`_computeInvasion` / `_isSmall` / `_makeInvasion`）
- `invasion.js`：`updateInvasions` / `getInvasions` / `fitsAt` / `carveLeaf` / `expandOuter` / `span`
- 测试 +3 → boxpleat 26 suites / 114 tests passed
## [2.111.0] - 2026-12-19

### feat(boxpleat/bp): contour/expand.ts + carve.ts 移植（tracing 前置）

- `contourExpand.js`：`simplify` / `expandPath`
- `carve.js`：`cornerRect` / `carveCorners`（角锚矩形抠除，保留连通分量）
- 测试 +3 → boxpleat 25 suites / 111 tests passed
## [2.110.0] - 2026-12-19

### test(boxpleat/bp): 自算 device 线（40 条）被 BP CP 全覆盖的集成校验

- 我们计算出的 4 个 stretch 的 `drawRidges + axisParallels` 共 **40** 条线，
  全部能被 BP 生成的 `dinosaur-cp.fold` 的分段边共线覆盖（40/40）
- 说明 device 侧的线计算与 BP CP 一致；剩余缺口只在 hinge tracing / 外部 pleats / assignRidges
- 测试 +1 → boxpleat 24 suites / 108 tests passed
## [2.109.0] - 2026-12-19

### feat(boxpleat/bp): path.ts 其余 helper 移植（deduplicate / isClockwise / pathRightCorners）

- 测试 +3 → boxpleat 24 suites / 107 tests passed
## [2.108.0] - 2026-12-19

### feat(boxpleat/bp): FaceMap + resolveAxes 移植（axisParallel.ts 前置）

- 新增 `src/boxpleat/bp/faces.js`（BP cp/faces.ts）：
  - `FaceMap`：半边结构、面枚举、`$faceBeside`、`resolveAxes`、`parity`
- 测试 +4（parity、方形内外面、hinge 方向决定 axis/phase）→ boxpleat 24 suites / 104 tests passed
## [2.107.0] - 2026-12-19

### feat(boxpleat/bp): subdivide 移植（faces.ts 前置）

- 新增 `src/boxpleat/bp/subdivide.js`（BP geometry/subdivide.ts）：
  - 线段两两求交（含 T-junction、共线重叠），按参数排序切分并合并同边
- 测试 +3（交叉 / T 接 / 共线重叠）→ boxpleat 23 suites / 100 tests passed
## [2.106.0] - 2026-12-19

### feat(boxpleat/bp): mapDirections + createHingeSegments 移植（contour tracing 前置）

- `src/boxpleat/bp/hingeSegment.js`（BP path.ts / trace/hingeSegment.ts）
- 测试 +2 → boxpleat 22 suites / 97 tests passed
## [2.105.0] - 2026-12-19

### feat(boxpleat/bp): Quadrant + Partition 外部连接 + Device.$drawRidges 移植

- `configuration.js`：
  - `makeQuadrant(code, tree)`（`$getOverlapCorner` / `$point` / x,y）
  - `Repository.quadrants` map（由 junction 的 c[0]/c[2] 生成 quadrant code）
  - `Partition`：`$externalCornerMaps`、`_getExposedOverlap`、`$getExternalConnectionTargets`、`$getExternalConnectionTarget`、`$resolveDivision`、`_findOverlapForFlap`、`_getParent`
  - `Device`：`_innerRidges` / `_neighbors` / `$getConnectionRidges` / `_getOuterRidges` / `_rawRidges` / `_ridges` / `$ridgeLines` / `$drawRidges`
- **BP live oracle 对照**（恐龙 v3 布局）：drawRidges 数 `1,5:8 / 2,4:8 / 3,5:8 / 3,6:9` ✓，且 stretch 1,5 的 8 条线 JSON **逐字一致**
- 测试 95 passed（22 suites）

## [2.104.0] - 2026-12-19

### feat(boxpleat/bp): Line.$distinct / $subtract 移植（drawRidges 前置）

- `geometry.js`：`Line.$distinct`、`Line.$subtract`（+ `_cancel` / `_cancelCore`）
  - 对同斜率线做线段减法（拆段/去包含）
- 测试 +2（0-4 线段减去 1-2 → (0,1)+(2,4)；distinct 去重）
- boxpleat 22 suites / 95 tests passed
## [2.103.0] - 2026-12-19

### feat(boxpleat/bp): 恐龙 CP 的 maekawa-fixed 变体（12 边翻转）

- 新增 `src/boxpleat/bp/dinosaur-cp.maekawa-fixed.fold`：
  - 在 BP 原始 CP 基础上翻转 12 条边的 M/V（hill-climb 解 44 约束）
  - `origami kawasaki` 44/44 ✓、`origami maekawa` **44/44** ✓（原版 40/44）、`pipeline` PASS
  - 注意：仅满足局部必要条件（Kawasaki+Maekawa），全局层序未验证
- 测试 +1（boxpleat-bp-dinosaur-cp.test.js：diff 12 边 + 44 顶点全满足 |M-V|=2）
- boxpleat 22 suites / 93 tests passed

## [2.102.0] - 2026-12-19

### feat(boxpleat/bp): Region.$axisParallels / Device.$axisParallelLines 移植

- `configuration.js`：`computeAxisParallels(shape, direction)`（region.ts 逻辑：找整点参考点 → step 向量 →
  网格线 → 与 ridges 求交 → 得 2 交点 = 一条 pleat 线）
- `Device.$axisParallelLines` / `$axisParallels`（对 gadget pieces + addOns 计算并 `_transform`）
- **BP live oracle 对照**（恐龙 v3 布局）：每 stretch 的 device axisParallels 数
  `1,5:2 / 2,4:3 / 3,5:2 / 3,6:0` — 完全一致
- 测试 92 passed（22 suites），dinosaur-layout 测试加了 axisParallels oracle 断言

## [2.101.0] - 2026-12-19

### feat(boxpleat/bp): 恐龙 layout v3 —— 6 个 flap 全覆盖

- 随机搜索（60k 采样，按「覆盖 flap 数 → junction 数」打分）找到全覆盖布局：
  `pos = [(0,0),(-6,-9),(11,1),(1,-3),(5,-5),(4,8)]`, radii `[3,5,4,4,4,4]`
  - junctions `1-5, 2-4, 3-5, 3-6` → stretches `1,5 / 2,4 / 3,5 / 3,6`
  - 6 个 flap 全部参与 junction；每个 stretch 1 config / 2 patterns（BP live oracle 一致）
- 重新生成恐龙 CP：`dinosaur-cp.fold`
  - **213 V / 385 E**，M 100 / V 90 / B 4 / U 191，**174 faces**
  - `origami pipeline` **PASS**
- 测试 92 passed（22 suites）

## [2.100.0] - 2026-12-19

### feat(boxpleat/bp): spanBound 剪枝 + hasOverlappingDevices 边界语义 + 恐龙 layout 升级（4 junctions）

- 新增 `src/boxpleat/bp/spanBound.js`（`createSpanBounds` / `checkSpanBounds`，移植 generators/spanBound.ts）并接入 `patternGenerator`
- `Gadget.$contour` 改为缓存（对齐 BP 的 `Cache`；spanBound 的 companions 过滤依赖引用相等）
- `pathsOverlap(p1,p2,{edgeContact})`：`hasOverlappingDevices` 额外把**共线共享边**视为 overlap
  → stretch 1,3,4 的 config patterns 变为 **1 / 2 / 1**，与 BP live oracle 一致
- `dinosaur-layout.json` 升级为 4-junction 布局：
  - `pos = [(0,0),(-7,-6),(-3,-1),(4,-6),(-2,-14),(-9,9)]`, radii `[3,5,4,4,4,4]`
  - junctions `1-2, 1-4, 2-5, 3-4` → stretches `1,2` / `1,3,4`(2-junction) / `2,5`
- 重新用 BP oracle 生成恐龙 CP → FOLD：**203 V / 370 E**，M 93 / V 80 / B 11 / U 186，**169 faces**；`origami pipeline` **PASS**
- 测试 92 passed（22 suites）

## [2.99.0] - 2026-12-19

### fix(boxpleat/bp): `_processDetour` 补上 piece shift/offset（BP 行为）

- BP `Piece._processDetour` 在匹配前先给 detour 点加上 `this._shift`（shift+offset）；
  我们漏了这一步 → `$isDetourValid` 对带 shift 的 piece（反转的 kamiya gadget）返回 false →
  `restoreCandidates` 返回 null → SIMPLE join 产出 0 device
- 修复后：4-junction 恐龙候选布局的 stretch 1,3,4（2-junction bridge）产出
  **3 configs**（partitions 2/2/1），与 BP live oracle 一致
- 测试 +1（boxpleat-bp-detour.test.js）→ boxpleat 22 suites / 92 tests passed
## [2.98.0] - 2026-12-19

### feat(boxpleat/bp): 恐龙 CP 产出（BP oracle getCP → FOLD）+ 管线验证

- 用 BP Studio 引擎（live oracle，`LayoutController.getCP(square [-16,16]^2)`）为
  `dinosaur-layout.json` 生成 crease pattern → 转为 FOLD：
  `src/boxpleat/bp/dinosaur-cp.fold`
  - **213 V / 378 E**；assignments M 87 / V 86 / B 4 / U(auxiliary-hinge) 201
  - `extractPlanarFaces` 补 `faces_vertices` → **168 faces**
- 验证：
  - `origami kawasaki`：40/40 顶点在 ±5° 内 ✓
  - `origami maekawa`：37/40（3 个顶点 M=5/V=5，来自未赋值的 auxiliary hinge 线）
  - `origami pipeline`：**PASS**（G1 ✓ G5 faces 168 ✓ G6 deliver ✓；G2–G4 因 detectCurved 判 N/A，
    4 个 deg2 转角 >5°）
- 测试 +3 → boxpleat 21 suites / 91 tests passed
## [2.97.0] - 2026-12-19

### feat(boxpleat/bp): 恐龙 BP 风格 layout（flap 位置/尺寸，对接 BP flap 模型）

- 新增 `src/boxpleat/bp/dinosaur-layout.json`：
  - 6 个 point flap（width=0,height=0），radius = dinosaur.json 的 stick 长度（head 3, tail 5, legs 4×4）
  - 位置：head(7,3), tail(0,8), leg_fl(-5,7), leg_fr(-8,0), leg_bl(-4,-7), leg_br(6,-5)
- 新增 `src/boxpleat/bp/dinosaurLayout.js`：`toBPInput()`（edges+flaps）/ `buildDinosaurTree()`
- **BP live oracle 验证**：stretches = `['1,2','2,4','4,5']`（各 1 junction），每个 1 config / 1 partition / 2 patterns ✓
  - 随机环形布局搜索（20k/60k 采样）得到的最新 BP-valid 布局（最多 3 个 valid junction）
- 测试 +3 → boxpleat 20 suites / 88 tests passed

## [2.96.0] - 2026-12-19

### feat(boxpleat/bp): baseJoin / standardJoin 移植

- `geometry.js`：`Matrix.$getTransformMatrix`、`Line.$xIntersection/$yIntersection/$gridPoints/$reflect/$xOrient/$toILine`、`triangleTransform`
- `gadget.js`：`AddOn` 类（standard join 产物：contour + dir）
- `configuration.js`：Device `$addOns` 从 data 构造；`$regionPaths` 含 addOns
- `joiner.js`：
  - JoinLogic：`_isSimple` / `_isPointingInwards`
  - `BaseJoinLogic`（`_baseJoinIntersections` / `_tryJoin`）
  - `StandardJoinLogic`（`_convexStandardJoin` / `_concaveStandardJoin` / `_tryConvexTransform` / `_substituteEnd` / `closestGridPoints`）
  - Joiner：`$baseJoin` / `$standardJoin`，`$join` 分派补齐
- **oracle 对照（live BP）**：
  - base join（r11@(0,0), r4@(7,14), r6@(15,8)）：1 config / 1 pattern / 1 device / addOns 0 / `BASE_JOIN` ✓
  - standard join（r11@(0,0), r2@(5,12), r6@(15,8)）：1 config / **2 patterns** / 1 device / addOns 1 / `STANDARD_JOIN` ✓
- 测试 +2 → boxpleat 19 suites / 85 tests passed

## [2.95.0] - 2026-12-19

### feat(boxpleat/bp): fan（3-item joint）移植 — fanJoin / mergeFanJoins / _applyPlan fan 分支

- `joiner.js`：`fanJoin`（两个 joiner 共享 middle candidate，各自 join 后 merge）、`mergeFanJoins`（合并 middle gadget 的 detours/anchors）、`hasOverlappingRegions`
- `configuration.js`：`deviceGenerator` 3-overlap 走 `fanJoin`
- `generalContext.js`：`_applyPlan` fan 分支（middle = sorted[1] 放前，relayed 各自成 partition）
- **fan oracle（BP live）验证**（fourFlap.spec.ts "Fans" 前三例）：
  - perfect+perfect：3 junctions → 1 config / 1 partition / 1 pattern / 1 device ✓
  - perfect+simple：1 config / 1 pattern ✓
  - simple+simple：1 config / 1 pattern ✓
- 测试 +3 → boxpleat 18 suites / 83 tests passed

## [2.94.0] - 2026-12-19

### feat(boxpleat/bp): split join 全通（_searchSplitJoin / doubleRelay / 2-device 定位 / overlap 语义修正）

- 新增 `src/boxpleat/bp/splitJoin.js`（`cover / toSplitItems / forJoining / isRelayedOntoJoin / getExposedPart / replaceIntersectionCorner`）
- `generalContext.js`：`_searchSplitJoin` + `_searchJoinPartitions` + `_searchJoin`；relayedJoin 守卫
- `configuration.js`：
  - `doubleRelay` 切割循环（原只保留奇面积返回路径）
  - `singleJunctionPositioner` 补 **2-device** case（`devices[1].$offset = sx - g2.widthSpan - g1.rx(o2.c[0].q, 0)`）
  - `PositioningContext._setupSlackForOverlap`（内部角 → slack）
  - `Gadget.$setupConnectionSlack / $getConnectionSlack`
- **`pathsOverlap` 语义修正**：BP 的 `Overlap.$test` 只算**正面积交叠**，边界相切/公共边不算；我们原来 `segIntersect` 把顶点相切也算 → slack 多推 3 格（4 而不是 1）
  - 改为：proper crossing / 严格内部点 / centroid / 边中点 判定
  - 影响：split 配置的 `checkJunction(0)` 由 false → true
- **split oracle（BP live）全中**：flaps r15@(0,0)、r6@(7,20)、r5@(16,12)
  - stretches `['1,2,3', '2,3']`
  - stretch 1,2,3 → **1 config / 2 partitions / 1 pattern / 2 devices** ✓
  - stretch 2,3 → **1 config / 1 partition / 2 patterns / 1 device each** ✓
- 测试 +3（splitjoin 文件）+ 更新 overlap 语义测试 → boxpleat 17 suites / 80 tests passed

## [2.93.0] - 2026-12-19

### fix(boxpleat/bp): 补全 Pattern 校验（Device init/定位/contour + hasOverlappingDevices）+ gops memo key 修正

- **gops memo key bug**：BP `getOrderedKey(key1,key2)` 是 `key1<<16|key2`（有序），我们用了排序后的 key →
  `generate(4,2,7)` 与 `generate(2,4,7)` 共用了 memo，返回 0 piece；修正为有序 key
- **Device 补全**（BP device.ts）：
  - `$init` / `$updatePosition`（`_delta`、`$anchors`）/ `_transform`
  - `$isBridge` / `$regionPaths` / `$contour` / `$getDraggingRange` / `$center`
  - `$offset` getter/setter 修正（基于 `$getDisplacement`）
- **Partition 补全**：`$cornerMap`、`$constraints`、`$displacementReference`（跳过 coincide）、`$getDisplacement`
- **Pattern 补全**：device 初始化循环（`$displacementReference.e >= 0` 或依赖 device `$initialized`）、bridge device `$center()`、`hasOverlappingDevices` 检查、`$getConnectionTarget`、`_getDeviceOfConnection`
- **Configuration**：`overlapMap`（-1,-2,… → [partitionIndex, overlapIndex]）
- **bridge oracle 现在与 BP 完全一致**：1 config / **6 patterns** / devices per partition **2,3,3** / overlaps 无 gadget
  （修复前：12 patterns、UNIVERSAL gadget 的错 config）
- 测试：bridge 测试加严；boxpleat 16 suites / 76 tests passed

## [2.92.0] - 2026-12-19

### feat(boxpleat/bp): 2-joint bridge 移植（findBridge / _searchBridged / mergePartitions / filterBridgePlans）

- `generalContext.js`：
  - `findBridge` / `mergePartitions` / `filterBridgePlans`
  - `_searchBridged(ranks)`（两组 joint plans 的笛卡尔积、`$applyPlan` 两处、bridge rest 检查 ox/oy>0 且非奇面积）
  - `$checkPreconditions` 放宽为 `_joints.length==1 || findBridge(...) !== undefined`
- bridge oracle（bridge.spec.ts 第一例）：
  - `(0,1,10),(0,2,10),(0,3,1)` + flaps (0,0),(16,16),(9,7)
  - 命中 **1 config**，partitions = `0:2x2`、`1:2x4`、`2:4x2` ✓（与 BP 输出一致）
- **遗留差异**： BP 输出 6 patterns，我们 12；
  - 我们的 config 第三个 partition 带 UNIVERSAL gadget（BP 该 config 无 gadget）
  - 推测原因：未移植 `Pattern` 的 device `$init` + `hasOverlappingDevices` + span bounds 剪枝 → Pattern 校验过宽
- 测试 +2 → boxpleat 16 suites / 76 tests passed
- 尚未移植：split join、fan、baseJoin/standardJoin、恐龙 BP layout

## [2.91.0] - 2026-12-19

### feat(boxpleat/bp): stretch 分组移植（tasks/stretch.ts）

- 新增 `src/boxpleat/bp/stretch.js`：
  - `grouping()`：按 quadrant code 做并查集分组（同一 junction 的 $q1/$q2 union），按 flap 对顺序输出 junctions
  - `checkGeometricalCovering()` / `getUncoveredJunctions()`：矩形覆盖检查（getBaseRectangle / $isCloserThan / $orientedIds / $isCovered 递归判定）
  - `buildStretches()`：分组 + covering 过滤 + junctionToJSON 后按首个 junction 的 f 做 `$toOrientedJSON` 互换
- threeFlap live oracle 对照：
  - stretches = **`['1,2,3', '1,3']`**（2 junctions / 1 junction）✓
  - stretch 1,2,3 → 1 config / 1 pattern(valid) / 1 device / 2 gadgets ✓
  - stretch 1,3 → 1 config / **2 patterns**(valid) / 1 device / 1 gadget ✓
- 测试 +2 → boxpleat 15 suites / 74 tests passed

## [2.90.0] - 2026-12-19

### feat(boxpleat/bp): GeneralConfigGeneratorContext 单 joint 路径 + threeFlap oracle 全中

- 用 `npx tsx --tsconfig test/tsconfig.json` 直接跑 BP Studio 源码当**活 oracle**（不用装全量依赖）
  - BP 输出：stretch "1,2,3"（2 junctions，oriented JSON：junction(2,3) 经 `$toOrientedJSON(f)` 互换 c[0]/c[2]）
  - 结果：1 config / 1 partition（SIMPLE join、overlap oy 5→4）/ 1 pattern valid / 1 device / 2 gadgets
- 关键发现：该 config 不是来自 plan（rank 8/9），而是 **rank 3 的 `_searchRelayJoin`**（strategy=SIMPLE，`o.oy -= n`）：
  - `$search` 的顺序：plans → splitCount==0 → rank>RELAY_RANK 时 `_searchRelayJoin(overlaps, rank-1)`
- 新增 `src/boxpleat/bp/generalContext.js`：
  - `GeneralConfigGeneratorContext`（joints 分组、maxRank、`$rankCombination`、`$search`、`_makePlan/_applyPlan/_joinOverlaps/_searchRelayJoin`）
  - `generalConfigGenerator`（rank 0..maxRank，$first 语义）
  - `configuration.js` 的 `configGenerator` 在 junctions>1 时走 general
- **threeFlap oracle 验证**：1 config / 1 pattern(valid) / 1 device / 2 gadgets；overlaps 与 gadget JSON 与 BP 输出**逐字节一致**
- 测试 +3 → boxpleat 15 suites / 72 tests passed
- 未移植：stretch 分组（多 stretch）、2-joint bridge、split join、fan、base/standard join

## [2.89.0] - 2026-12-18

### fix(boxpleat/bp): Piece.$points/$shape 缓存 + $anchors 改回引用相等（对齐 BP）

- 发现偏差：BP `getIdentical(contour, p)` 用 `contour.includes(p)`（**引用相等**），而我们的 `$points` 每次返回新 Point 对象，所以之前用了 `.eq` 等值比较
- 修正：
  - `Piece.$points` / `Piece.$shape` 改为实例级缓存（同一批 Point 引用），`$shrink/$reverse/$offset/$addDetour/$clearDetour` 时清缓存
  - `Piece.$anchors` 改回 `contour.includes(p[1])` / `includes(p[3])`
- 结果：kamiya gadget 的 anchor 现在按 BP 语义为 `[null...]`（anchor1 由 eq 命中变 false）
- 但 threeFlap 集成仍 0 pattern：
  - SIMPLE join 条件仍失败（int=(4.625,1.875), pt=(9,5), bv=(10,10)，int−pt 不平行 bv）
  - PERFECT 仍被 precondition 拒（方向不平行）
  - 所有 rank 8/9 计划都试过 → 0 config
- 测试 69 passed（boxpleat 14 suites）

## [2.88.0] - 2026-12-18

### feat(boxpleat/bp): Joiner 部分移植（joinee/joineeBuilder/joinLogic/simpleJoinLogic/joinCandidate）

- `src/boxpleat/bp/joiner.js`：
  - `isInside`（winding 算法）、`QV`
  - `getJoinCandidates` / `toCandidate` / `toUniversalCandidate` / `restoreCandidates` / `mergeAnchors`
  - `Joinee` / `JoineeBuilder` / `JoinLogic` / `SimpleJoinLogic`（simple + perfect join）
  - `Joiner`（构造：oriented/q/s1/s2/cw/q1/q2/candidates/intersectionDist；`$simpleJoin` / `$getRelayJoinIntersection`）
  - `baseJoin` / `standardJoin` 暂未移植（直接 yield 空）
- `gadget.js` Piece 补：`$offset` / `$direction` / `$clearDetour` / `$addDetour` / `$isDetourValid` / `$originalContour`（`$points` 含 shift+offset）
- `configuration.js`：`deviceGenerator` 加 overlaps.length==2 走 Joiner；`Repository.$getJoiner` 缓存
- **集成状态**：threeFlap 的 kept[0,1] 计划：
  - PERFECT → 两 gadget 方向不平行 → 被 precondition 拒绝
  - SIMPLE → Joiner 建好（g1=1, g2=1），但 `SimpleJoinLogic` 的 onJoinLine 条件失败（int−pt 不平行 bv）→ device 0 → 仍 0 config
  - 说明某处几何/参数与 BP 有偏差，待调试（下一步）
- 测试 +4 → boxpleat 14 suites / 69 tests passed

## [2.87.0] - 2026-12-18

### feat(boxpleat/bp): jointPositioner + QV/distTriple/rx/$intersects + convertIndex 对齐

- `src/boxpleat/bp/jointPositioner.js`：移植 jointPositioner（getRootCorners / pushTowardsJoint / measure / pushOutwards / checkDeltaRay）+ QV 向量表 + getJointCodes
- `tree.js`：`distTriple(tree,i1,i2,i3)`（NodeSet.$distTriple 等价）
- `configuration.js`：
  - `convertIndex`（-i-1）——修 cleanUp 把 overlap id 映射成负码（原来映射成正下标）、`_getNextIndex` 恢复 convertIndex
  - `PositioningContext` 补 `$getSpan` / `$getJunctions` / `$getRelativeDelta`
  - `Repository` 加 `tree` 参数与 `$getMaxIntersectionDistance`
  - `Pattern._position` 接上 jointPositioner
- `gadget.js`：`Gadget.rx(q1,q2)`、`Gadget.$intersects(p,v)`
- 集成尝试（threeFlap）：relay 计划可产出 2-partition config，但 Pattern 校验 `checkJunction(2)` 失败（widthSpan 6 + span 1 = 7 > sx 6）→ 说明需要 **kept[0,1] 的 join 计划 → 必须移植 joiner**
- 测试 +4 → boxpleat 13 suites / 65 tests passed

## [2.86.0] - 2026-12-18

### feat(boxpleat/bp): Piece.$shape（detour 处理）+ $anchors + Gadget.$contour

- `gadget.js`：
  - `Piece.$points` 改为 Point 实例
  - `Piece.$shape`：contour + ridges，按 `_processDetour` 应用 detour（移植自 piece.ts）
  - `Piece.$anchors`：anchors 1/3 仅当 contour 仍包含该点时存在（detour 后可能为 null）
  - `Gadget.$contour`：join 各 piece 的 contour（不缓存，因为 piece 会变动）
  - **修 bug**：Gadget 构造改为总是 `new Piece(p)` copy（原来对 Piece 实例直接复用 → `$reverseGPS` 会改到原 gadget 的 pieces）
- 实测 universalGPS gadget（o=(1,7), sx=11）：
  - p1 detour 后 contour = (0,0),(10.75,4.75),(9,2)，anchors[1] = null
  - gadget contour = (0,0),(2,3),(10.75,4.75),(9,2)
- 测试 +3 → boxpleat 12 suites / 61 tests passed

## [2.85.0] - 2026-12-18

### feat(boxpleat/bp): relayOntoKept 移植（searchUtils/relay.ts）

- `src/boxpleat/bp/relay.js`：`relayOntoKept(o, s, narrow, wide, farFlap)` + CornerType/Direction 常量
  - 纯组合逻辑：切掉与 narrow/wide 邻居重叠的部分，接 internal / intersection / socket 角
  - `s == UR` 时设 `shift`
- 分析：threeFlap joint 在 rank 8 的**第一个** plan 是 `kept[0]`（relay，不需要 joiner）；joiner 只在 kept=[0,1] 的 join plan 里才需要 → relay 路径可先打通
- 测试 +2（relay 文件），boxpleat 11 suites / 58 tests passed

## [2.84.0] - 2026-12-18

### feat(boxpleat/bp): joint plans / rank 移植（searchUtils/plan.ts + rank.ts）

- `src/boxpleat/bp/plan.js`：
  - `JoinStrategy` / `GadgetStrategy` 枚举、`RELAY_RANK` / `JOIN_RANKS` / `HALF_INTEGRAL_CONNECTION_RANK`(8) / `UNIVERSAL_CONNECTION_RANK`(9) / `MAX_CONNECTION_RANK`
  - `resolveJoinRank` / `STRUCTURES` / `getRelays` / `isOddArea` / `product` / `getRank` / `createPlans` / `sortByWidth` / `createJointPlans`
- threeFlap joint（sizes (1,5)、(4,2)）实测：**14 plans**，min rank **8**（HALFINTEGRAL），最高级 plan：kept[0,1] + PERFECT join + gadgets [HALFINTEGRAL, undefined]
- 测试 +4 → boxpleat 10 suites / 56 tests passed
- 下一步：joiner（simpleJoinLogic/joinLogic/joinCandidate/joinee）才能真正合并 overlap 产出 1 config / 1 pattern

## [2.83.0] - 2026-12-18

### feat(boxpleat/bp): ConfigGeneratorContext 重构 + PositioningContext 链检查（singleMode）

- `configuration.js`：
  - 新增 `cleanUp()`（负 id → overlap 下标）、`ConfigGeneratorContext`（`$toOverlap` / `$cut` / `$make`，含 raw/singleMode 语义）
  - `singleGadget` / `doubleRelay` / `singleConfigGenerator` 改为接收 context
  - `Configuration` 接收 `singleMode` 参数（raw 处理）
  - `PositioningContext` 补齐 `$checkJunctions(singleMode)` / `_checkJunction` / `_getSpan` / `_getSlack` / `_getNextIndex`
  - `Pattern._position` 传 `$singleMode` 并修正 `isJoint = !singleMode && junctions>1`
- threeFlap per-junction（singleMode 上下文）：
  - j0 (ox1,oy5,sx9) → kamiya 2 pieces，1 config ✓
  - j1 (ox1,oy1,sx3) → kamiya 2 pieces，1 config ✓
  - j2 (ox4,oy2,sx6) → plain GOPS 1 piece，1 config ✓
- 测试 +3（configcontext 文件）；boxpleat 9 suites / 52 tests passed
- 尚未移植：GeneralConfigGeneratorContext / joiner（把 3 个 junction 合成 1 config 1 pattern）

## [2.82.0] - 2026-12-18

### feat(boxpleat/bp): junction 枚举（AABB 碰撞 + createJunction）+ joint 分组 + 前置条件检查

- `src/boxpleat/bp/junctionTask.js`：
  - `computeAABB(tree)`：节点 AABB $base/$key（internal = 子节点 key 的并）
  - `computeJunctions(tree)`：叶对 AABB 碰撞（gap=dist）→ `createJunction`
  - `jointsFromJunctions()`：按 quadrant code (nodeId,q) 分组，>1 junction 的为 joint
  - `checkPreconditions()`：≤2 joints、每个 2 或 3 junctions（findBridge 未移植，2-joint 返回 false）
- threeFlap oracle：3 个 valid junction（1-2,1-3,2-3）/ 1 个 joint（node 2, q0, 2 items）/ preconditions true ✓
- twoFlap：1 junction、0 joint ✓
- 恐龙 12×12 COrigami packing 布局试跑：14 个 junction **全 invalid**、8 joints、preconditions false
  - 原因：COrigami packing 的相邻矩形紧贴（l2 == r1 → sx=0），不满足 BP 的 junction 几何；BP 的 layout 需要 **circle-packing 式的位置**（点 flap 时 valid ⇔ dx²+dy²≥(r1+r2)²）
- 测试 +4

## [2.81.0] - 2026-12-18

### feat(boxpleat/bp): P3 前置——Line/Matrix + rationalPath 工具 + 简化多边形重叠检测

- `src/boxpleat/bp/geometry.js` 增：`Matrix`(2×2 Fraction)、`Line`（$vector/$slope/eq/$contains/$lineContains/$intersectLine/$perpendicular/$transform/$add）、`getIntersection`
- `src/boxpleat/bp/path.js`：`toLines` / `shift` / `join` / `rotate` + `pathsOverlap`（O(n²) 线段相交 + 点内测试，替代 BP 的 sweep-line Overlap 类）
- 测试 +10：`tests/unit/boxpleat-bp-p3-prep.test.js`
- **发现（限制）**：BP Studio generalConfigGenerator 的 `$checkPreconditions` 只支持 **≤2 joints，每个 joint 2 或 3 个 junction**（`_joints.length > 2` → false；每个 joint 的大小必须 2 或 FAN_SIZE=3）。单个 6-flap star（6 个 flap 都有多个 junction）会被拒绝 —— 我们的恐龙 star 需要改 tree 结构（加 river/joint）或扩 BP 支持范围。

## [2.80.0] - 2026-12-18

### feat(boxpleat/bp): P2 完成——single-junction Configuration/Partition/Device/Pattern 管线

- `src/boxpleat/bp/configuration.js`：
  - `Store` / `Partition` / `Device` / `Pattern` / `Configuration` / `Repository`
  - `junctionToJSON`（ValidJunction → JJunction：c[4] / f / ox / oy / sx / tip，CornerType 枚举）
  - `deviceGenerator`（单 overlap：默认 GPS → halfIntegral → universal）
  - `singleJunctionPositioner`（1-device：offset = floor((sx - widthSpan)/2)）
  - `singleConfigGenerator`（`GeneratorUtil.$first` 顺序：singleGadget → doubleRelay → halfIntegral → universal）
- `gadget.js` 补 `widthSpan`/`heightSpan` + `kamiyaHalfIntegral`（port src/core/math/kamiya.ts）
- **twoFlap oracle 完全命中**：1 configuration / 2 patterns / 1 device；每个 gadget 2 pieces、slack 含 0.25 ✓
- 测试 +2（P2 文件 8 条）
- 未移植：多 junction（jointPositioner）、joiner、contour tracing、addOns、device.$init

## [2.79.0] - 2026-12-18

### feat(boxpleat/bp): BP Studio 移植 P2（部分）——GOPS 生成器 + universal GPS gadget

- `src/boxpleat/bp/gops.js`：`generate(ox, oy, sx)`（Generalized Offset Pythagorean Stretch，u·v=ox·oy/2，按效率排序）
- `src/boxpleat/bp/gadget.js`：`Piece`（sx/sy/points/anchors/shrink/reverse）、`Gadget`（anchorMap/slack/addSlack/reverseGPS）、`universalGPS(o, sx)`（重叠奇偶不能解时用 d=2,4,... 放大再 shrink）
- twoFlap oracle 命中：
  - junction o=(1,7), s.x=11 → universalGPS 首个 gadget **2 pieces**（ox 1, oy 7, u 1.75, v 2），slack `[0,0,0.25,0]` ✓
  - 第二个 gadget = reverseGPS，slack `[0.25,0,0,0]` ✓
- 测试 +6：`tests/unit/boxpleat-bp-p2.test.js`
- **尚未完成**：Configuration / Partition / Device / Quadrant / Pattern 定位（1 config / 2 patterns / 1 device 的计数还没复现）

## [2.78.0] - 2026-12-18

### feat(boxpleat/bp): BP Studio 移植 P0+P1（Fraction/Point/Vector + tree/AABB/junction）

- `src/boxpleat/bp/fraction.js`：Fraction 精确有理数（a/s/m/d/n/i + 比较 + toFraction），port 自 BP Studio MIT
- `src/boxpleat/bp/geometry.js`：Couple / Point / Vector（精确 Fraction 坐标）
- `src/boxpleat/bp/tree.js`：buildTree(edges, flaps)（root/children/$dist/$height/leaf AABB）、dist、getLCA
- `src/boxpleat/bp/junction.js`：createJunction → ValidJunction / InvalidJunction（sx/sy、s/o/f/dir/tip、q1/q2）
- oracle 验证（BP Studio test/specs/pattern/twoFlap.spec.ts）：radius 6 两 flap @ (0,0)、(11,5) → ValidJunction s={11,5}、o={1,7}、f={1,1}、dir=0、tip=(0,0) ✓
- 重合 flap → InvalidJunction（sx=0）✓
- 测试 +7：`tests/unit/boxpleat-bp-p0-p1.test.js`
- 下一阶段 P2：Configuration / Partition / Device / Gadget / Piece / Quadrant（two-flap）

## [2.77.0] - 2026-12-18

### feat(boxpleat): solving 第 2 步——pleats 候选分割 + F.1.1 前 3 步过滤（严格读法）

- `src/boxpleat/pleats.js`：
  - `splitGridLines()`：单位正交网格线在每个 CP 交点处切段（vLines/hLines）
  - `candidateSegments()`：由切点生成候选线段
  - `filterPleatCandidates()`：F.1.1 step3 ——「严格垂直穿过 hinge」或「经过 X 形顶点（≥4 ridge 汇点）」
  - `buildPleats()`：入口
- 恐龙连通 packing CP 实测：180 候选 → **保留 4**（all X-vertex，0 by hinge），丢弃 176
  - 严格「内点相交」读法：hinge 端点接触不算 → byHinge=0
  - merge 试算（临时脚本）：合并后顶点度数最高 34、Kawasaki 大量违例 → 说明此读法/合并实现不完整，**结论：F.1.1 文本无伪代码，读法待校准**
- 测试 +2：`tests/unit/boxpleat-pleats.test.js`
- 下一步：校准 pleat 构造（F.1.1 step 3–5 语义 / 或对照 BP Studio 实现），再做 M/V

## [2.76.0] - 2026-12-18

### feat(boxpleat): solving 第 1 步——packing CP（ridge=矩形直骨架 + hinge + border）

- `src/boxpleat/solving.js`：
  - `rectangleStraightSkeleton()`：轴对齐矩形直骨架（4 角 45° 斜线 + 中脊线；正方形 4 斜线汇中心；宽>高 横脊）
  - `regionsFromLabels()`：从标签网格恢复 region 包围盒
  - `buildPackingCP()`：ridge 边 + hinge 边（区域边界单位段）+ paper border → FOLD-like（assignments 全 `U`）
- 恐龙连通 packing 实测：61 顶点 / 78 边（ridge 30、hinge 44、border 4）；度数分布 deg2:36、deg3:22、deg5:2、deg8:1
- 用 `origami kawasaki/maekawa` 试跑未赋值 CP：→ 提示「Flat dieline — 无内部折痕顶点」（`U` 不算折痕）；全 `M` 试跑 → maekawa 25 顶点超差（预期：未做 M/V）
- 测试 +6：`tests/unit/boxpleat-solving.test.js`
- 下一步：pleats（F.1.1 五步过滤）+ M/V 赋值

## [2.75.0] - 2026-12-18

### feat(boxpleat): hinge 连通分量校验 + 连通 packing 搜索

- `hingeSegments()` / `hingeComponents()`：从 packing 标签网格提取相邻 flap 间的 hinge 线段，并求「共享顶点」连通分量数（COrigami Appendix F：每个 hinge 连通分量 ↔ stick-figure 树的一个 joint）
- `findConnectedPacking()`：随机化 flap 朝向重试，找 hinge 分量 = 1 的 packing（确定性 LCG seed）
- 恐龙实测（12×12）：
  - 默认竖条 packing → hinge count **5**（不符 1 joint → invalid）
  - `seed=1` 第 4 次 trial 找到 hinge count **1** 的 packing（44 段 hinge）
- 测试 +2
- 已知限制：expansion 把 flap 矩形尺寸拉大（tail 2×5→2×12，leg 2×4→4×10），flap 长度语义待确认

## [2.74.0] - 2026-12-18

### feat(boxpleat): packing（回溯矩形放置 + 矩形扩张满铺）

- `src/boxpleat/packing.js`：
  - `flapRects()`：叶 flap → 2×L 矩形
  - `packRectangles()`：回溯非重叠放置（按面积降序、两种朝向）
  - `expandPacking()`：矩形扩张（flap expansion）——保持矩形逐格生长，回溯填满整张纸
  - `packingToString()`：ASCII 布局
- 恐龙实测（12×12）：48/144 初始覆盖 → 扩张后 6 块 2×12 满铺 144
- 测试 +4：`tests/unit/boxpleat-packing.test.js`
- 已知缺口：hinge 连通分量 ↔ 树节点 的 COrigami 约束未实现（下一步）

## [2.73.0] - 2026-12-18

### feat(boxpleat): T-066 设计能力起步——COrigami 式 stick figure 输入 + E.1 网格尺寸启发式

- `src/boxpleat/stickfigure.js`：语义 stick figure（树：节点=joint，边=stick：length/azimuth/elevation）
  - `validate()` 树合法性（节点引用 / 无环 / 连通 / 边数=nodes-1）
  - `classify()` 叶边=flap、内部边=river；`stats()`；`diameter()` 加权直径
- `src/boxpleat/grid-size.js`：COrigami Appendix E.1 网格尺寸启发式
  - 四大 flap: l²；river（邻居全 flap）: max(k·m, k²)；river 其他: k²；其余 flap: 2l²
  - G = max(ceil(√Σa), D)；对称且为奇 → +1
- `src/boxpleat/dinosaur.json`：T-066 盲测目标 stick figure（4 腿 + 长尾 + 小头，6 叶 flap）
  - 实算：area 123 → ceil(√123)=12，diameter 9 → **G_init = 12**（偶）
- 测试 +6：`tests/unit/boxpleat-grid-size.test.js`
- 参考：COrigami, arXiv:2606.26299 §3.1 + Appendix E.1（仅取算法；无公开代码）
- 下一步：packing（回溯矩形装箱）→ pleats/ridges + M/V solving

## [2.72.5] - 2026-12-18

### fix(pipeline): 大副复核响应（v2.72.0–2.72.4 判「不成立」）

- **A 更正**：v2.72.0 的 pipeline 实际 **5 门**（faces/G6 是 2.72.1 才加）；并补上 G6 deliver 也查 `preview.html` 非空（原来只查 animation+steps）
- **E 修正**：curved 豁免改为 **几何判定 `detectCurved()`**（deg2 顶点转角 >5° 的个数 ≥3）而非 `metadata.curved` 布尔；
  - 堵住「birdBase 挪点 + metadata.curved=true → PASS」的不可证伪绕过
  - G2 detail 明确写「引擎用直线近似，未做真实曲线折叠验证」
  - scale 实测 514 个 deg2 turn>5° → curved: true（N/A）
- 测试 +3（detectCurved: birdBase false / 仅有 flag 不能伪造 / 折线 true）
- 顺带记大副复核中的数字更正：562 个度2 顶点 13 种转角，{0.7,15.8,36.5} 仅覆盖 184/562=32.7%

## [2.72.4] - 2026-12-18

### fix(templates): scale 标为 curved（非平折）→ 20/20 templates PASS

- scale：562 个度2顶点转角 0.7/15.8/36.5° → curved-crease pattern；Kawasaki/Maekawa（flat-foldability）不适用
- pipeline 增加 curved 豁免：`metadata.curved:true` 时 G2/G3/G4 报 N/A（不算 fail）
- scale 的 faces 用 prune+extractPlanarFaces 重建（647→1，missing 0）→ G5 过
- **20/20 templates PASS**（此前 19/20）
- 整体扫：builtin 8/8；official preset SVG 25 个 → 三判全过 8（非平凡 4）；corpus FOLD/ 78 个（faces 重建后）→ 40 PASS（51.3%）
## [2.72.3] - 2026-12-18

### fix(templates): 19/20 templates faces 重建（prune dangling + extractPlanarFaces）+ waterbombBase 重写

- 自举 sweep：templates 20 → 原本 0 PASS → **19 PASS**（faces 用 prune+extractPlanarFaces 重建；`waterbombBase` 数据坏 → 按官方 waterbomb base 重写：方框+2 对角(M)+2 中线(3V1M) 9V/16E/8F）
- 唯一剩：`scale` — 42 个度4顶点 Kawasaki 全超差（扇区不匀），且 562 个度2顶点的转角 0.7°/15.8°/36.5° → **curved-crease pattern（非平折 CP）**，不在 flat 判据范围 → 保留原样，未改
- 顺带：官方 presets 27 个 .fold 实为 3D foldedForm（不可当 CP 扫）；对 25 个 preset SVG 走 dieline parse+normalize 后：g2 12 / g3 10 / g4 10，三条全过 8/25（非平凡 4）
- 77 corpus（goods/origami-examples 147 .fold）：全门 PASS 3/147（其中 140 个没有 faces_vertices，G5 faces 不过）
- npm test 823 passed
## [2.72.2] - 2026-12-18

### fix(generator): fish / tiger 的 faces 不再是外框 2 三角（自举验证 → 修到 8/8 PASS）

- 自举跑 8 builtin：6 PASS、fish/tiger FAIL（G5 faces: faces 2 · missing 2）
- 根因：`computeFaces` 的 grid 分支不适用 → 回退 earcut 只把外框 4 角剖成 2 个三角，只用了边界没算内部折痕
- 修：在 earcut 之前先「剪掉 dangling(deg1) 边 → `extractPlanarFaces` 平面面片枚举」
- 结果：fish/tiger faces 4 · missing 0 · degenerate 0 → 8/8 builtin 全 PASS；npm test 823 passed
## [2.72.1] - 2026-12-18

### feat(pipeline): 加 G5 faces 一致性 gate + G2 N/A 放行（自举验证第一步）

- pipeline 门序：G1 input → G2 analyze → G3 kawasaki → G4 maekawa → **G5 faces** → G6 deliver
- G5 faces：每个 face 相邻边须在 edges 中 + 无 <3 顶点退化面（= D2 那个债的自动化门）
- G2 analyze：checkedVertices=0（无内部折痕顶点，如 modular/unit）不再判 fail（detail 里写 N/A）
- 自举跑 8 builtin：6 PASS；**fish / tiger FAIL**（faces 2 · missing 2） → 抓到 D2
- 测试更新：crane→6 gate PASS；删 faces→G5 FAIL
## [2.72.0] - 2026-12-18

### feat(cli): `origami pipeline` —— 完整验证管线一条命令（5 道 gate，PASS/FAIL）

```bash
origami pipeline <file.fold> --output-dir ./out
origami pipeline --pattern crane --output-dir ./out --json
```

Gate 序列（全过 = PASS exit 0；任一 FAIL = exit 1）：
- G1 input（读/生成 FOLD）
- G2 analyze（validateFlatFoldability(): failCount=0）
- G3 kawasaki（strictKawasaki(): outOfTolerance=0）
- G4 maekawa（analyzeMaekawa(): outOfTolerance=0）
- G5 deliver（animation.svg / steps.svg / preview.html 非空）

（注：gate 是必要条件门，不等于「像不像」验收 —— 见 docs/VERIFICATION-BOUNDARIES.md）

测试：`tests/unit/pipeline.test.js` 2 条（birdBase→PASS；去 faces→G5 FAIL）。
## [2.71.5] - 2026-12-18

### fix(dieline): exportToSVG 的 viewBox 用真实 bbox（原来硬编码 0 0 100 100 → 大坐标全被裁）

- 真实刀模（TruePack 1224×1057）解析后 `dieline export -f svg` 只剩中间一条小线（viewBox 100×100）
- 修：由顶点包围盒算 viewBox（+1% padding）
- 复查：truepack.svg 导出截图 → 完整展开图（4 壁+盖+插舌）；npm test 819 passed
## [2.71.4] - 2026-12-18

### fix(dieline): SVG parse 的 faces 改用 extractPlanarFaces（原来 edgesToFaces 只给 1 个大面）

- 真实刀模（TruePack 4×4×4 / tria mailer）parse 后 faces_vertices 只有 **1** 个巨大的面（edgesToFaces 的旧行为）
- 改：segmentsToFold 优先 `extractPlanarFaces`（失败才回退 edgesToFaces）
- 实测：TruePack **F 1→10**；tria mailer **F 1→14**；`npm test` 819 passed
## [2.71.3] - 2026-12-18

### fix(dieline): parse 的颜色分类加 hue-based 兜底（真实刀模颜色）

- 从行业免费模板站下载真实刀模（triapackaging mailer 6x4x2、TruePack folding carton 4x4x4，SVG+PDF）
  喂 `dieline parse` 时发现颜色不认（#0077cc / #1F6FEB 的蓝色折线全被当 B；#11A34A 的 safe-zone 也算边）
- 修：classify 增加「按 hex 的 RGB 关系」兜底：蓝(B>R)→V · 红→M · 绿(安全线)→SKIP（跳过）
- 复查：TruePack 4x4x4 → 67V/76E，M30/V13/B33（原全 B）；tria mailer → 34V/45E V2
- 全量测试仍 41 suites / 812 tests（待跑）

## [2.71.2] - 2026-12-18

### docs: `docs/VERIFICATION-BOUNDARIES.md` —— 写死验证边界（船长 / 梯度0 ④）

- 必要条件 ≠ 验收（判据全绿只说明不是废纸；反例：恐龙 v6 49/49 全过但 rubric 0/6）
- 「像不像」验收 = rubric + 官方 Origami Simulator 截图；`likeness` 仅前置筛查（已知误判）
- 本地 FoldSimulator ≠ 官方 simulator（120% 实锤：flat_crane 60% 官方鸟形 / 本地皱纸·瘪盒）
- faces ↔ edges 一致性（D2）现状数字：templates 20/20 bad（去重后 14/20）、builtin fish/tiger missing 2
- README 链接加入

## [2.71.1] - 2026-12-17

### fix(presets): `buildPresetUrl` 用 `?model=`（不是 `?demo=`）；`screenshot -p` 自动点 SVG 导入弹窗

- OrigamiSimulator 的 `main.js` 读的是 **`?model=<data-url>`**（`.demo[data-url='...']`），
  且**不做 URL-decode** → 值不能 encode（`%2F` 会匹配不上）
- 之前 `?demo=...` 一直被静默忽略 → 页面停在默认 `Tessellations/huffmanWaterbomb.svg`（洋红 tessellation）
- 修：`?model=${presetFile}`（不 encode）；`screenshot -p` 走本地缓存时遇到 `Import SVG` 按钮自动点默认值
- 验证：`?model=Bases/frogBase.svg` 加载出 frog-base；`screenshot -p frog-base` 正常
- 测试更新（presets/index 的 URL 断言）

## [2.71.0] - 2026-12-16

### feat(cli): `origami intent <text>` —— 意图识别（参考资料标题/描述 → family+motif → 模板）

- 新增 `src/utils/intent-recognize.js`：中英文词表（千纸鹤/crane→flat_crane、天鹅/swan→flappingBird、
  三浦/miura→miura-ori、水弹/waterbomb、鸟基、方形基、风车、恐龙、虎…）+ 官方 example 名兜底
- `recognizeIntent()`：未命中 → ok:false「no keyword matched」；命中但该族无此模板 → ok:false
  「motif 不在该族候选模板里 + 列出候选」
- `origami intent <text> [--json]`：命中打印 family/motif/template/candidates；未命中 exit 1
- 对 4 个参考实测：千纸鹤→flat_crane ✅ · 白天鹅→flappingBird ✅ · 恐龙❌(无模板) · 虎❌(无模板)
  （flappingBird 模板此前验过 Kawasaki 8/14 —— 意图命中≠模板可折）
- 测试 +5（intent-recognize）

## [2.70.0] - 2026-12-16

### improve(likeness): flood-fill 背景分割 + chamfer 距离（「像不像」v2）

- 新增 `floodBackground()` / `silhouetteMask()`（从边缘 flood-fill，本地容差 30）替代 border-mean 阈值
  → 照片灰底/白页不再被算进剪影（tiger 参考的剪影面积 1493→751）
- 新增 `boundaryOf()` / `chamferDistance()`，写入 `--json` 报告的 `chamferDistance` 字段
- 重跑 4 动物（percent 0.6）：
  - crane **0.3899 FAIL** · tiger **0.6051 PASS** · flat_crane **0.5425 FAIL** · dinosaur **0.5136 FAIL**
- 结论：分割改善，但**仍不能当最终验收**（tiger 仍误 PASS；flat_crane 0.542 与 0.55 只差一点）
- 测试 +2（flood / chamfer）

## [2.69.0] - 2026-12-16

### feat(cli): `origami likeness` —— 落地「像不像」验收

```bash
origami likeness path/to/model.fold -r reference.png --json
origami likeness rendered.png -r reference.png
```

流程：`.fold` 先用本地 FoldSimulator 折到 `--percent`（默认 1.0）→ CommercialRenderer 渲染 PNG；
两张图各自：边缘估背景 → 二值化 → 最大连通域 → 裁 bbox → 归一 48×48 →
在 8 种旋转/镜像里取最大 Dice → 乘 **长宽比惩罚** `sqrt(min(aspect)/max(aspect))` = similarity。
`similarity ≥ --min-score`（默认 0.55）→ PASS，否则 FAIL（exit 1）。

实测（恐龙）：
- `dinosaur.fold`（仅步骤 1–5 的 8 三角扇面） vs 参考图（步骤图右上角的成品恐龙，裁剪 `designed-for-refs/ref-dinosaur.png`）
- silhouetteDice 0.6663 × aspectPenalty 0.755 = **similarity 0.5031 → FAIL**（threshold 0.55）✅ 正确判「不像」
- 纯图-图自比：1.0

⚠️ 边界：这是**剪影相似**代理指标（Dice + 长宽比），只看轮廓不看内部细节/颜色；不是人眼审美；
默认阈值 0.55 需要校准（最初只用 Dice 0.666 会把 8 三角扇面判成 PASS → 加长宽比惩罚后才 FAIL）。

测试：新增 `tests/unit/likeness.test.js` 10 条（mask 化 / 连通域 / 归一化 / 变换 / dice / aspect）。

## [2.68.0] - 2026-12-16

### feat(cli): `origami remote-verify <file>` —— 把 origamisimulator.org 变成一条命令可验证的环节

```bash
origami remote-verify path/to/file.fold        # 或 .svg
origami remote-verify file.svg --screenshot shot.png --json
```

- 无头 Chromium 打开 https://origamisimulator.org/ → 上传文件 → 若出现
  「SVG IMPORT SETTINGS」弹窗自动点 Import SVG（默认 tolerance 3、curves 不勾）→
  读页面文本/弹窗判断是否被接受
- 能识别的拒绝文案：`Some objects found with the following stroke colors…`、
  `No valid geometry found in SVG`、`Invalid FOLD file`、`ungroup all and remove all clipping masks`、
  弹窗卡住 → exit 1；接受 → exit 0
- `--screenshot` 用 CDP `Page.captureScreenshot`（绕开 Playwright 的字体等待）
- 实测：`for-origamisim/crane.svg` → ok=true（importClicked=true，截图 174,448 B）；
  `crane.animation.svg` → 正确拒绝，reason = "Some objects found with the following stroke colors"

### fix(load): `origami load --file x.svg` 会自动点 SVG 导入弹窗

之前 setInputFiles 后停在「SVG IMPORT SETTINGS」弹窗；现在检测到 `Import SVG` 按钮就点默认值。

## [2.67.2] - 2026-12-15

### fix(dieline): `--scale` 默认改回 1（保留输入单位）

`dieline parse` / `dieline export` 的 `--scale` 默认值此前是 `100`（所有坐标被除 100），
与文档「Scale factor」语义模糊且让 `dieline parse sample-dieline.svg` 的坐标变成 0.7 而不是 70。
现在默认 **1**（不缩放），帮助文本写明「Coordinate divisor (default 1 = keep input units; 100 divides coords by 100)」。
新增 1 条 CLI 断言（默认 parse sample-dieline.svg 第一点 x≈70）。

## [2.67.1] - 2026-12-15

### fix(dieline): SVG 导出图例加 `id="legend"`，`dieline parse` 跳过它 → 往返一致

- `DielineSVGExporter.renderLegend()` 的 `<g>` 加 `id="legend"`；
  `DielineParser.extractSvgSegments()` 扫描前先剥掉该块（图例是注释，不是刀模几何）。
- 实测往返：mailer 120×80×40 → 导出 SVG → parse 回来 **20 顶点 / 28 边 /
  assignment M6 B20 V2**，与原始 `.fold` 完全一致（修复前多出 7 边、10 顶点，全来自图例）。
- 仍不能还原 faces_vertices（parse 只重建 1 个大面）——限制已写进 docs/PACKAGING.md。
- 测试 +1（往返断言）。

## [2.67.0] - 2026-12-15

### feat(template): 3D 折起盒型 mockup（`<name>.folded.fold` + `<name>.folded.render.png`）

`template deliver` 现在不仅渲染**平铺刀模**，还给出**折起 3D 盒型**：

- 新增 `src/utils/box-fold.js`：`foldBoxTo3D(dieline)` — 先把所有面多边形统一成同一
  绕向（正面积），把折线（M/V）统一当作同向折，再用 `FoldSimulator` 折 90°；
  对凸盒展开图得到闭合盒子：
  - folding-carton 100×60×30 → 100×60×30
  - mailer 120×80×40 → 120×40×80
  - pizza 300×300×40 → 300×40×300
  - aircraft 200×100×60 → 200×100×60
  - `tube` 不支持（曲面体）→ 跳过
- `template deliver` 渲染开时额外写 `<name>.folded.fold` + `<name>.folded.render.png`；
  preview.html 新增「3D 折起 mockup」区块，平铺渲染改名「平铺刀模渲染」。
- `--json` / artifacts 新增 `folded` · `foldedRender`；`--no-render` 两者都跳过。

### fix(fold-simulator): 旋转绕点错误（绕原点而非共享边中点）

`FoldSimulator` 的 `rotationAroundEdge4x4` 写了 `R * T(-mid) * T(mid)`（= `R`，绕原点），
应为 `T(mid) * R * T(-mid)`。修后折线不在原点附近的折线图才能正确折叠（原来的 LFOLD
夹具边恰好过原点，所以测试没抓到）。新增 1 条回归测试（共享边 x=10，外顶点折到 x=10,z=10）。

测试：新增 `tests/unit/box-fold.test.js`（6 个：绕向归一 + 4 盒型 bbox + tube 拒绝）；
`template-deliver` 增加 folded 与 tube-skip 断言；全量 **38 suites / 797 tests**。

## [2.66.0] - 2026-12-15

### feat(template): `tube` 重建为**真实圆柱管盒**刀模（5/5 盒型全部真实）

旧版占位：12 边形圆环（12 顶点 / 12 边）——折不成管。新版是展开的圆柱管身
+ 糊口 + 上下各 12 片折入翼（**26 面 / 76 顶点 / 101 边**）：

- `diameter`=D、`height`=H；`width` 仍保留（兼容）
- 管身 `body`：周长 `C = π·D`（多边形近似）× H；body 多边形带共线顶点，
  与每片 flap 的折边精确共享
- 糊口 `glue`：`G = clamp(D*0.5, 8, 20)`（折线 V）
- 上/下 12 片梯形翼：高 `FH = D/2`，底边收 `taper = segW*0.18`（折线 M），折入封口
- 分配：M 24 · V 1 · B 76；包围盒 `(πD+G) × (H + D)`；默认 D=30/H=120 → **109.25×150 mm**
- 新增 `dieline_parts`（26 个部件）

**验证**：`template generate tube --validate` 通过；SVG 截图确认。测试更新+新增 →
76 顶点 / 101 边 / 26 面 / bbox πD+G × 150。

### fix(dieline): `DielineSVGExporter` 垂直适配（高图形被裁底）

`calculateScale()` 的 `availableHeight` 只减了 `2*padding`，但绘图分组被
`translate(padding+50, padding+50)` 平移了 → 高的刀模（如 tube、mailer）底部被
viewBox 裁掉。改为 `height - 2*padding - 50 - 20`（20 留给底部 dimension 文字行）。
新增 1 条回归断言（`70 + 500*scale <= 600`）。

## [2.65.0] - 2026-12-15

### feat(template): `aircraft` 重建为**真实飞机盒**刀模（占位盒型剩 `tube`）

旧版占位（12 顶点 / 20 边 / 1 面）。新版是「四壁管式 + 上下 tuck 盖 + 机翼」飞机盒
展开图（**13 面 / 28 顶点 / 40 边**）：

- 参数：`width`=W、`height`=H、`depth`=D
- 4 壁 strip：back(W) · left(D) · front(W) · right(D)，高 H；糊口 `G = clamp(D*0.5, 8, 20)`（V）
- 上盖（在 front 上）：lid D + tuck 舌 `TL = max(10, D*0.5)`（带斜角 `TC`）+ 左右 **机翼** `WW = max(8, H*0.45)`（V）
- 下盖（在 back 上）：lid D + 舌 + 左右机翼（V）
- 边分配：共享边 → M（glue 与 4 个 wing 折线 = V），外轮廓 → B
- 包围盒：`(WW + 2W + 2D + G) × (H + 2D + 2TL)`；200×100×60 输入 → **585×280 mm**；坐标 ≥ 0
- 新增 `dieline_parts` 字段（13 个部件）

**验证**：`template generate aircraft --validate` 通过；SVG 截图确认展开图。
测试更新+新增：13 面 / 28 顶点 / 40 边 / bbox 585×280 / M·V·B / 坐标非负。

## [2.64.0] - 2026-12-15

### feat(template): `pizza` 重建为**真实 one-piece 披萨盒**刀模

旧版占位（8 顶点 / 12 边 / 2 面：两个嵌套正方形）。新版是铰链在后壁的一体式
clamshell 披萨盒展开图（**9 面 / 20 顶点 / 28 边**）：

- 参数沿用旧语义：`width`=W（底宽）、`height`=D（底深）、`depth`=H（墙高）
- 部件：`base` W×D · `left/right` 侧壁 H · `front/back` 前后壁 H · `lid` W×D（接 back 壁）·
  `lid-tuck`（前缘舌，`TL = max(10, H)`）· `lid-dust-left/right`（盖两侧防尘翼，
  `ST = max(8, min(D, H*0.6))`，折线 V）
- 边分配：共享边→M（两条 dust 折线 V），外轮廓→B；`edges_foldAngle` 由 `calculateFoldAngle` 给出
- 包围盒：`(W+2H) × (2D+2H+TL)`；输入 300×300×40 → **380×720 mm**；坐标全部 ≥ 0
- 新增 `dieline_parts` 字段

**验证**：`template generate pizza --validate` 通过；SVG 截图确认完整展开图。
测试更新+新增：9 面 / 20 顶点 / 28 边 / bbox 380×720 / M·V·B / 坐标非负。

### fix(template): `tube` 的 `box_dimensions.depth` 用 diameter 填充（显示修复）

之前 `template generate tube` 打印 `Dimensions: 100×60×undefinedmm`。现在
`box_dimensions = { width, height, depth: diameter, diameter }`，并加 1 条断言。

## [2.63.0] - 2026-12-15

### feat(template): `origami template deliver <name>` —— 一条命令出全套包装交付物

```bash
origami template deliver mailer --output-dir ./out
origami template deliver folding-carton --material cardboard-2mm --output-dir ./out
```

产出（同一输出目录）：

| 文件 | 说明 |
|---|---|
| `<name>.fold` | 刀模 FOLD |
| `<name>.dieline.svg` | 可打印刀模图（实线切/红 M/蓝 V） |
| `<name>.dieline.dxf` | AutoCAD R12 DXF（激光/CNC） |
| `<name>.dieline.pdf` | PDF 切割图 |
| `<name>.render.png` | Three.js PBR 渲染（`--no-render` 可关） |
| `<name>.preview.html` | 本地预览页（刀模图 + 渲染 + 文件清单） |

选项：`-w/-h/-d` 尺寸、`-m/--material` 材料预设（覆盖 thickness）、`-t/--thickness`、
`--title`、`--render-width/--render-height`、`--no-render`、`--json`、`-q`。

新增 `tests/unit/template-deliver.test.js`（4 个：--no-render 四类产物/预览引用、
--material 厚度、渲染 PNG、未知盒型报错）。`npm test` 37 suites / 783 tests 全过。

## [2.62.0] - 2026-12-15

### feat(template): `mailer` 重建为**真实 tuck-top 邮寄盒**刀模

旧版占位（12 顶点 / 14 边 / 1 面：一矩形 + 两片歪 flap）。新版是标准 tuck-top
mailer box 展开图（**9 面 / 20 顶点 / 28 边**）：

- 底板 `base`：W×D，四周接 4 面壁（left/right 接在底板左右侧，`back`/`front` 接上下）
- `back` 壁上行连着盒盖 `lid`（W×D），盖前缘接 tuck 舌（`TL = max(10, H*0.65)`，斜角 TC）
- 盖子左右各一片防尘翼 `lid-dust-left/right`（`FD = max(8, min(D, H*0.6))`），折线 = V
- 边分配：共享边→折线（M；两个 dust 折线为 V），外轮廓→B；`edges_foldAngle` 仍由 `calculateFoldAngle` 给出
- 包围盒：`(W + 2H) × (2H + 2D + TL)`（默认输入 120×80×40 → 280 × 292 mm），坐标全部 ≥ 0
- 新增 `dieline_parts` 字段（9 个部件名）

**验证**：`template generate mailer --validate` 通过；SVG 截图确认展开图结构
（底/四壁/盖/舌/两防尘翼）。新增 1 条测试（9 面 / 20 顶点 / 28 边 / bbox 280×292 / M·V·B / 坐标非负）；box-templates 34 tests 全过。

## [2.61.0] - 2026-12-15

### feat(template): `folding-carton` 重建为**真实 tuck-end 折叠纸盒**刀模

旧版是占位（8 顶点 / 10 边 / 1 面：一矩形 + 两片 flap）。新版是标准牙膏盒式
straight tuck-end 展开图（**13 面 / 28 顶点 / 40 边**）：

- 4 壁：back(W) · left(D) · front(W) · right(D)，高 H
- 糊口 glue：`G = clamp(D*0.5, 8, 20)`（右缘折线为唯一的 V）
- 上盖：front 上的 tuck 板（长 D）+ 带斜角舌（`TL = max(6, D*0.5)`，`TC = min(W*0.08, D*0.3)`）
- 下盖：back 上的 tuck 板 + 舌
- 4 片防尘翼 dust：两侧面板上下各一（`F = max(8, D*0.55)`）
- 边分配：多边形共享边 → 折线（M；glue 边 V），外轮廓 → 切割 B；
  `edges_foldAngle` 仍由 `calculateFoldAngle(thickness, …)` 得出
- 包围盒（默认 100×60×30）：**275 × 150 mm**（2W+2D+G × H+2D+2TL），所有坐标 ≥ 0
- 新增 `dieline_parts` 字段（13 个部件名，便于检查）

**验证**：`template generate folding-carton --validate` 通过；SVG 截图显示完整展开图
（4 壁 + 糊口 + 上下盖 + 舌 + 4 防尘翼）。新增 1 条测试
（13 面 / 275×150 bbox / M·V·B 均有 / 坐标非负）；box-templates 33 tests 全过。

## [2.60.1] - 2026-12-15

### fix(render): `render single` / `render batch` 之前输出**全白空图**（包装线审计发现）

**症状**：`origami render single <any.fold>` 打印「✅ Render complete!」，但 PNG 43KB、
整张图**只有一个背景色**（1920×1080 全 (245,245,245)）。

**根因**（在 `src/utils/commercial-renderer.js` 的 buildHtml 里）：

```js
const box = new THREE.Box3().setFromObject(mesh);
const center = box.getCenter(...);
mesh.position.sub(center);            // ← 用「未缩放」的 center 平移
...
mesh.scale.setScalar(scale);          // ← 但 scale 是按 mesh 原点缩放几何
```

`mesh.scale` 是绕 mesh 原点缩放顶点，所以 `position = -center`（未缩放）与
`scale*v` 不匹配：birdBase 的 center=(1440,1296) × scale=0.000744 → 网格实际落在
x≈-1440（远在相机视锥外）→ 空白。

**修复**：
```js
mesh.scale.setScalar(scale);
mesh.position.set(-center.x * scale, -center.y * scale - 0.3, -center.z * scale);
```
并把材质改成 `side: THREE.DoubleSide`（纸是薄片，平 FOLD 三角绕序可能背向相机）。

**验证**：`render single templates/birdBase.fold` 43.1 KB 白图 → **406.1 KB 有内容**
（2213 种颜色）；`mailer.fold` → 285.2 KB。新增 3 个回归断言
（buildHtml 含 scaled 平移公式、DoubleSide、fit 数学中心）。

### fix(dieline): `dieline parse` 之前读不了 SVG 刀模里的 `<line>` / `<polygon>` / `<g transform>`

**症状**：`origami dieline parse sample-dieline.svg`（本仓库自带的示例）返回
**0 顶点 / 0 边**（空 FOLD）——因为它只认 `<path d="…">`，而我们自己的
`DielineSVGExporter` 输出的是 `<line class="...">` + `<g transform>`。

**修复**（`src/utils/dieline-parser.js`）：
- 新的 `extractSvgSegments()`：解析 `<line>` / `<polyline>` / `<polygon>` / `<rect>` / `<path>`，
  维护 `<g transform>`（translate/scale/matrix）栈，CSS class stroke 颜色映射
  （mountain/red→M、valley/blue→V、其余→B）。
- 新增 `segmentsToFold()`：顶点去重 + 边 + `edges_assignment`（按颜色）。
- 旧 `extractSVGPaths()` 保留为无 segments 时的 fallback。

**验证**：`sample-dieline.svg` 解析 → 22 顶点 / 21 边，赋值 B 9 · M 4 · V 8（原 0/0/0）。
新增测试 1 条（parseSVG 断言 M/V/B 均 >0、顶点边数 >10）。

## [2.60.0] - 2026-12-15

### `deliver` 新增本地预览页 `<base>.preview.html`

每次 `origami deliver` 都会多写一个**纯本地预览页**（`<base>.preview.html`），
把同目录的产物串成一页交付：

- 折叠动画（`<object>` 嵌入 `.animation.svg`）
- 步骤教学图（`<img>` 嵌入 `.steps.svg`）
- 折叠视频（`--video` 时 `<video>` 嵌入 `.mp4`）
- 折痕图（当同目录有 `<base>.svg`，例如一次性 `--pattern/--intent/--template` 模式）
- 文件清单 + 大小 + 顶部元信息（可平折必要条件通过数 / 帧数 / 步数 / 时长 / solver）

零外部资源、相对路径引用，`file://` 直接打开即可。`--quiet` 与 `--json` 报告新增
`artifacts.preview` / `bytes.preview`。

测试：新增预览页断言（存在、字节数一致、引用 animation/steps、无水印 video 时不出现 `<video>`、
一次性模式预览含 `crane.svg`）。

## [2.59.0] - 2026-12-15

### 新命令：`origami deliver <file.fold>`

把可折叠的 `.fold` 变成**交付物**（本地、无网络）：

```bash
origami deliver out/crane.fold --output-dir ./delivered
```

**一次性（意图 → 标准文件 + 交付）**（输入三选一，与 `<file>` 互斥）：

```bash
origami deliver --pattern crane --video --output-dir ./delivered
origami deliver --intent tessellation --symmetry 6 --output-dir ./delivered
origami deliver --template birdBase --copies 3 --rotate 120 --output-dir ./delivered
```

- 走与 `origami generate` 同一套生成器与 A–F 验证；标准文件
  `<name>.fold` + `<name>.svg` 与动画/步骤图写进同一个输出目录。
- 支持 `--seed` / `--thickness` / `--copies` / `--rotate` / `--scale` /
  `--motif` / `--symmetry`；内置 pattern 的细粒度参数也透传：
  `--arms/--rings/--radius/--grid/--rows/--cols/--layers/--spike-height/
  --spike-count/--unit-length/--paper-size`，尺寸用 `--pattern-width/--pattern-height`
  （`--width/--height` 仍是画布尺寸）。

- `<base>.animation.svg` — **单文件 SVG 动画**：每帧一个 `<g class="frame">`，
  共享全局包围盒做投影（帧间不抖动），CSS `@keyframes` 轮播（`steps(1,end)`），
  含标题、进度百分比、M/V/B 图例、`prefers-reduced-motion` 回退（显示最后帧）。
- `<base>.steps.svg` — **教学图**：等距取 `--steps` 帧（默认 5）网格排列，
  每格「步骤 N · X%」。
- `--video` 可选：Playwright 逐帧截图 + FFmpeg → `<base>.mp4`；
  失败时保留上面两个 SVG 并 exit code=1（不静默吞掉）。

选项：`--frames`(48) · `--steps`(5) · `--duration`(4s) · `--solver`
(kinematic | spring-mass | spring-mass-cyclic) · `--width/--height`(640) ·
`--angle`(90) · `--title` · `--json` · `-q/--quiet`。

**边界（明确不说无的话）**：

- 不做「视频/步骤图 → 折痕图」的自动解析（无 CV/图像解析）。
- 几何正确性仍只认 `analyze` / `kawasaki` / `maekawa`；
  `deliver` 只把 `FoldAnalyzer.validateFlatFoldability()` 的数字放进报告，不做门禁。
- 单文件 SVG 动画的形态参考 Qwen-SVG（arXiv:2612.15631，CodeVideo: CSS keyframes /
  CodeLanguage: `<text>`），但**不依赖该模型**（2026-12-15 时无权重无代码）。

新增测试 `tests/unit/deliver.test.js`（6 个）：CLI help 列出、结构断言、良构 XML、
确定性（重复运行逐字节一致）、单帧边界、非 `.fold` 拒绝、`pickStepIndices`。

## [2.58.1] - 2026-11-28

### D5 ground truth：**「内部 B 边 = 裁剪人造边」这个假设被证伪** → 语料侧也撤

大副判定（v2.56.0 第三轮）：这个功能保留的**唯一正当性来源**是 D5 ——
「必须在 D5 上给出 ground truth，否则语料侧也撤」。**D5 做了，结论是撤。**

#### ground truth 怎么来的

官方语料**没有未裁剪的对照版本** → 假设无法用它验证。
但**我们的生成器能提供**：它们的 `'B'` 边由**构造**给出（外轮廓 / 组装示意线 / 预折痕）
→ 哪些是真纸边、哪些是人造边，**我们知道**。

两组样本（`scripts/d5-ground-truth.js`）：

| | 结果 |
|---|---|
| **正样本**（把内部折痕改成 `'B'`，模拟官方裁剪） | **抓到 8/8，漏 0** —— 检出能力好 |
| **正样本的误伤** | miura **26** / tiger 8 / fish 4 / unit 5 / crane 4 / star 1 |
| **负样本**（未裁剪的我们的图，期望 0 改写） | **tiger 8 / unit 5 / modular 30 被改写** ❌ |
| 几何是否逐位未改 | ✅ 是（fix 只改标签 B→M） |

→ **它把 unit 的外轮廓、modular 的示意线都当成「裁剪人造边」改成了折痕**
→ 假设在我们的数据上**就不成立** → 语料侧那两个 `fixArtificialBoundary: true` **已撤**
（改为显式 `false`）。

#### 处置

- `scripts/normalize-corpus.js` / `scripts/rebuild-corpus-from-svg.js`
  → **显式 `fixArtificialBoundary: false`**
- `fixArtificialBoundaryEdges` 函数保留但**不再被任何调用点启用**（默认关 + 无 opt-in）
- 新增 `scripts/d5-ground-truth.js` + `tests/unit/d5-ground-truth.test.js`
  → **锁住这些误伤数字**：若有人再打开它，误伤会立刻被测试看到
  （测试**不要求**它变准 —— 要求的是「别在不知情的情况下打开它」）
- 官方语料那一侧仍**只报应用后结果，不报误伤率**（无 ground truth）

## [2.58.0] - 2026-11-28

大副第三次复核 v2.57.0：判定仍「不成立」，但大部分项已成立，剩三样收口 + 五条新问题。

### ⚠️ BREAKING：库默认从「开」变「关」

`fixArtificialBoundaryEdges` 的开关语义**对外破坏性变更**：
`options.fixArtificialBoundary !== false`（**默认开**）→ `=== true`（**默认关**）。
→ **外部调用方若依赖「默认会改写 B 边」，需显式传 `true`。**

### D7 落地：analyze() 的内联判据与独立命令此前**口径不一致**

`analyze()` 里自己内联了一份判据，与 `analyzeMaekawa()` / `origami kawasaki` 命令不同源：

```diff
- const maekawaValid = Math.abs(mvDiff) === 2;          // 没有奇数价期望 1
- const kawasakiValid = incidentEdges.length % 2 === 0
-   && altSum < KAWASAKI_TOLERANCE_DEG;                   // 奇数价一律判失败
+ const oddValence = incidentEdges.length % 2 === 1;
+ const maekawaValid = Math.abs(mvDiff) === (oddValence ? 1 : 2);
+ const kawasakiValid = oddValence
+   ? true                    // Kawasaki 不适用 → 不参与否决（另记 applicable=false）
+   : altSum < KAWASAKI_TOLERANCE_DEG;
```

→ 现在同一个图在 `analyze()` 与独立命令下**口径一致**。

### D1 残留三条

1. **grep 扩到全仓**（含 `.mjs/.ts/.json/.md`，排除 node_modules/.git）
2. **`:710` 导出的 `fixArtificialBoundaryEdges` 已撤掉直导出** → 只经
   `normalizeCreasePattern({fixArtificialBoundary: true})` 这条**唯一受控入口**（否则外部可绕过开关）
3. **`=== true` 让 `1`/`"true"` 静默失效** → 已加 **warn**（fail-closed 方向对，但要出声）

### D9：冻结基准的**真锚**（不是"搬位置"）

上一版只是搬位置 → **位置不产生独立性**。现在含：
- 每个被测文件的 **sha256**
- **fix 开关状态**（库默认 / 生成路径 / 两个语料脚本）
- **覆盖范围**（8 生成器 + 12 模板 + 语料说明）
- **模板侧 geometry**（此前 12 条**全缺** → 已补测：10 verified / 2 partial）

### 78 vs 77 的说明（两处口径不同，不是数据漂移）

- **78** = 官方语料 `FOLD/` 目录的 **.fold 文件总数**
- **77** = **同名 SVG+FOLD 配对数**（`rebuild-corpus-from-svg.js` 的处理对象）
- 差的 **1 件**：有 FOLD 但**没有同名 SVG**（无法重建）→ 不进入配对集

### 我把 D10 / D11 / D12 从「已解决」里**撤回**（大副 Q5 第 6 条）

它们全是**标注层处置**（加原因码 / 加适用范围 / 分次标注），**一条都没有重新测量**
→ 「可追溯性改进」≠「结论改进」→ **不计入「问题已解决」的账**，改为「已标注，未重测」。

### D10 / D11 / D12 的状态更正

| 项 | 真实状态 |
|---|---|
| D10（数字表分次） | **已标注**（717/715/605/694 分离 + 「2 行未归类」）；**未重测** |
| D11（na 三义原因码） | **已标注**（`na`/`unevaluated`/`failed` + `na_reason`）；**未重测** |
| D12（适用范围） | generator 侧**已标注**；**模板侧本轮才补上**（`measurement_scope` + 12 条 geometry） |

### 关于「同图通过率对照」的正确读法（大副指出的我自己的矛盾）

四个数自洽，但**「同图」只固定了图集合，没固定被测顶点集合**（改写把 B→M → 检查顶点 15430→17195，+1765）
→ 两个率的分母不同 → **仍不可比**。
且真实机制是**分母稀释**（灌进 1765 条更容易通过的顶点，把率从 98.24% 摊薄到 97.91%），
**不是新增顶点普遍失败**。
→ **「通过率略降 = 有净损害」这个推论不成立**；「无 ground truth」证明的是「**无法证明有效**」，
不等于「有害」。

### D5（未做）：这个功能保留的**唯一正当性来源**

大副判定：**默认关 + 语料侧显式开 + 必须在 D5 上给出 ground truth，否则语料侧也撤。**
→ 记为待办，**未假装完成**。最小可执行（它给的）：
① 先分类后规范化的结构改造 → ② 8 个生成器产物做**负样本**（期望 0 改写）
③ 复制 + 裁剪做**正样本** → ④ 官方语料只报应用后结果。

### 我系统性在犯的四类错（它补的，我已写进 MEMORY.md）

1. **「修口径」当「修可比性」** —— 改的是指标的标签，要改的是被测集合的定义
2. **「修正数字」没同步修正「方向」** —— 作废一个数不等于作废依赖它的推论
3. **「数字不稳」当「指标不可靠」** —— 更可能是多个合理口径没声明用哪个；「不可靠」是懒的出口
4. **「位置搬走」当「独立性建立」** —— 承诺 ≠ 机制
5. **「同图」当「同总体」**（我本轮新引入的那处）
6. **「已标注」当「已解决」**（本轮已撤回 D10/D11/D12 的「已解决」记账）

以及它提前提醒的一条（我记进 MEMORY.md 了）：

> 连续三次推翻自己的数字后，第四次你会倾向「不再报数、只报方向」—— 那等于把可核查性换成权威感。
> **数字错了就修数字，别修报告方式。**

## [2.57.0] - 2026-11-28

大副第二次复核 v2.56.0：判定仍是「**不成立**」，并指出我上一轮的修法**只是把默认变成显式**
（`!== false` 默认开 → 行为零变化）。本版真修，并**推翻我自己两个数字**。

## D1 真修：库默认反过来（默认关 + 显式 opt-in）

| | 之前 | 现在 |
|---|---|---|
| 库默认 | `options.fixArtificialBoundary !== false` → **默认开** | `options.fixArtificialBoundary === true` → **默认关** |
| 生成路径 | 显式 `false` | 显式 `false`（默认已是关，写出来只为**语义显式**） |
| 两个语料脚本 | 显式 `true` | 显式 `true` |

→ 之前「把默认变成显式」是**零变化** → 任何新调用点都会静默吃到改写 → 语义没分开、风险没降。
→ 现在**默认关**，新调用点默认**不会**被改写，只有明确声明「这是外部语料」才 opt-in。

## ⚠️ 推翻我自己两个数字（跨图比较 —— 我最常犯的统计错误）

### 「Maekawa 92.9% → 97.9% 提升」——**这个提升不存在**

同一条图（78 件）上，fix 关 vs fix 开：

| 量 | 改写前 | 改写后 |
|---|---|---|
| B 边数 | 32511 | 30260 |
| Maekawa 检查顶点 | 15430 | 17195 |
| Maekawa 通过顶点 | 15159 | 16835 |
| **通过率** | **98.2%** | **97.9%** |

→ 改写 2251 条 B→M（6.9%）→ **通过率不升反微降**。
→ 我 v2.54.1 / v2.55.0 里「人造边界修复让 Maekawa 通过率 92.9%→97.9%」的叙述**全部作废**。

### 「几何干净 19 件」——**件数随口径变**

同批图上「无 >180° 退化扇区」的件数在**不同口径下是 2 / 19 / 23** → **该指标本身不可靠**
→ 凡引用它的结论（含 v2.55.0 的「② 改选基准」）都要降级；
「② 不修别人的数据」这个**方向**仍成立，但当时给的**数字依据作废**。

### 我的统计纪律（写进本仓库的教训）

> 凡涉及「改了 X 之后 Y 变成 Z」，**必须在同一批输入上取改前/改后两个数**。
> 凡分母或分母集合变了 → **不是同一张表，不能比**。
> 这是本会话**第三次**犯这个错（44%→87.33% / 94.3%→63.9% / 92.9%→97.9%）。

## D3/D4：同图对照已补齐

见上表。另确认：**改写只改标签（B→M），几何逐位未改**（vertices/edges 哈希完全相同）
→ Euler、面重叠、扇区角这些**几何判据仍独立**；只有 Maekawa 是标签依赖的。

## D9：冻结基准移出 repo

「冻结基准与声明同 repo → 可同改 → 仍是自证」→ 基准移到**仓库外**（大副 inbox），
repo 内改成指针（`repo_copy_is_not_authoritative: true`）→ **覆盖 8 生成器 + 12 模板**。

## Q3：① 与第 3 条改成「暂缓 + 明确重开条件」三行

不再二选一（已撤销 / 待办），而是拆成：
**① 触发条件**（已满足，不可撤销）/ **② 价值条件**（可降优先级，但那是优先级判断不是「已解决」，
且降级必须写明目标）/ **③ 暂缓与重开条件**（含「不得标记为已完成」）。

## D5：我自己没修，已标注

① 仍需**真实 outline**；大副指出正确目标不是 outline 而是「真纸边来源的可判定性」，
给了三条路径（先分类后规范化 / 规范化输出 provenance / 自造语料做 ground truth）。
→ 记为待办（其中「自造语料做 ground truth」是下一步）。

## D11/D12/D10：已按要求处置（na 三义原因码 / 适用范围 / 分次表）

## [2.56.0] - 2026-11-28

### 大副复核 v2.53.0 → v2.55.1：判定「**不成立**」，12 条具体问题已逐条处置

复核空白（按大副自己的账）：**v2.54.2 → v2.55.1**，以及 **v2.53.0 的 ①–⑤ 五条处置从未逐条独立验证过**。

### 我自己写错的数字与推理（已更正）

| # | 我写的 | 问题 | 更正 |
|---|---|---|---|
| **D10** | 「605 个失败顶点」 | 表头取自一次实测，分类数据（21/694）出自**另一次**（717）→ 21+694=715 ≠717 ≠605 | 数字表改为分次标注，不再混用两个总数 |
| **D10** | 「74 行里 72 行 agent 调用、用户 0 行」 | **2 行未归类** | 改为「72/74 是 agent 调用，**其余 2 行未归类**，用户真实使用 0 行」 |
| **D2** | 「改选基准：42.1% vs 19.0%」暗示多救回 | **42.1%×19 = 8.0、19.0%×42 = 8.0** → 分子都是 8，**只是缩小分母** | 明写「**没有多救回任何一件**」 |
| **D3** | 「误伤率 94.3% → 63.9%」 | **两个分母不可比**（32511 规范化后 vs 1304 规范化前） | 改叫「**判成人造的比例**」；可比的是绝对量 **~30658 → 833（降 30 倍）**；且无 ground truth |
| **D4** | 「Maekawa 92.9%→97.9%」暗示几何变干净 | 17195 分母下约 **861 个顶点改判**，833 条 B→M 每条触 2 端点（上限 1666）→ **提升量级可由改标签解释** | 加同分母对照说明：一致 ≠ 证明 |
| **D6** | 「Euler 要求每顶点度 ≥ 2」 | **数学上错**：树也满足 V−E+F=2 | 改为真障碍：① 含未打断的 X 交叉 → 非平面图 ② 半边提取的 F 本身可能算错 |
| **D7** | 同一判据既判「不适用」又用来「证明」 | 判据有效性不能随用途切换 | Euler 只在**已确认适用**时参与通过判定，其余仅诊断输出 |
| **D8** | 「撤销撤回条件第 3 条」 | 该条原文是「**若仅修方向仍失败**，再单变量测打断 X 交叉的独立贡献」→ v2.54.2 的结果正是「仍失败」→ **条件被触发**；撤销 = 删掉证据刚要求的实验。且 v2.54.2「修好一个失效后另一个仍在」指向**还没定位完**，不是「该关闭」→ v2.54.2 与 v2.55.0 **直接互斥** | **恢复第 3 条为待办**；① 的状态改为「**未完成、待定位**」而非「关闭」 |
| **D5** | 「① 已修好（改用包围盒严格内部）」 | 大副原始要求是「用**实际 outline** 而非凸包」→ 我改成 bbox → 判人造**更激进**（32511 条判 94.3%）→ **bbox 仍是代理，不是 outline** | ① **从未真正修上**，只是问题被挪了位置；真正的修法需要真实 outline |

### D1：modular 的教训只推广了一半（最重的一条）

v2.55.1 只在 `generatePattern` 关掉 `fixArtificialBoundary`，
但 `scripts/normalize-corpus.js` / `scripts/rebuild-corpus-from-svg.js` **仍走
`normalizeCreasePattern` → 仍开着** → **同一个判据在语料侧原样在犯**。

→ 处置：两个语料脚本**显式**传 `fixArtificialBoundary: true`（明确声明「这是外部语料，
其 'B' 可能来自裁剪」），把「外部语料」与「我们自己的图」两种语义**写进代码而不是靠默认**。

### D9：「声明 vs 实测全部一致」是自证

声明在 `templates/generator-status.json`（**手工写**），测量由同一个 agent 跑 →
**改声明即可让审计恒过**。modular 正是这么暴露的。

→ 处置：新增**冻结基准快照** `benchmarks/generator-baseline-frozen.json`
（在声明写完后冻结，内容哈希与当时产物绑定）→ 后续改动与**快照**对照，而非与声明对照。
另在 status 里加**适用范围**：「这些数字只在默认参数的单个实例上测过一次」——
模板模式另有「对称变换保持折平性」的实测支撑，**8 个内置生成器没有等价证据**。

### D11：na 缺原因码

`未评估 / 不适用 / 评估失败` 三义必须分开（modular 的根因正是「评估失败被写成 na」）。
→ 处置：`generator-status.json` 加 `na_reason_codes` 三义，每个 na 项带 `na_reason`。

### D12：标签适用范围未标

→ 已加（见上「适用范围」）。

### 重建版数字修正（D4 的连带）

v2.54.1 把 `fixArtificialBoundary` 挪到规范化最前 → **选择器的判定变了**，
v2.54.0 报的「重建版 37 / 规范化版 40」是**旧数**。
重跑（v2.56.0）→ **采用重建版 32 份 / 采用规范化版 45 份 / 未产出 0**。

### 大副承认我对的

- **X 交叉 3% → 撤回它自己的 R1 猜测**（「很可能相当一部分是 X 交叉点」被分类结果否掉）
- 算术自洽项复核通过：833/1304=63.9%、16835/17195=97.9%、37+40+0=77、138/144=95.8%、
  799/800、4851/4964、5005/5047
- v2.55.0 的措辞收紧、污染日志归档不删除、只读数不决定删除 —— **方向都对**

## [2.55.1] - 2026-11-28

### 自查（不是新功能）：声称的状态 ≠ 真实状态

用户说「继续」时，按 Kun 的做法做的不是找活干，而是**验证已声称完成的东西真的完成**。
抓到两处真欠账，都是「声称的状态与真实状态不一致」。

#### ① `modular` 的 `na` 是假的（实测 Kaw 1/11 · Mae 5/11）

根因是**语义冲突**：
- `fixArtificialBoundaryEdges` 的假设「内部 B 边 = 人造」对**官方语料**成立
  （语料裁剪时把内部折痕换成 `'B'`）
- 但我们**自己的生成器**用 `'B'` 表示明确语义（`modular` 的组装示意线、`unit` 的外轮廓）
  → 把它改成 M/V 是**语义错误**
- 实测：`modular` 的 30 条 B 全被改成 M/V → 凭空多出 **11 个内部顶点**
  → 从「na」变成「partial（1/11 · 5/11）」—— **标签与实测错位**

**修法**：`generatePattern` 调 `normalizeCreasePattern` 时传
`fixArtificialBoundary: false`（生成自己的图时不启用该步骤）

**效果**：8 个生成器**声明与实测全部一致**

| pattern | 声明 | 实测 |
|---|---|---|
| star | 31/31 · 31/31 | 31/31 · 31/31 ✅ |
| radial | 21/21 · 21/21 | 21/21 · 21/21 ✅ |
| miura | 28/28 · 28/28 | 28/28 · 28/28 ✅ |
| crane | 5/5 · 5/5 | 5/5 · 5/5 ✅ |
| tiger | 1/1 · 1/1 | 1/1 · 1/1 ✅ |
| fish | 1/1 · 1/1 | 1/1 · 1/1 ✅ |
| unit | 0/0 · 0/0 | 0/0 · 0/0 ✅ |
| modular | 0/0 · 0/0 | 0/0 · 0/0 ✅ |

#### ② benchmarks 22M 生成物仍在版本库

`.gitignore` 加了两行，但 `.gitignore` 只影响**未跟踪**文件 ——
已 commit 的 **155 个文件**仍在索引里，22M 生成物一直跟着仓库走。

**修法**：`git update-index --force-remove` 逐个移出索引（**只动索引，磁盘不动**）
→ 跟踪文件 **155 → 0**，磁盘 78 个文件仍在，`git check-ignore` 确认生效。

## [2.55.0] - 2026-11-28

按 **Kun 视角的判断**（2026-11-28）处置四条未决项。四条里**只有两条要改代码**，
另两条是**决策记录**（判定为不值得做 / 不该由我们做）。

### ③ 措辞诚实性（唯一当场改的用户可见问题）

**问题**：CLI 只打印 `[几何 ✅ verified]`，而：
- `verified` 字面读起来像「验证过了」—— 我们只验证了**折平必要条件**（Kawasaki + Maekawa），
  **从未实物折过**
- 「未经实物折纸验证」写在 `templates/generator-status.json` 的 note 里 → **用户看不见 = 等于没标**

**改法**：
- `verified` → **`满足折平必要条件`**
- **`未经实物折纸验证` 对所有生成器都写出来**（不只是 fish —— 包括 crane；
  藏进 note 字段 = 用户看不见 = 等于没标）
- `partial` → `不满足折平必要条件：…`
- `na`（单片 / 组装示意）→ 明确说「不适用」而不是留空

```
- 📐 Generated crease pattern: star  [几何 ✅ verified]
+ 📐 Generated crease pattern: star  [几何 ✅ 满足折平必要条件 · 未经实物折纸验证]
```

### ④ 计数污染（基础设施 bug，会影响未来的判据）

**实测**：74 行日志里 **72 行是 agent 自己的手工验证调用**
（crane 16 / tiger 12 / fish 12 / miura 10 / star 6 / radial 6 / unit 6 / modular 4），
**用户的真实使用 = 0 行**。`logGenerateCall` 此前只排除测试运行器（jest 等），
**不排除 agent 的验证调用** → 12-10 读出来的数会是 agent 的。

**改法**：
- 新增两个关闭开关：环境变量 `ORIGAMI_NO_USAGE_LOG=1` / CLI 选项 `--no-log`
- **污染日志归档而非删除**（append-only 精神，痕迹不隐藏）：
  `~/.origami/signals/generate-polluted-20261128.jsonl` + README 写明来源与分布 → 计数已重置

**判据本身也要改**（12-10 的动作）：
- 原判据的「零调用 → 删」这一分支**统计上几乎不可达**（用户只要试过一次，就永远不是「零」）
  → 12-10 **只读数 + 报告，不做删除决定**
- 「该删」的触发条件改为「**用户自己也不再用了**」；且要看**去重后的天数**而非调用次数

### ① 面的完整算法 —— **状态：未完成、待定位（不是「关闭」）**

**更正记录（2026-11-28，大副复核 D5/D8）**：v2.55.0 我写的「关闭（判定为不值得做）」**依据不足**，
本条改为「未完成、待定位」。三条理由：

1. **「谁在疼？」成立**：没有任何下游被证实使用 `faces`（折叠模拟用的是 `edges`）→ 优先级低
2. **代价不对称成立**：三步算法的第①步（打断 X 交叉）实测会**破坏 `balanceMountainValley`**
   （birdBase 模板 Maekawa 全过 → 12/15）→ 拿已验证正确的部件换一个未证实有人要的功能
3. **但「撤回条件第 3 条本身是错的」这个推理不成立** —— 本条的原文是
   「**若仅修方向仍失败**，再单变量测试打断 X 交叉的独立贡献」，
   v2.54.2 的结果正是「仅修方向仍失败」→ **条件被触发** → 撤销它 = 删掉证据刚要求的实验。
   而 v2.54.2 的结论「修好一个失效后另一个仍在」指向**还没定位完**，不是「该关闭」。

→ **本条的撤回条件第 3 条恢复为待办**（见上）。风险已被封住：面不重叠 + CLI 明示缺口 + 覆盖率暴露。
→ **另记（我自己没修上的）**：大副指出 ①的处置方向**与它的原始要求相反** ——
它要的是「用**实际 outline** 而非凸包」，我改成了「包围盒严格内部」→ 判人造**更激进**
（全量 78 件 32511 条 B 边判 94.3% 人造）→ **bbox 仍是代理，不是 outline**
→ **① 从未被真正修上，只是问题被挪了位置。** 真正的修法需要真实 outline（见遗留）。

### ② 官方语料从 SVG 重新生成 —— **不修数据，改选基准**
（**v2.56.0 更正**：本条当时依据「几何干净 19 件 vs 全部 42 件 → Maekawa 42.1% vs 19.0%」，
而该对比**两个数都是跨图/口径不一致的产物**：
42.1%×19 = 8.0、19.0%×42 = 8.0 → **分子都是 8**（大副 D2），
且「几何干净」的件数在不同口径下是 2 / 19 / 23 → **该指标不可靠**。
→ **本条的结论方向（不修别人的数据）仍成立**，但**它当时给出的数字依据作废**，
「改选基准」的具体口径需重新确定。**同一口径下的真实数见 v2.56.0 的同图对照表。**)

- 那是**别人的资产**（origamisimulator.org）→ 修它 = 长期维护别人的数据，无收益归属
- **基准的价值不在数据本身，在于选了哪些件**：实测「几何干净的 19 件」vs「全部 42 件」
  → Maekawa 通过率 **42.1% vs 19.0%**（同一基准，分母不同差一倍多）
- **「官方件有 70% 几何退化」是基准的缺陷，不是我们产品的缺陷** → 产品的判据没错
- 选择器（`scripts/rebuild-corpus-from-svg.js`）已自动救回 **32/77** → **够了**

→ 基准口径改为**几何干净的子集**，官方全 78 件降为参考。

**但要如实说明它没有多救回任何一件**（大副复核 D2）：
「几何干净 19 件」vs「全部 42 件」的 Maekawa 通过率 42.1% vs 19.0%，
**乘回去的分子都是 8 件**（42.1%×19 = 8.0、19.0%×42 = 8.0）→
**只是缩小了分母，没有多救回一件**；且 19 件干净件里仍有 11 件不过 Maekawa。
「几何干净」的定义 = **无 >180° 退化扇区**（不是 Maekawa 通过，否则该 19/19）。

**同一条图上的前后计数**（大副 D3 要求：跨图比较不成立 → 只报同图数）：

| 量 | 改写前（fix 关） | 改写后（fix 开） |
|---|---|---|
| B 边数（同这批图） | **32511** | **30260** |
| Maekawa 检查顶点 | 15430 | 17195 |
| Maekawa 通过顶点 | 15159 | 16835 |
| **通过率** | **98.2%** | **97.9%** |

→ 同图改写 **2251** 条 B→M（6.9%）。

**⚠️ 最重要的更正（大副 D3/D4 逼出来的）**：
**「92.9% → 97.9%」这个"提升"是跨图比较的产物，作废。**
同图口径下，**改写前就是 98.2%，改写后 97.9% → 通过率不升反微降**。
→ **这个改写对折平判定没有提升**（它把 2251 条 B 边变成真折痕 → 检查顶点从 15430 涨到 17195，
新增的那批大多不通过）。

**此前报的两个数都作废**：「94.3%」（分母 32511）与「63.9%」（分母 1304）
**分属两条不同的图** → 不可比。

**并且**：「几何干净」这个分类**在不同口径下给出完全不同的件数**（2 / 19 / 23）
→ **这个指标本身不可靠**，凡引用它的结论都要降级。

**但仍无 ground truth** → 只能叫「**判成人造的比例**」，不能叫「误伤率」。

**改写只改标签（B→M），几何逐位未改**（实测 vertices_coords / edges_vertices 哈希完全相同）
→ 因此 Euler、面重叠、扇区角这些**几何判据仍然独立**；只有 Maekawa 是标签依赖的。

## [2.54.2] - 2026-11-28

### Fixed — 面的延长法：`clipToHull` 的参数方向 bug

`clipToHull(P, d)` 返回 `[t_enter, t_exit]`，P 在凸包内时 `t_enter < 0 < t_exit`。
沿 `-dir` 参数化 `P + t·(-dir)` 时，**-dir 那一侧的边界在 `t = t_exit`（正）**，不是 `t_enter`。
原实现取 `c[0]`（负值）→ A 端被推向 **+dir**（纸内方向）→ **折痕根本没伸到纸边**。

已修：A 端改用 `c[1]`。

### 测量 — 单变量对照实验：修方向**不能**救回全延长

大副 2026-11-28 复核指出「方向反了」与「X 交叉未打断」是**两个独立失效**，修一个仍崩。
实验证实（只改方向，不动 X 交叉）：

| 作品 | 口径 | 面 | 重叠 | 面积比 | Euler 实际/期望 |
|---|---|---|---|---|---|
| birdBase | 纯半边 | 8 | 0 | 0.571 | 9/1 |
| birdBase | **全延长（方向已修）** | **0** | 0 | **0.000** | 1/1 |
| flat_crane | 纯半边 | 70 | 0 | 1.000 | 71/1 |
| flat_crane | **全延长（方向已修）** | **0** | 0 | **0.000** | 1/1 |
| miura-ori | 纯半边 | 132 | 0 | 0.838 | 133/1 |
| miura-ori | **全延长（方向已修）** | **1** | 0 | **0.000** | 2/1 |

→ 修方向后全延长**更糟**（0–1 面、面积比 0）→ **第二个失效独立存在** ✓

### 测量 — Euler 特征判据在折痕图上**不适用**（但暴露了更根本的事实）

大副建议用 Euler 特征 `F = E − V + 1 + C` 作为不依赖参考文件的独立判据。
实测发现：它要求图**每个顶点度 ≥ 2**（无悬挂顶点），而折痕图有大量度 1 的悬挂顶点
→ 公式不成立（纯半边 birdBase 期望 1 / 实际 9、flat_crane 71/1）。

**但它有效地证明了全延长图退化成了单一回路**（Euler 1/1、面积比 0.000）→
**根本不是划分**。→ 保留为诊断指标，不作为通过条件。

### Added — 面的判据再加两项

- **边-面关联度**：每条内边应被**恰好 2** 个面共享、每条边界边恰好 1 个
  （`orphanEdges` 只覆盖「0 个面」，不覆盖「3+ 个面」）
- **Euler 特征**：作为诊断指标输出（不作为通过条件，原因见上）

### 撤回终止条件（本次撤回附条件）

> 本次撤回（「全延长 = 完美划分」结论）终止条件（全部满足前，该结论保持撤回状态）：
> 1. ✅ `probe_faces3.js` 当前版本重跑，表格数字与脚本输出一致（根因 A：不同源）
> 2. ✅ 修复 `clipToHull` 方向后重新跑全延长对照实验，记录面数与覆盖率变化（根因 B：方向反了）
>    → **已执行：修方向后仍失败（0–1 面、面积比 0.000）**
> 3. ⬜ 单变量测试「打断 X 交叉」的独立贡献 —— **不撤销**，且分两类写：
>
>    **① 触发条件**（已满足：**仅修方向仍失败** → v2.54.2 实测 0–1 面、面积比 0）
>    → **不可被撤销**（撤销它 = 删掉证据刚要求的那个实验）
>
>    **② 价值条件**（当前：收益上限低 —— 「多为 X 交叉」被分类否掉，X 交叉占 3%；
>    且无下游被证实使用 `faces`）
>    → **可降优先级**，但这是**优先级判断**，不是「已解决」
>    → 且「无人用 faces」是**断言不是证据**（除非有 usage 记录）；
>    若目标是「让 faces 可用」，3% 与 97% 一样致命（0 面 vs 0 面）；
>    只有目标是「**找到主因**」时，3% 才可忽略 → **降级必须写明目标**
>
>    **③ 暂缓与重开**：
>    - 暂缓理由 = 价值条件不满足（目标「找到主因」的收益低；目标「让 faces 可用」则不暂缓）
>    - **重开条件** = ① 有人真报「下游模拟面错位」；或 ② 目标改为「找到主因」；
>      或 ③ 出现 faces 的真实使用记录
>    - 在此之前**不投入**，但**不得**把本条标记为「已完成」
>
>    **更正记录（2026-11-28，大副复核 D8）**：v2.55.0 我曾把本条撤销，理由是
>    「它预设 X 交叉是主因，而该前提已被否掉（平交叉仅 3%）」——
>    **这个撤销是错的**：① 分类结果否掉的是「多为 X 交叉」这个**猜想**，
>    不是「X 交叉对算法有影响」这个**机制**；② 本条的原文是
>    「**若仅修方向仍失败**，再单变量测试打断 X 交叉的独立贡献」→
>    v2.54.2 的结果正是「仅修方向仍失败」→ **条件被触发**，
>    撤销它等于删掉证据刚要求的那个实验；
>    ③ v2.54.2 的实验结论是「修好一个失效后另一个仍在」→ 证据指向
>    **还没定位完**，不是「该关闭」→ v2.54.2 与 v2.55.0 两段在同一份汇报里**直接互斥**。
>
>    整项（① 面的完整算法）的状态因此是：**未完成、待定位**，而不是「关闭」。
>    「faces 无下游使用被证实」这一点仍然成立 → **优先级低**，但不等于「不值得做」。
>    将来若有人真报「下游模拟面错位」，优先级立刻升高。

## [2.54.1] - 2026-11-28

### Fixed — 大副复核指出的三个真问题

#### ① 人造 B 边的判据位置错了（误伤率 94.3% → 0%，Maekawa 通过率 92.9% → **97.9%**）

v2.53.0 把判据从「凸包之外」改成「包围盒严格内部」。大副指出这仍会误伤
**非凸纸的凹口边 / 纸上有孔 / 多张拼接**的真纸边。

实测（全量 78 件）：包围盒口径把 **32511 条 B 边里的 94.3%** 判成人造并恢复 → 过度恢复。
改成「B 边构成的**闭合回路**」后反而更糟（**98.8%**）—— 因为**规范化已经把纸边切成悬挂段**，
闭合回路几乎不存在。

**根因**：判据必须在**原始图**上做，而 v2.53.0 把它放在规范化**之后**。
现移到流程最前（在任何几何处理之前），原始图上 B 边就是完整的纸边 → 判据才准。

| | v2.53.0（包围盒，规范化后） | v2.54.1（闭合回路，原始图上） |
|---|---|---|
| 被判人造的 B 边 | 94.3%（32511 条中 30667） | **63.9%**（1304 条中 833） |
| Maekawa 顶点级通过率 | 92.9% | **97.9%**（16835/17195） |

#### ② 选择规则：退化率应是 hard gate，不是「通过率优先」

大副指出：**退化面会「膨胀」通过率**（面少 → 失败顶点也少）→ 若按通过率优先，
会选到更差的分解。**这是逻辑跳跃**，我原先没意识到。

现在排序：**退化率 ≤ 2% 的「干净」版本优先（hard gate）→ 判据全过 → 顶点级通过率 → 取重建版**。

#### ③ 静默失败：SVG 转换失败被吞掉

原先 catch 之后直接回退规范化版，**统计里看不出「重建其实没跑成」**。
现在显式收集失败原因并在报告里列出。

### Added — 面判据加强（大副：面积守恒 + 非重叠是必要不充分）

`detectFaceOverlaps` 新增两项：

- **简单多边形检查**（`isSimplePolygon`）：面不能自交（否则面积与拓扑都不可信）
- **边集包含关系**：面的每条边都必须是折痕图里存在的边（否则面是凭空造的）
  —— 只在调用方提供了 `edges_vertices` 时才判（否则无从判断）

### Fixed — benchmarks 生成物不进版本库

`benchmarks/corpus-normalized/` + `corpus-rebuilt/` 各 **11M**（合计 22M）→ 可再生生成物
→ 已加 `.gitignore`（大副的判断正确：可再生产物不该进库）。

## [2.54.0] - 2026-11-28

处理 v2.53.0 留下的三条遗留。**其中一条要先更正上一轮的错误结论。**

### 更正：②「面的算法已有干净答案」—— 那个判断基于错误数据

上一轮报告说「全延长法同时满足重叠=0 与面积比=1.00，是完美划分，已实现、只需接线」。
**复核发现那张表不可信**（同一脚本重跑得不到同样结果）。重新实测：

| 口径 | birdBase | flat_crane | miura-ori | squaretwist |
|---|---|---|---|---|
| 来源文件 | 16/**9**/5.66 | 118/**20**/15.46 | 232/**20**/14.26 | 193/**20**/8.91 |
| 纯半边（当前默认） | 8/0/0.571 | 66/0/0.909 | 134/0/0.848 | 85/0/0.778 |
| 全延长（只延长到纸边） | **1**/0/1.00 | **1**/0/1.00 | **1**/0/1.00 | **1**/0/1.00 |

→ 全延长退化成「**整张纸一个面**」（面积比 1.00 但根本没分开）。
**根因**：延长后的折痕端点落在纸边上，但**纸的边界边没有在那些交点处切分** → 平面图不连通
→ 半边算法找不到闭合回路。补上「切分边界边」后仍是 1 面 → **还差第三步**：
**折痕之间的 X 交叉点必须切成 T 型 junction**（打断交点）。

→ 「面」的完整正确算法是**三步**：① 打断 X 交叉 → ② 折痕延长到纸边 → ③ 切分纸的边界边。
本版只做到 ③ 的部分实现（`src/utils/crease-faces.js`，作诊断工具）。

**处置**：**② 降级为专档任务**，本版**回退到纯半边**（三个候选里最不坏的：不重叠、
覆盖 57–91%）。取舍理由写进代码注释：**宁可少面也不能重叠** ——
下游模拟宁可有缺口，也不能拿互相重叠的面当划分。
CLI 继续在覆盖率 < 90% 时明确提示「面划分不完整」。

### ① 语料重建选择器：新增 `scripts/rebuild-corpus-from-svg.js`

**从官方 SVG 重新生成 FOLD**，判据全过才采用，否则回退规范化版 —— 全自动、零风险、可增量。

实测（77 份同名配对）：

| | 数量 |
|---|---|
| **采用重建版** | **37 份** |
| 采用规范化版 | 40 份 |
| 未产出 | 0 份 |

典型对比：

| 作品 | 重建版 | 规范化版 | 采用 |
|---|---|---|---|
| squaretwistManyAngles | **36/36 · 36/36 全过** | 17/214 · 232/243 | 重建版 |
| 6ptHypar-anti | **46/46 · 46/46 全过** | 94/206 · 208/210 | 重建版 |
| HexTriFlatFoldableTess | **640/640 · 653/653 全过** | 328/336 · 450/450 | 重建版 |
| waterbombBase | 0/0 · 0/0 | **1/1 · 1/1 全过** | 规范化版 |
| whirlpool | 0/74 · 108/136 | 1/568 · 623/640 | 规范化版（通过率更高） |

选择规则（按优先级）：**判据全过** → **顶点级通过率** → **退化率** → 取重建版。

→ 重建版能治好的前提是**退化来自 FOLD 加工**（裁剪时把内部折痕换成 'B'）；
若退化来自**原始 SVG 本身的几何**（曲线采样截断，如 whirlpool）→ 重建无效，
选择器会自动回退到规范化版。

### ③ fish：补上构造依据出处

权威资料：origamiexpressions.com/origami-fish-base ——「The Fish Base is basically
two rabbit ear folds next to each other」（origamiok.com/fish-base-fold 同源）
→ 一对角各一组 22.5° 折痕 = 两个 rabbit ear → **与本实现的构造方向一致** ✓

**诚实标注保留**：没有机器可读的权威鱼基折痕图（只有图片）→ **未经实物折纸验证**。

## [2.53.0] - 2026-11-27

### 大副（firstmate）独立复核的处置

v2.52.0 提交前经大副独立复核，结论 **「有条件成立」**，提出 5 条必须改。本版逐条处置：

#### ① 「人造 B 边」判据改用包围盒严格内部，不再用凸包 —— **已改，且效果更好**

大副指出：凸包顶点在**非凸轮廓 / 纸上有孔 / 多张纸拼接**时不等于纸边 → 会误伤真正的
内部纸边，把该折的边变成折痕 → 改变折叠语义。

改为：**只有两端点都严格在纸的包围盒内部**的 B 边才判为「人造」→ 宁可漏判也不误伤。

效果反而更好（收紧后命中更准）：

| 作品 | 人造 B 修复 | Maekawa（v2.52.0 → v2.53.0） |
|---|---|---|
| miura-ori | 166 → **137** | 138/144 → **799/800** |
| langHoneycomb | 87 → 85 | 4851/4964 → **5005/5047** |
| waterbomb | 0 | 0/0 → **64/64** |

#### ② Maekawa 奇数价期望值：加**奇偶性不变量**与边界测试 —— **已加**

大副指出：「几何干净的真实作品里没有奇数价内部顶点」意味着**该期望从未被真实数据检验**，
且推广形式 |M−V| = 2 − c 的**奇偶一致性未证**。

处置：
- 加**奇偶性不变量**作为显式断言：|M − V| 必须与折痕数 n 同奇偶（M+V=n、|M−V| ≡ M+V mod 2）
  —— 这是与期望值**无关**的必要条件，若不成立说明 assignment 或边结构本身有问题
  → 新增 `parityViolations` 计数
- 补 3 条边界测试（deg4 M3/V1、deg3 M2/V1、deg4 M4/V0 的奇偶与判定）
- 文档化 c 与奇偶的关系

#### ③ 面覆盖率暴露 + 缺口提示 —— **已加**

大副指出：覆盖率 0.39–1.00，最差仅 39% 面积被覆盖 → 若下游假设「面是完整划分」会出错；
而「宁可少面不能重叠」只在下游**明确容忍 gap** 时成立。

处置：`generate --template` 在面覆盖率 < 90% 时**明确提示缺口**
（`ℹ️ 面覆盖 62%（N 个面，互不重叠）→ 面划分不完整，下游折叠模拟请自行确认是否接受缺口`），
不再让用户误以为面是完整划分。

#### ④ crane 是「改进版」而非严格复刻 —— **已文档化**

拓扑与真实作品 birdBase **完全一致**（13 顶点 / 24 边 / 中心 deg8 M5/V3 / 4 个 deg4 轴点），
但坐标用**精确的 tan(π/8)**，而官方 SVG 是像素取整（轴点 y = 0.5714 vs 精确 0.5858）。
→ 文档里如实标注为「**改进版复刻**（拓扑一致 + 角度精确化）」，不再称「复刻」。

#### ⑤ 605 个失败顶点的分类 —— **已测，大副的猜测被数据否掉**

大副要求把失败顶点分类为「X 交叉 vs 真退化」，并指出我此前「全部归因源数据」的判断**过早**。

实测（规范化后的 miura-ori，共 **717** 个失败顶点）：

| 类别 | 数量 | 占比 |
|---|---|---|
| 平交叉（该顶点所有折痕都连续穿过 → 交点是平的 → 本不适用 Kawasaki） | **21** | 3% |
| 非平交叉的 deg4（真退化） | **694** | 97% |
| 含 >180° 退化扇区的 | 92 | 13% |

→ **X 交叉只占 3%** → 大副猜的「多为 X 交叉」不成立 → 我原先「归因源数据几何退化」的结论**是对的**
（虽然当时的判断依据不充分，是实现/测试耦合的副作用，而非方案本身错误的证明）。
→ 这次复核的价值在于：**它逼我去测量，而不是争论**。

#### 额外：8 个生成器「声明状态 vs 实测」全量审计 —— **全部一致**

| pattern | 声明 | 实测 | 一致 |
|---|---|---|---|
| star / radial / miura / crane / tiger / fish | verified | verified | ✅ |
| unit / modular | na（单片 / 组装示意） | na | ✅ |

→ 确认 **759/759 全过不是因测试被放宽**。

### 附带

- 主项目提交前被「收工门禁」拦下（工作区内有 1 次**别的会话**的裸 spawn 未登记 → 按 workspace 维度阻断）。
  已**如实补登记**（audit.db 的时间戳 1795829280280 / session 1795019116076-6hscod0，
  created 取 spawn 真实时间以对齐 60 秒匹配窗口），未使用 `--no-verify` 绕过。
  这也暴露门禁的一个缺陷：**并行会话的绕过会误伤其他会话的提交**（watchdog 已是 warn-only，crew audit 是阻断）。

## [2.52.0] - 2026-11-27

收口 v2.51.1 留下的三条。

### ① 修正「人造边界」：内部 'B' 边恢复成真折痕

官方语料在**裁剪**时把纸边界上的折痕替换成 'B'，其中一部分发生在纸的**内部** ——
实测 54 个作品里 1304 条 B 边中 **320 条（24.5%）**是这类人造的。

后果：那些顶点带 180° 的退化扇区 → 真实的 Kawasaki 判定把它们全判为不合格
（miura-ori 退化率 70%）。

新增 `fixArtificialBoundaryEdges()`：一条 B 边若**两端点都不在纸的外轮廓上**（凸包顶点）
→ 它不可能是纸的边 → 是人造的 → 恢复成折痕（随后由 balanceMountainValley 平衡）。

效果（规范化语料，Maekawa 顶点级通过率）：miura-ori 1.5% → **95.8%**、
waterbomb 0% → **100%**、whirlpool 79.4% → **86.0%**。

### ② 交点处的处理 —— 部分解决，剩下的归因到源数据

**诊断**：规范化后的 miura-ori 有 **605 个 deg4 顶点**被 Kawasaki 判为不合格，
它们的扇区是两条直线的夹角（如 [34.8,192.4,83.8,49.0]）→ 交替和必不等。

**根因两层**：

1. **人造 'B' 边**（已修，见上）：官方语料裁剪时把**内部**折痕也换成 'B' →
   那些顶点带 180° 的退化扇区。
2. **X 交叉的拓扑表示**（未改）：两条折痕交叉时共享一个顶点 → 形成 deg4 顶点。
   FOLD 里 X 交叉的另一种标准表示是**两个坐标重合的独立顶点**（实测「坐标完全重合的
   顶点对数」3 → 787）→ 但那会**改变模板库的顶点结构**，连带破坏 `balanceMountainValley`
   的结果（实测 birdBase 模板的 Maekawa 从全过变成 12/15）→ **副作用大于收益，保持原样**。
   替代方案「在判定侧排除平交叉顶点」同样会让检查集变化、连锁影响多个基准 → 也已撤回。

**诚实的边界**：剩下的 Kawasaki 失败是**源文件本身的几何退化**（裁剪截断折痕 → 扇区角变成
任意值），不是判定或规范化能修的 —— 要彻底解决得**从官方 SVG 重新生成 FOLD**，或做几何优化
（调整顶点位置使交替和相等）。这是数据源问题，不是判据问题。

### ③ 面的三种口径（新增 crease-faces.js）

面（faces）的"正确"口径在这条数据链上有三种，都不完美：

| 口径 | birdBase | flat_crane | 问题 |
|---|---|---|---|
| 来源文件 | 16 | 118 | **面之间有重叠**（面面积和 = 纸凸包面积的 3–15 倍） |
| 纯半边（`extractPlanarFaces`） | 8 | 70 | **漏面**（悬挂边不产生面边界） |
| 折痕延长（新增） | 36 | 3755 | **过度划分**（所有折痕都延长 → 额外交点爆炸） |

折痕延长法（`src/utils/crease-faces.js`）的思路是折纸 CAD 的标准做法：
折痕在纸上**是连续的** → 每条折痕延长到纸边 → 所得平面直线图在纸内的区域才是「面」。
但它对**所有**折痕都延长，产生了大量不该有的交点。

→ **默认仍用纯半边**（不重叠、面积比 0.39–1.00 —— 下游模拟宁可少面也不能重叠），
折痕延长法作为**诊断工具**提供。

### ④ fish：真正的鱼基

鱼基 = preliminary base + **一对相对角的 4 条 22.5° 谷折**（squash 进去）→ 1/1 · 1/1 ✓

**诚实标注**：官方语料里**没有鱼基作品**可作参照（只有 birdBase / squareBase /
openSinkBase / pinwheelBase / boatBase / waterbombBase / frogBase），
所以本构造由 preliminary base + 22.5° 规律推导，满足折平必要条件，
但**未经实物折纸验证**。

现在 crane / tiger / fish 三者形态互不相同：

| pattern | 22.5° 折痕 | 类型 | 判定 |
|---|---|---|---|
| crane（真鹤基） | 8 条 | 真折痕（山折） | 5/5 · 5/5 |
| tiger（虎基） | 4 条 | 预折痕（'F'） | 1/1 · 1/1 |
| fish（鱼基） | 4 条 | 谷折（'V'），一对相对角 | 1/1 · 1/1 |

## [2.51.1] - 2026-11-27

收口 v2.51.0 留下的三条。

### ① crane / tiger：真正的鹤基 / 虎基（22.5° 网格）

v2.51.0 的 crane 和 tiger 都是 preliminary base → 形态无法区分。这一版按**真实作品**复刻。

**crane = 真正的鹤基**：拓扑与模板库真实作品 `birdBase` **完全一致**
（13 顶点 / 24 边 / 中心 deg8 M5/V3 / 4 个 deg4 轴点 M3/V1，轴点扇区 [112.5,112.5,67.5,67.5]）：

- preliminary base：中心 8 射线（到 4 角 + 4 个中轴点）
- **8 条 22.5° 的角折痕**（每个角连相邻 2 个轴点，`tan(π/8)` 精确值，非原 SVG 的像素取整）
- 4 条边界折痕（轴点 → 对应边的中点）

实测：**Kawasaki 5/5 · Maekawa 5/5** ✓

**tiger = 虎基**：preliminary base + **4 条 22.5° 预折痕**（标 `'F'`）→ 1/1 · 1/1 ✓
—— 与 crane 区分清楚：crane 的 22.5° 线是**真折痕**，tiger 的是**预折痕**（折了再展开的辅助线）。

> crane / tiger 的参数从 `--grid` 改为 `--scale`（几何不再依赖网格分辨率）。
> `--grid` 保留为弃用选项并给出迁移提示，**不打断已有脚本**。

### ② 交点处的 Kawasaki：Maekawa 的期望值按顶点价数取

打断交点会产生 **deg3 / deg5** 顶点（奇数价）—— 而 Maekawa 的经典形式 |M−V|=2
要求 M+V 为偶数 → **奇数价顶点永远不可能满足**。

**推广形式**：有折痕终止（crease termination）的顶点期望 **|M−V| = 1**（即 |M−V| = 2 − c，c = 终止数）。

依据（真实作品，非推测）：官方语料里 **208 个 deg3 内部顶点全部是 |M−V| = 1**，无一例外；
而几何干净的真实作品（flat_crane / birdBase / openSinkBase / waterbomb / 6ptHypar-anti）
里**一个奇数价内部顶点都没有**。

这不是"放宽标准"，是**修正公式用错**（对奇数价顶点套用偶数价公式 = 结构性误判）。
配套加了 4 条测试，其中 2 条是防假阳性：奇数价 |M−V|=3 仍必须失败、偶数价 |M−V|=4 仍必须失败。

效果（规范化语料，Maekawa 顶点级通过率）：miura-ori 99.3% → **99.6%**、
langHoneycomb 98.0% → **99.1%**、whirlpool 89.3% → **95.2%**。

### ③ 面片重叠检测 + 从边重算面

v2.51.0 把 faces 从「硬编码清空」改成「沿用来源文件」→ 实测那些面**互相重叠**
（模板库的面面积和是纸的凸包面积的 **3–15 倍**）→ 下游折叠模拟假定面片是纸的**划分**，重叠会失真。

- 新增 `src/utils/face-overlap.js`：面片两两重叠检测（Sutherland–Hodgman 裁剪算交集面积
  + 包围盒预筛）+ 面积和 vs 纸的凸包面积
- 模板模式改为**从边重算面**（planar half-edge，`extractPlanarFaces`）→ 重叠 **9–20 → 0**，
  面积比 **3–15 → 0.39–1.00**
- `generate --template` 生成后**当场检测并提示**
- 新增 7 条测试

### ④ 顺带修一个「看起来像全过」的错误

`analyzeMaekawa` / `strictKawasaki` 原本在 `faces.length === 1` 时判定为
「Flat dieline」并**整段跳过检查**。但折痕图普遍带悬挂边 → 半边算法只能闭合部分面
（真实作品 birdBase：文件里 16 面，重算只有 8 面）→ 于是**几何完全正确**的折痕图
被整段跳过，报出「0 个被检查顶点」这种**看起来像「全过」**的结果。

短路判据改为**内部折痕顶点集为空**（根本判据），而不是面数这个代理指标。

## [2.51.0] - 2026-11-27

### Fixed — 内置生成器的几何（上一版遗留的三项之二）

v2.50.0 拆掉了 Kawasaki 的假阳性机器，于是暴露出内置生成器**本身**的几何不合格。
这一版把能修的修对，把不能修的**如实分类**。

#### ① miura：左右纸边漏标 'B' → 28/28 全过

垂直边在 `col === 0 || col === cols` 时没标 'B'（只有上下边标了）→ 边界顶点成了
deg3 内部顶点、扇区 [90,90,180] → Maekawa 28/36。修后 **Kawasaki 28/28 · Maekawa 28/28**。

#### ② crane / tiger / fish：斜线改成 45° 链 + preliminary base

**推导出来的硬约束**（不是猜）：

- **Maekawa 要求 |M − V| = 2，而 deg3 顶点有 3 条折痕 → M+V=3 → |M−V| 必为奇数
  → 结构上无解。** 真实折痕图里也没有 deg3 内部顶点（birdBase 是 deg4/deg8）。
- 任意角度的斜线让扇区角不满足 Kawasaki（旧版 crane 的 deg4 扇区 [19.18, 160.82, 19.18, 160.82]，
  交替和 38.36° vs 321.64°）。真实折痕图的折痕角都是 **45° 的倍数**
  （squareBase deg6 扇区 [45,45,90,45,45,90]，误差 0°）。

因此：

| pattern | 改法 | 结果 |
|---|---|---|
| crane | 改成标准 **preliminary base**（2 对角 + 2 中线，中心 deg8） | **1/1 · 1/1 全过** |
| tiger | preliminary base + 虎纹标 `'F'`（预折痕） | 无内部折痕顶点（单片） |
| fish | preliminary base + 鱼尾标 `'F'`（预折痕） | 无内部折痕顶点（鱼基本身是单片折叠） |

标 `'F'`（flat，平折）是**语义诚实**的分类：真实折纸里这些就是折了再展开的预折痕。

#### ③ unit / modular：分类修正

- `unit`：外轮廓边之前被标 `'M'`（应是纸边 `'B'`），辅助谷折标 `'F'` → 单片模块单元
- `modular`：**组装示意图**（多单元拼合），不是单张可展平折痕图 → 全部标 `'B'`

#### ④ 新增 `balanceMaekawa()`：先定几何、再定山谷

折纸 CAD 的标准做法。翻转 M/V 标签（不动几何）使每个内部顶点满足 |M−V|=2。
**前提是几何本身已满足 Kawasaki** —— 否则 Maekawa 通过也折不平。

#### ⑤ 检查集统一：含 'B' / 'U' / 'F' 边的顶点都不参与

Maekawa 此前只排除 'B'，Kawasaki 排除 'B'/'U'/'F' → 两个判据可能互相矛盾。
现在两者用**同一套规则**（'F' = 平折/预折痕的顶点不是「所有折痕都折叠」的内部顶点）。

### Fixed — 模板模式产出的 FOLD 丢面信息

`transformTemplate` 之前把 `faces_vertices` **硬编码清空**（注释写「判定不依赖它」）→
模板模式产出的 FOLD 没有面信息 → 下游折叠模拟会缺面数据。
现在按份偏移正确重建（copies=1 → 232 面、copies=2 → 464、copies=3 → 696，与 base 一致）。

### Added — 语料规范化修复层

`scripts/normalize-corpus.js`：官方语料（78 件）里 **42 件有内部顶点的作品中 23 件
存在几何退化**（裁剪时纸边折痕被人为换成 'B'，导致 >180° 的退化扇区）。
原件只读不动，脚本输出规范化副本到 `benchmarks/corpus-normalized/`（不进发布包）。

实测效果（顶点级通过率）：

| 作品 | 退化率 | Maekawa |
|---|---|---|
| miura-ori | 70% → **13%** | 0.0% → **99.3%** |
| langOrchid | 83% → **7%** | 0.0% → 100% |
| langHoneycomb | 56% → **4%** | 9.6% → **98.0%** |
| huffmanRectangularWeave | 18% → **2%** | 2.6% → **98.9%** |

→ 规范化的主要价值是**修好 M/V 平衡**（人造边界破坏的正是它）；
Kawasaki 提升/下降各 11 件（交点打断产生的新顶点需要交点处的专门处理）。

### Changed — 内置生成器几何状态（4 verified / 4 n-a）

| pattern | 状态 | Kawasaki | Maekawa |
|---|---|---|---|
| star | ✅ verified | 31/31 | 31/31 |
| radial | ✅ verified | 21/21 | 21/21 |
| miura | ✅ verified | 28/28 | 28/28 |
| crane | ✅ verified | 1/1 | 1/1 |
| tiger / fish / unit / modular | — 单片或组装示意（条件不适用） | — | — |

## [2.50.0] - 2026-11-27

### Fixed — **Kawasaki 判定口径**：假阳性机器被拆掉了

`origami kawasaki` / `analyze` 的 Kawasaki 检查此前用 **`edges_foldAngle`（折痕的折叠量，±180°）**
做交替和，而不是 Kawasaki 定理真正约束的 **扇区角**（相邻折痕射线的夹角）。

对任何 `foldAngle ∈ {0, ±180}` 的 FOLD —— **所有内置生成器，以及大多数真实作品** ——
偶数价顶点的折痕角交替和**恒相等** → deviation 恒为 0 → **判定恒真**。

实测（修正前后）：

| 作品 | 修正前（假阳性） | 修正后（真值） |
|---|---|---|
| `origami kawasaki tiger` | 240/240 within 5° | **2/240**（误差中位 223.8°、最大 318°） |
| `origami kawasaki crane` | 411/411 | **15/411** |
| `origami kawasaki modular` | 11/11 | **1/11** |
| star / radial / miura | 31/31 · 21/21 · 28/28 | 不变（本来就真过） |

**这推翻了 v2.48 的那次"修复"**：它把「miura-ori 0/132 → 130/132」当作成功，
但那只是让判定无法失败。真相是：那份 miura-ori 文件**本身几何退化**
（69.7% 的顶点有 > 180° 的扇区）→ 正确的判定就是拒绝它；
**规范化后的模板库版本 132/132 全过**（规范化修好了几何）。

### 撤回的结论

| 声称 | 位置 | 修正后 |
|---|---|---|
| tiger 是 verified（Kawasaki 240/240） | v2.49.1 起 | **撤回** → partial（Kawasaki 2/240） |
| 真实作品通过率 44% → **87.33%** | v2.47.6 | **撤回** → 实测 **19.0%**（8/42 有内部顶点的官方作品）；仅几何干净的 **42.1%**（8/19） |
| flappingBird / scale 是 fully_qualified | v2.48 的 manifest | **撤回** → `fully_qualified: false` + `known_limitations` 登记 |
| 推荐 `crane` 用 `--template scale --copies 2` | v2.49.2 | **撤回** → scale 的 Kawasaki 是 0/114。改为 `miura-ori --copies 4` |

### 容差：用真实作品重新校准

保持 **5°**（不是收紧到 0.5°）：官方 78 件 16998 个偶数价顶点的误差分布**双峰**
—— 83.05% 恰为 0°、17% 恰为 180°（零长/重合射线造成的退化顶点），中间带仅 0.2%
（36 个顶点，来自少数作品的手绘精度噪声，如 flappingBird 的 2.79°）。
→ 5° 只多放过那 0.2% 的真实噪声，**不会**放过 180° 的退化；
反之 0.5° 会把 flappingBird 这类「数学上可展平但精度不足」的真实作品判死（假阴性）。

### Added

- `templates/template-status.json`：20 件模板的几何状态；`generate --template` 在模板
  不满足折平必要条件时**当场提示**（例：`⚠️ 该模板不满足折平必要条件：Kawasaki 0/114`）
- **防假阳性回归测试**（3 条，此前完全没有）：
  1. `foldAngle` 恒定的 FOLD **不得**自动通过
  2. 几何退化的官方 miura-ori 必须**被拒绝**（v2.48 报它 130/130 全过）
  3. 规范化后的模板库 miura-ori 必须全过

### Changed

- 内置生成器的几何状态标签全部按修正判据重算：star / radial = verified；
  tiger / crane / miura / modular / unit = partial；fish = 单片（无内部顶点，条件不适用）
- 同族替代建议的措辞改为「**不是同一个东西**」—— 只说"更稳"会让人以为可平替；
  替代物只在自身几何失衡时给出，且必须自身 Kawasaki + Maekawa 全过

### 附带发现（未修，记档）

- `transformTemplate` 输出 `faces_vertices` 为空数组 → 模板模式产出的 FOLD 缺面信息
  → 下游折叠模拟会缺面数据。修需处理 copies>1 时的面偏移。
- 官方语料 42 件有内部顶点的作品里 23 件存在几何退化（>180° 扇区），
  多数来自裁剪时的边界折痕被换成 'B' —— 这解释了历史上大量「作品不合格」的假象。

## [2.49.2] - 2026-11-27

### Added

- **同族替代建议**：内置生成器在「20 模板 × copies{1,2,3,4,6} × rotate{0..180}」= 700 个组合里
  都能找到结构同族的对应物。当**内置形态自身 Maekawa 失衡、而同族替代物全过**时，
  `origami generate <pattern>` 会直接给出更好的选择：

  ```
  📐 Generated crease pattern: crane  [几何 ⚠️ partial：Kawasaki 411/411 · Maekawa 409/469（60 个顶点 M/V 失衡）]
  💡 同族替代（几何全过，更稳）：origami generate --template scale --copies 2
  ```

  | 内置 | 同族替代 | 距离 | 自身几何 | 替代物几何 |
  |---|---|---|---|---|
  | crane | scale·c2 | 0.422 | ❌ 409/469 | ✅ 全过 |
  | miura | flappingBird·c2 | 0.338 | ❌ 28/36 | ✅ 全过 |
  | modular | flappingBird·c1 | 0.309 | ❌ 5/11 | ✅ 全过 |

  > 距离 < 0.3 表示「结构同族」，**不等于逐顶点等价** —— 指纹对顶点数取了 log10，
  > 41 vs 60 顶点的差异会被压成 0.2 的距离。要断言「删了零损失」需要逐顶点比对，本表未做。
  > **geometryBetter=true 的含义是硬的**：内置形态自身 Maekawa 不平衡，而替代物全过。

### Fixed

- **调用日志不再被测试污染**：`npm test` 每次跑会调几十次 generate，混进统计会让
  「内置 pattern 真实调用数」失真（实测一次 `npm test` 产生 43 条内置调用记录，
  足以让 Day 14 的判据误判）。现在 CLI 沿父进程链识别测试运行器
  （jest / vitest / mocha / playwright）并跳过记录；测试侧也加 `ORIGAMI_INTERNAL_TEST=1` 标记。
  验证：`npm test` 746/746 全过后日志为空，手动调用仍记录 1 条。

### 决策更新：Day 14 判据已命中「只有用户自己调用」→ 保留

船长确认「只有我自己在用」→ 命中 v2.49.1 写下的判据第二行：
**保留**（删 1130 行省下的不是别人的等待，而是用户自己的维护面 ——
那不该由 agent 替用户决定）。

保留不等于不做事，本轮做了两件：
1. 把「更好的替代品」直接告诉用户（见上）
2. 把统计口径修对（见 Fixed）—— 否则 12-10 拿到的数是假的

### 附带发现（未修，记档待查）

`transformTemplate` 的输出 **faces_vertices 为空数组**（原始模板经 `loadTemplateFold` 有 faces，
如 flat_crane 118 个面；transform 后 0 个）。不影响折痕图判定（Kawasaki/Maekawa 只看边），
但模板模式产出的 FOLD 缺面信息 → 下游若用该 FOLD 做折叠模拟会缺面数据。
修需处理 copies>1 时的面偏移，故留待专档。

## [2.49.1] - 2026-11-27

### Added

- **内置生成器的几何状态明示**（`templates/generator-status.json` + `src/utils/generator-status.js`）：
  这 5 个生成器（1130 行）从未被验证过几何正确性，而 CLI 此前不告诉用户
  「这个 pattern 的折痕图可能不满足折平必要条件」。现在输出会带
  `[几何 ✅ verified]` 或 `[几何 ⚠️ partial：…]`：
  star / tiger / radial = verified；crane / miura / modular / fish / unit = partial（附实测数）

- **generate 调用日志**（`~/.origami/signals/generate.jsonl`）：每条记 mode=builtin|template|intent
  与用了哪个 pattern / 模板；观测器汇总进 `daily.jsonl` 的
  `generate_builtin` / `generate_template` / `generate_intent`。

### 决策记录：内置生成器（1130 行）暂不删 —— 理由与 Day 14 的判据

用**集合差**重测（此前「对官方 78 例 0/78」的测法是歪的）：它产出的形态是否不在
「20 模板 + 78 官方」= 98 件的并集里 —— 实测 **6/8 与模板同构**（距离 0.255–0.746），
**2/8（fish、unit）不在并集里** → 独有价值存在但都很弱（且这两个几何是 partial）。

处置：**保留 + 降级 + 明示状态**，理由三条 ——
1. **不可逆操作要慢**：删 1130 行不可逆，而 14 天证伪窗口才刚开始（Day 1/14）→ 现在删 = 没证据就下重注
2. **模板模式给不了的能力**：模板依赖 20 件外部数据（MIT，随包 1060 KB）；内置生成器**自包含**
3. 但它当前**不占优** → 降级并明示几何状态，不让用户自己撞

**Day 14 的判据（届时读 `daily.jsonl` 的 generate_* 计数）**：
非本人调用 ≥1 次 → 保留并修几何；只有用户自己调用 → 保留（自己的工具，维护成本自己的选择）；
**零调用**（连自己都不用）→ 删。

## [2.49.0] - 2026-11-26

### Added

- **意图模式：`origami generate --intent <族> [--motif <名>] [--symmetry N] [--rotation R] [--scale S]`**

  这是「按**我的想法**生成」缺失的那一层：模板模式只能「选模板 id + 给参数」，
  而用户说的是「我要一个**六瓣**的星形折纸」—— 需要把意图翻译成模板与参数。

  - **语义族 = 官方分类目录**（Bases / Origami / Tessellations / Curved / Kirigami / Popup /
    Polygami / SimpleFolds / Squaremaze / Bistable / PolygonUnfolding）—— 现成的语义标注，不是手编的族名
  - **候选模板 = 数据推导**：对官方 78 个真实折痕图，在「模板 × copies × rotate」组合空间
    （20 × 5 × 7 = 700）里求最近邻（结构指纹距离 < 0.9）后按族归拢 → `templates/families.json`
  - **无候选的族 → CLI 明确报「暂不支持」并列出支持的族**，不静默 fallback
  - `--motif` 未命中 → 明确提示并列出该族可选模板
  - 新增 `src/utils/intent-map.js`

  实测：`--intent tessellation --symmetry 6` → miura-ori ×6，**A–F 全绿**
  （Kawasaki 792/792 · Maekawa 792/792 · 0 交叉）；`--intent base --symmetry 4` → birdBase ×4（A–F 全绿）。

- **`templates/families.json`**：族 → 候选模板映射 + 每模板独占覆盖数 + hold-out 划分与距离分布。
- **`scripts/analyze-coverage.js`**：以官方 78 例为基准的三项分析 —— ①内置生成器几何正确性
  ②模板集 set cover 最小覆盖集 ③未复现形态分类。可复现。

### Fixed

- **判据 E「SVG ↔ FOLD」的变换反推**（`estimateTransform`）：
  原来只按**宽度**反推 scale，而 `generateSVG` 是**等比 fit 到画布**（宽/高都可能成为约束）
  → 模型高宽比 ≠ 画布高宽比时 scale 算错；flipY 候选的 ty 公式还隐含「SVG 顶到画布边缘」的假设，
  而 generateSVG 留了 margin → 偏差可达 0.2 单位 > 容差 0.05。
  现改为：按宽、按高各算一个 scale × 镜像/不镜像共 **4 个候选**取残差最小者，
  flipY 的 ty 改用 `s.minY + sc*m.maxY`（由模型 y 最大值推出）。

### 已知限制（未完全解决，如实登记）

- **判据 E 在部分模板上仍不可靠**：`miura-ori` 0/945、`flat_crane` 16/266（修前 0/266）。
  几何本身正确（C 判据全绿、SVG 良构、边数一致），问题在匹配器与 `generateSVG` 的
  fit/margin 约定尚未完全对齐。**未在本版彻底解决**。
- **内置生成器的定位已由实测澄清**（不是"无用"，也不是"该留"）：
  - 几何正确性：star / tiger / radial / fish **全过**（0 交叉）；crane 409/469、miura 28/36、modular 5/11
  - 但对「模板复现不了的 10 件官方形态」**零增益**（最近距离 1.088–3.085）
  - → 结论：当前形态族覆盖不到官方形态的镶嵌/曲面/剪纸族；**加参数只能扩展它自己的族**，
    不改变这一点。保留与否待定（见 `docs/VERIFICATION-AGAINST-OFFICIAL.md`）。

## [2.48.4] - 2026-11-26

### Fixed

- **上游转换器补 4 种颜色表达 + Flat 映射**（`evolution/svg_to_fold.py`）：
  官方 77 个 SVG 的折痕颜色有 5 种写法，转换器此前只认 1 种：

  | 写法 | 例子 | 此前 |
  |---|---|---|
  | 完整 hex | `#FF0000` | ✅ |
  | **短 hex** | `#f00` / `#00f` / `#000` | ❌ helloworld / polygami / origamisimulator / cross / FTpoly7 |
  | **style 属性内联** | `style="stroke:#ff0000"` | ❌ airplane |
  | **CSS 类** | `.crease-m{stroke:#e74c3c}` + `class="crease-m"` | ❌ test_bird_base_v5 |
  | **CSS 类 + 标准色** | `.st3{stroke:#FF0000}` | ❌ Leafy_Opus_T-69 |

  另有 `#FFFF00`（Flat / 平折）**没有任何映射** → 被整批丢弃（langCardinal 丢了 78 条黄线）。
  现已：短 hex 展开 · style 属性解析 · CSS 类映射（parse 时预扫描 `<style>`）· 新增 `FLAT_COLORS`。

### Changed

- **模板库 19 → 20 件**（1060 KB）：新增 `wavy_pleats`；全部 20 件在
  **copies=3 × rotate=120** 下 Kawasaki 与 Maekawa 全过且无 2D 交叉（manifest 逐件记录基线）。
  `templates/manifest.json` 升到 schema v4。

- **官方 77 件的排查结论**（`docs/VERIFICATION-AGAINST-OFFICIAL.md`）：
  57 件仍不可作模板，原因**不是转换器**而是**真实的 M/V 失衡**（曲面折痕 / 剪纸 /
  无限图案的有限片段）—— 人工边界破坏了 M/V 平衡，属形态限制，不可修。

## [2.48.3] - 2026-11-26

### Fixed
- **模板模式产物缺 `thickness` 字段**：上游转换器产出的 FOLD 不带 `thickness`，
  导致判据 B 报 `thickness=undefined`（实测 `miura-ori` 模板 3 份阵列）。
  现在模板模式在 `generateFromFoldData` 内用 `--thickness`（默认 1.0）补齐。

  实测 `origami generate --template miura-ori --copies 3 --rotate 120`：
  **A–F 六项全绿**（Kawasaki 396/396 · Maekawa 396/396 · 0 处 2D 交叉 · 945/945 边匹配 · well-formed）

## [2.48.2] - 2026-11-26

### Fixed

- **模板库按修好的转换器重新生成**（12 → **19 件**，1047 KB）。
  上游 `evolution/svg_to_fold.py` 修了两个真 bug（详见 `docs/VERIFICATION-AGAINST-OFFICIAL.md`）：
  ① `_polyline_to_edges` 的坐标提取不兼容「x1,y1,x2,y2 逗号混写」→ 846 个 polyline 曾全部产出 0 条边
  ② 主循环 `path` 分支调的是只认 M/L 的 `_line_to_edges_from_poly`，支持曲线的 `_path_to_edges` 从未被调用
  → **77/77 件 SVG 现在全部产出非空 FOLD**（修复前 3 件为空）。

### 由此推翻此前的一个判断

此前记录「Maekawa 只有 28% 通过是语料形态问题」。修好转换器后
**`miura-ori` 的 Maekawa 从 0/132 变成 132/132** —— 真因是**旧转换器把折痕画成
「相互交叉但不共享顶点」的形式**，规范化打断后交点处 M/V 失衡 → Maekawa 全灭。
**「语料形态问题」这个结论对一部分作品是错的，真因是转换器。**

### Changed
- `templates/manifest.json` 升到 schema v3，记录转换器修复内容与每件模板的判定结果。
- 新增可作模板：`miura-ori`(K132/132 M132/132) · `scale`(M114/114) ·
  `squaretwistManyAngles`(M36/36) · `singlesquaretwist` · `simpleVertex` 等。

## [2.48.1] - 2026-11-26

### Added

- **以官方 78 个真实折痕图为基准的验证器**（`scripts/verify-against-official.js`，可复现）：
  三层验证 —— ① 还原保真度（官方几何经规范化管线后是否被破坏）
  ② 覆盖矩阵（8 个内置生成器能否覆盖官方形态）③ 逆向拟合（官方形态能否被「模板 + 参数」复现）。

- **验证报告**（`docs/VERIFICATION-AGAINST-OFFICIAL.md`，随包发布）。

### 验证结论（2026-11-26 实测）

| 验证 | 结果 |
|---|---|
| ① 还原保真度 | **弧长保持 75/75**（另 3 件官方 FOLD 本身为空，不适用）· **几何覆盖率 75/75** |
| ② 覆盖矩阵（8 个内置生成器） | **0/78** —— 结构指纹最近距离也有 1.086，**一个都没覆盖到** |
| ③ 逆向拟合（模板 + 参数） | **63/78（81%）** |

**路线判断**：模板模式 63/78 远胜内置生成器 0/78 —— 「硬编码几个经典图案的生成器」
在官方形态的多样性面前几乎不成立；「以真实作品作模板 + 对称变换」才是「按意图生成」的可用载体。
典型：`traditionalCrane → flappingBird copies=4`（用拍翅鸟做 4 份阵列即逼近传统飞鹤）。

### Changed

- **模板库按官方基准重筛并扩充**（11 → 12 件）：规范化后 Kawasaki 与 Maekawa 全过的优先，
  几何完好但平面判定不适用的（曲面折痕 / 剪纸 / 无限图案的有限片段）保留并标注 `known_limitations`。
  `templates/manifest.json` 记录了每件的来源、判定结果与官方基准数据。

## [2.48.0] - 2026-11-26

### Added

- **模板模式：`origami generate --template <id> [--copies N] [--rotate DEG] [--scale S]`**

  「按意图生成」的真正形态：**意图 = 选一件真实折痕图模板 + 给参数**。
  模板来自 origamisimulator.org 的真实作品（MIT，见 `templates/LICENSE`），
  经**对称变换**（旋转 + 阵列 + 缩放）生成新折痕图。

  **为什么是对称变换**：对称变换**保持折平性** —— 不改变每个内部顶点的 M/V 计数，
  也不改变折痕角的交替和（Kawasaki）与 M/V 差（Maekawa）。
  实测：真实 birdBase 做 1/2/3/4/6 份旋转阵列，判定全部全过（4/4 → 24/24）；
  真实 flat_crane 同样全过（42/42 → 252/252）。

- **`templates/` 模板库（11 件，319 KB）**：每件一个 `.fold` + `manifest.json`（含来源、
  判定结果、已知限制）+ `LICENSE`（站点 MIT 原文 —— MIT 再分发的硬条件）。
  模板经三道筛：① 77 个同名 SVG+FOLD 配对 ② M/V 计数与 SVG 红/蓝一致（21 件可信）
  ③ Kawasaki 与 Maekawa 全部通过（11 件）。
  **7/11 件在 copies=3 × rotate=120 下完全合格**；其余 4 件各有明确形态原因
  （曲面折痕 / 剪纸 / 无限图案的有限片段 / SVG 输出精度），已在 manifest 里逐件登记。

- **模板规范化管线**（`splitCreasesAtCrossings` → `balanceMountainValley` → `dedupeVertices`）：
  模板来自 SVG→FOLD 转换，而 **SVG 在折痕交汇处没有顶点标记** → 转换出的 FOLD 在那里
  是两条独立边相交（proper crossing），几何不完整。规范化后 **11/11 件交叉归零**，
  8/11 件折平性完全合格。

### Fixed

- **判据 B 的合法 assignment 集合**：此前只认 `B/M/V`，把 **F（平折）与 U（未指定）**
  误判成非法（FOLD 规范 f-u-gram 允许这两个值）。实测 flat_crane 的 12 个 `U` 被误报。
- **判据 F 的重复顶点判定口径统一**：SVG 侧与 FOLD 侧此前用不同精度（6 位 vs 4 位），
  浮点表示差异会被误报成重复顶点 → 两侧统一到 4 位。

### 已知限制

- **SVG 输出精度 0.01 单位**（`toFixed(2)`）会让相距极近的顶点粘连 → 少数模板的判据 F 报警。
  尝试把精度提到 4 位，**实测打挂了判据 E（SVG↔FOLD 匹配）**（匹配链对坐标精度敏感：
  `SVG_MATCH_TOLERANCE=0.05` / `TRANSFORM_RESIDUAL_TOLERANCE=0.5`）→ **已回滚**，
  该项作为已知限制登记，不为显示精度 destabilize 整条匹配链。
- 4 件模板在 copies=3 × rotate=120 下不是完全合格（曲面 / 剪纸 / 镶嵌片段 / 上述精度项），
  原因与实测数据见 `templates/manifest.json`。

## [2.47.7] - 2026-11-26

### Fixed

- **澄清并修正「Maekawa 只有 28% 通过」这一结论**（v2.47.6 曾把它记成未闭合缺口 —— **那是误判**）：
  Maekawa 实现**没有错**。实测对照（78 个作品）：

  | 语料类型 | Maekawa 通过率 |
  |---|---|
  | **有限作品**（边界是合法 B 边） | **71/79 = 89.9%** ✅ |
  | 无限图案的**有限片段**（边界是人造的） | 80/635 = **12.6%** ❌ |

  无限图案裁成有限片段时，边界折痕被人为换成 B，破坏了邻近顶点的 M/V 平衡
  → Maekawa（每个内部顶点 \|M−V\| = 2）必然不通过。**这是语料形态与定理前提不匹配，不是实现 bug。**

- **新增语料健康普查**（`docs/CORPUS-HEALTH.md`，随包发布）：
  77 个同名 SVG+FOLD 配对里，只有 **21 件**的 M/V 计数与 SVG 红/蓝一致 → **可作折痕图质量基准**；
  14 件 assignment 丢失折痕类型（全 `U`）；42 件 SVG 与 FOLD 不同源或有损。
  检查方法：**只比 M/V 不比 B** —— SVG 里一个矩形只算 1 个黑色元素，FOLD 展开成多条边，
  B 天然不等（`birdBase` FOLD B=4 vs SVG 黑=1 属正常）。我第一版把 B 纳入比较，
  **误判了 51 件语料「损坏」**。

### Added
- golden corpus 回归新增「语料健康」用例：断言可信子集非空且非全集，
  并分别刻画「丢失折痕类型」与「不同源/有损」两类不可信语料。

### 被否掉的假设（留档）
「Maekawa 对奇数度顶点的阈值应为 1（偶数度用 2）」—— 数据否掉：
顶点通过率 28.13% → **23.56%（更差）**，degree 3 从 31.2% 掉到 16.9%。阈值统一用 2 是对的。

## [2.47.6] - 2026-11-26

### Fixed

- **`origami kawasaki` 对真实作品系统性判错**（公开命令，影响真实用户）。
  根因：Kawasaki 的交替和用了**扇区角**（相邻折痕方向的几何夹角），
  而定理要的是**折痕角**（`edges_foldAngle` 的绝对值）—— 两者不是一回事。
  另外内部顶点选取包含了带 B（边界）边的顶点。
  以 78 个真实作品（`goods/origami-examples/`，MIT 许可）为基准：
  - 旧口径 `6698/15082`（44%）→ 新口径 `9483/10859`（**87.33%**）
  - `miura-ori` 0/132 → 130/130 · `langWedgeDoubleFaced` 0/262 → 262/262 ·
    `origamisimulator` 2018/2370 → 2370/2370 · `airplane` 0/5 → 5/5
  - **38 件真实作品变成「全过」**
- **Kawasaki 只查偶数价顶点**（定理的适用前提）：奇数条折痕的顶点其交替和不可能相消，
  奇数价顶点的折平性由 Maekawa 那一侧保证。加入后顶点通过率 82.69% → 87.33%。
  两个检查的关系因此是 **Kawasaki ⊆ Maekawa**（差集 = 奇数价顶点），不是「检查集相同」。
- **三处判定统一为一套实现**（此前有三套，口径不一，用户会看到互相矛盾的结论）：
  - `fold-analyzer.strictKawasaki()` / `analyzeMaekawa()` —— 统一到
    「折痕角 + 几何环绕顺序 + 排除 B 边顶点 + Kawasaki 只查偶数价」
  - `fold-analyzer.validateFlatFoldability()`（`origami analyze --all` 的 validation 块）
    —— 此前用扇区角且含边界顶点，**与 `origami kawasaki` 给出矛盾结论** → 已统一
  - `crease-pattern-2d.checkLocalFlatFoldability()`（`origami generate` 的判据 C）
    —— 此前自己实现了一套 → **改为委托 FoldAnalyzer**（单一真相源）
  实测一致性（同一份 crane 产物）：
  `origami kawasaki` 411/411 · `origami maekawa` 409/469 · `generate` 判据 C `Kawasaki 411/411 · Maekawa 409/469`

### Added
- `tests/unit/kawasaki-criterion.test.js`（10 例）：以真实作品为基准断言通过率、
  B 边顶点被排除、两个检查的集合关系（Kawasaki ⊆ Maekawa，差集 = 奇数价）、
  以及「用测试内独立实现复算」的反自证用例。

### 已知缺口（未闭合）
- **Maekawa 仍只有 28% 通过**（`4000/14222`）。真实作品 miura-ori 的 Kawasaki 130/130 ✅
  但 Maekawa 0/132 —— 其 3-valence 内部顶点的 M/V 分布使 `|M−V| = 1`。
  可能是「Maekawa 对 3-valence 的适用形式不同」或「有限片段 vs 无限图案的差异」。**未解决，单独查。**

## [2.47.5] - 2026-11-26

### Fixed

- **Valley 颜色对齐标准**：折痕图系统的 Valley 由 `#0000FF` 改为 **`#0066cc`**
  （QUALITY-STANDARDS v1.5 §9 原文：`| Valley | 蓝色 (#0066cc) | 短虚线 (2,2) | 谷折 |`）。
  改 5 处：`crease-pattern-generator-v3.js` 的 4 处（常量 / style / 图例）+ `svg-crease-parser.js` 的 1 处。
  代码里自称「官方标准」的注释已改为指向标准出处。
  （**包装刀模的 `dieline-svg-exporter.js` 是另一个子系统，颜色规则不同，未动。**）

- **顶点重复去重**（新增 `dedupeVertices()`，接在 normalize 之后、出 SVG/FOLD 之前）：
  生成器的 `idx(i,j)` 映射会让同一坐标被 push 两次 → 实测 crane 1500 顶点里 **15 组重复**、
  tiger **12 组**，SVG 侧出现重复圆点。去重后按坐标合并顶点并重映射 edges/faces 的下标。
  实测：crane 1500→1485、tiger 去重 6；**全部 pattern 重复坐标 = 0、越界边 = 0、assignment 长度 = 边数**。

- **earcut 从 3.x 降到 2.2.4（CJS）**：
  - earcut 3.x 是纯 ESM，Jest 不支持 `require(ESM)` → 生成器 `require('earcut').default`
    在 Jest 里抛 "Must use import to load ES Module" → 走 catch 分支 → **fallback 三角剖分路径在单测里从未执行**
    （测试环境 ≠ 生产环境）。降级后 Jest 与 Node 都能加载。
  - 顺带修好一个**原本就坏**的调用：生成器用的是**扁平坐标**（`boundaryCoords.push(coord[0], coord[1])`），
    那是 earcut **2.x** 的 API，而 3.x 期望嵌套数组 → 这条 fallback 从装上 3.x 起就是坏的。
    同时补上 earcut 2.x 的完整签名 `earcut(vertices, holeIndices, dimensions)`。
  - 新增 `tests/unit/earcut-in-jest.test.js`（2 例）断言 earcut 在 Jest 里真的能剖分。

### 已知缺口（仍未闭合）

- `crane` / `tiger` 的 **C 条（折平局部必要条件）** 仍不通过
  （crane: Kawasaki 30/469、Maekawa 409/469；tiger: Kawasaki 2/240）。
  去重把 crane 的 Kawasaki 从 29/469 提到 30/469 —— 改善极小，说明**问题在生成器的几何本身，
  不在顶点重复**。这 5 个生成器从未被验证过，需重新审视其几何构造。
- 共线重叠边（crane 28 段）未处理 —— 折痕图里连续同向折痕共线可能是合法的，故只报告不修。

## [2.47.4] - 2026-11-26

### Added

- **`origami generate` 命令：按意图生成折痕图**（`.fold` + `.svg` 成对产出）
  ```
  origami generate <star|crane|fish|miura|tiger|radial|modular|unit> [-o dir] [-f fold|svg|both] [-s seed] [-t thickness]
  ```
  仓库里 5 个折痕图生成器共 1130 行**一直零引用零覆盖**（36 个命令里没有任何入口），
  本版把它们接到 CLI 上，并在生成后自动跑一遍验证、逐条打印结果。

  新增 2841 行实现 + 41 个测试（719 总数）：
  - `src/utils/crease-pattern-2d.js`（800 行）—— 2D 线段相交检测。
    **既有 `selfintersection` 用的是 3D Möller，对 2D 折痕图恒输出
    "2D model — all faces coplanar, no 3D intersection possible"、Pairs checked: 0
    → 折痕线在 2D 上自交此前根本检测不了。** 本模块是新增能力，未改动 selfintersection 的既有行为。
  - `src/utils/crease-pattern-normalizer.js`（512 行）—— 种子化随机（确定性）、M/V 平衡、归一化
  - `src/utils/crease-pattern-factory.js` / `svg-crease-parser.js` / `xml-lite.js`
  - `tests/unit/generate-cmd.test.js`（36 例）+ `tests/unit/generate-cmd-golden-corpus.test.js`（5 例）

- **golden corpus 回归**：以本机 `goods/origami-examples/` 的 **77 对同名 SVG+FOLD**
  （100% 可配对）为基准，断言「可解析 + 字段自洽」，并对语料做 (size, mtime) 快照校验保证只读。

### Fixed

- `origami analyze` 的 description 写着 "Analyze a FOLD/SVG file"，但 SVG 实测报
  "SVG analysis not yet supported" → 改为与实现一致的措辞（**只改描述，未新增 SVG 支持**）。

### 验收判据 v2（大副两轮独立复核后定稿，硬门禁）

| 判据 | 状态 |
|---|---|
| A 产物成对 / B FOLD 合法 / D 2D 交叉 / E SVG↔FOLD / G 确定性 / H round-trip / J 参数校验 | ✅ 通过 |
| C 折平性的**局部必要条件**（Kawasaki + Maekawa） | ⚠️ **star / fish / miura / radial / modular 通过；crane / tiger / unit 不通过**（crane: Kawasaki 29/469、Maekawa 410/469） |
| F SVG well-formedness | ⚠️ **star / fish / miura / radial / modular 通过；crane / tiger 有重复顶点与共线重叠**（crane 15 组重复坐标） |

> ⚠️ C 与 F 不通过是**真实的能力缺口**，不是判据放宽：
> 这 5 个生成器从未被验证过，crane/tiger/unit 的几何本身不满足折平必要条件。
> 全局折平性是 NP-hard，不在验收范围 —— 判据措辞是「局部必要条件通过」，**不声称「能折平」**。

## [2.47.3] - 2026-11-26

### Fixed
- **canvas 从硬依赖改为可选依赖**（`dependencies` → `optionalDependencies`）。
  跨平台取证发现：canvas 3.2.3 的预编译只覆盖 linux-x64/arm64、darwin-x64/arm64、win32-x64，
  **win32-arm64 与 Alpine(musl) 会退回源码编译**。作为硬依赖时，那两类机器
  `npm install` 整个失败 → 36 个命令全部用不了；改成可选后安装成功，只有 `origami render` 降级。
  降级路径是**代码本来就有的**（10 处 `createCanvas()` 调用全部有 `if (!canvas) return null` 守卫，
  `commercial-renderer.js` 注释原文 *"If texture generation fails (e.g., no canvas), return null"*）。
- **CI 加 windows / macos 矩阵**：此前 CI 只跑 ubuntu，「跨平台可用」只是声称、从不验证。
  现在每次提交都在 3 个平台 `npm ci` + 跑单测，并加一步**显式验证 canvas 真能加载**
  （`npm ci` 成功 ≠ canvas 能加载）。

### Added
- `docs/CANVAS-PLATFORM.md`：canvas 跨平台取证报告（预编译矩阵 / 系统库自带证据 / 降级路径核对）。
- 新增 6 个单测（`tests/unit/canvas-optional-degradation.test.js`）锁住 canvas 缺失时的降级行为。

### 取证要点（详见 docs/CANVAS-PLATFORM.md）
- prebuild 全部是 `napi-v7` → 一个二进制跨 node 版本通用（N-API 向后兼容）
- prebuild **自带** cairo/pango/libpng/pixman 等库 → Linux 用户无需 apt 装系统依赖
- 唯一使用点：`src/utils/procedural-texture.js:63`（只服务 `origami render`）

## [2.47.2] - 2026-11-26

### Added
- **preset 本地缓存**（`src/utils/preset-cache.js` + `origami presets` 命令）
  - `origami presets sync`：把 27 个 preset 预取到 `~/.origami/presets/`（纯 HTTP，不需要浏览器）
  - `origami presets status`：列出哪些已缓存
  - `load --preset` / `screenshot --preset` **缓存优先**，未命中才回落到 `?demo=` 远程加载；
    远程加载成功后会顺手暖缓存（失败不影响主流程）
- 新增 12 个单元测试（`tests/unit/preset-cache.test.js`）

### Fixed
- **27 个 preset 全部依赖站点资源路径**（产品级脆弱点）。实测资源真实路径是 `/assets/<file>`，
  根路径 `/<file>` 返回 404。原先只要站点改动资源路径，27 个 preset 就全废。
- 发现并处理 **preset 不是同一类格式**：25 个 `.svg` + **2 个 `.fold`**（`box-pleat-tess` /
  `box-pleat-pyramid`）。缓存按扩展名分别校验（SVG 查 `<svg`，FOLD 查 JSON 且有几何字段）——
  因为站点在路径错时返回的 **HTML 错误页也是 HTTP 200**，不校验就会把错误页存成缓存、静默坏掉。

### 能力边界（写清楚，不夸大）
缓存只消除「preset 资源」这一层依赖，**不消除「模拟器前端」的依赖**：`launchBrowser()`
仍要访问 origamisimulator.org 加载网页应用。要「整站下线也能用」得把前端整个 vendor 进来（未做）。

## [2.47.1] - 2026-11-26

### Fixed
- **观测器判据 1 的分发通道**：原先只查 `registry.npmjs.org` 的 404→200。
  正式通道在 2026-11-26 改为 GitHub Release（npm 账号创建被 Cloudflare 人机验证挡住）后，
  这个判据会让 14 天窗口永远打不开。现在改为「npm registry **或** GitHub Release 任一成立」，
  并新增 `collectDistribution()`（公开仓库 releases 端点，无需认证）。
- `daily.jsonl` 新增 `distribution_tag` 字段。

> 为什么单独发一个 patch：v2.47.0 的 Release 附件是修复前的 tgz，与仓库内容对不上。
> 按本项目自己的标准（artifact 必须与仓库一致），补发版本而不是改 release 说明。

## [2.47.0] - 2026-11-26

> 说明：本仓库的变更记录在 2.43.0 之后中断，2.44 / 2.45 / 2.46 三个版本此前没有条目
> （2.45 新增 OBJ/MTL 导出，2.46 新增批量折纸命令与 GPU PBD 求解器）。
> 本条把「叙述与交付漂移」一次性收口。

### Fixed

- **版本号单一真相源**（新增 `src/version.js`）：`origami --version`、REST `/health`、
  MCP `serverInfo.version` 三处全部改为读 `package.json`。此前源码里有 3 处硬编码版本
  —— `src/index.js` 的 `0.2.0`、`src/api/server.js` 的 `2.32.0`、`src/mcp/server.js` 的
  `2.40.0` —— 与 `package.json` 的 `2.46.0` 全部不一致；文档里另有 4 处 `0.2.0`。
- **e2e 判据分诊**：`tests/e2e/screenshot.test.js` 原用 Playwright 的 test API 编写，
  却被 Jest 的 `testMatch` 收走，Playwright 直接抛错拒绝执行（该 suite 从未真正跑过）。
  按官方建议拆成两个目录：`tests/e2e/`（Jest 车道）与 `tests/playwright/`（Playwright 车道）。
- **6 处陈旧判据**：写死「恰好 8 个 preset」（实际 27）· 断言已改名的日文 preset
  `富士山`/`爆弾`（旧别名降级为 `LEGACY_PRESETS` 兼容映射，另补一条用例锁住）·
  `analyze --preset`（该命令从来只接受文件位置参数）· 三处写死版本字面量的断言。

### Added

- **网络类失败的信号**：`tests/helpers/network.js`（外网探针）+ `tests/helpers/cli.js`
  （只对网络类特征失败重试的调用器）。外网不可达时网络用例整组**显式 skip**
  （明确跳过，不是静默通过）；外网抖动时重试，但确定性失败一次都不重试 —— 不用重试掩盖真 bug。
- **`files` 白名单**：发布包从 215 文件 / 5.6 MB 降到 **71 文件 / 208.7 kB**（解包后 803.7 kB）。
  白名单按目录精确列出（`src/commands/`、`src/utils/`、`src/templates/`、`src/api/`、`src/mcp/`、
  `src/*.js`），**不整目录放行 `src/`** —— 整目录放行会把单测
  （`preset-constants.test.js` 的 `batch` 用例）在 `src/batch-output/` 生成的
  229.5 kB PNG 一起打进包，而 `.npmignore` 对已列入 `files` 的文件无效（npm 文档明说）。

### Changed

- **测试分三条车道**：`npm test`（660 单测）· `npm run test:e2e`（Jest e2e 20 例）·
  `npm run test:e2e:browser`（Playwright e2e 11 例）。
- **README 重写**：定位从「origamisimulator.org 的 CLI」改为「从 FOLD 到成品的折纸/纸艺
  工具链」，并补上负定义（不是网页版的替代品，不是图形编辑器）。
- **覆盖率改为实测**：语句 42.85%（3689/8608）· 分支 39.03% · 函数 53.33% · 行 42.24%。
  （此前仓库里唯一的覆盖率产物只有 4 个文件 / 21.3%，且未入库。）

### Removed

- 运行产物 `src/origami-screenshot.png` 与 `src/batch-output/` 不再入库（已进 `.gitignore`）。

## [2.43.0] - 2026-06-08

### Added

- **WebGL 3D Preview** — Interactive Three.js visualization
  - New file: `src/commands/fold-webgl.js` (300+ lines)
  - Browser-based 3D rendering with Three.js
  - Orbit controls: rotate (left-drag), pan (right-drag), zoom (scroll)
  - Mountain (red) / Valley (blue) / Boundary (green) color coding
  - Material colors from v2.0 format (`faces_color`)
  - Animation support with `--frames` and `--auto-fold`
  - Wireframe overlay toggle
  - Customizable canvas size and background
- **CLI Command**:
  - `origami webgl <file>` — Generate 3D preview
  - `origami webgl <file> -o preview.html` — Custom output
  - `origami webgl <file> --frames` — Include animation frames
  - `origami webgl <file> --auto-fold` — Auto-play animation

### Usage

```bash
# Basic 3D preview
origami webgl model.fold

# With animation
origami webgl model.fold --frames --auto-fold

# Custom size
origami webgl model.fold --width 1200 --height 800

# Wireframe mode
origami webgl model.fold --wireframe
```

### Features

- Three.js from CDN (no local dependency)
- Real-time rendering with 60fps
- Info panel with model stats
- Play/Pause animation controls
- Reset camera button

---

## [2.45.0] - 2026-06-08

### Added

- **OBJ/MTL Export** — High-fidelity 3D model export
  - New file: `src/utils/fold-obj.js` (300+ lines)
  - Wavefront OBJ format with vertex/face export
  - MTL material support with Kd/Ka/Ks/Ns
  - Faces color: `faces_color` → RGB values
  - Faces material: `faces_material` → named materials
  - Auto-triangulation of non-triangular faces
- **CLI Command**:
  - `origami obj <file>` — Export to OBJ
  - `origami obj <file> -o model.obj` — Custom output
  - `origami obj <file> --mtl materials.mtl` — Custom MTL
  - `origami obj <file> --no-mtl` — OBJ only
  - `origami obj <file> --separate-faces` — Per-face objects

### Usage

```bash
# Basic export
origami obj model.fold

# With materials
origami obj model.fold -o model.obj --mtl model.mtl

# No MTL file
origami obj model.fold --no-mtl
```

### Verification

```
$ origami obj test/merge/colored.fold
📦 OBJ written to: test/merge/colored.obj
🎨 MTL written to: test/merge/colored.mtl
   Materials: 1
   Vertices: 4
   Faces: 1
```

---

## [2.44.0] - 2026-06-08

### Added

- **FOLD v2.0 Format Support** — Extended format for advanced features
  - New file: `src/utils/fold-v2.js` (300+ lines)
  - Material properties: `faces_color`, `faces_material`, `faces_texture`
  - Physics properties: `edges_stiffness`, `faces_density`, `vertices_mass`
  - Animation: `animation_keyframes`, `animation_interpolation`
  - Extension namespace: `extensions` for custom metadata
- **CLI Commands** (4 new):
  - `origami v2detect <file>` — Detect format version
  - `origami v2validate <file>` — Validate v2.0 format
  - `origami v2upgrade <file> -o out.fold` — Upgrade to v2.0
  - `origami v2downgrade <file> -o out.fold` — Downgrade to v1.1

### Technical Details

- Backward compatible: works with v1.1, v1.2, and v2.0
- Auto-detection of format version
- Validation with detailed error/warning messages
- Upgrade/downgrade preserves data integrity

### Usage

```bash
# Detect format
origami v2detect model.fold

# Validate
origami v2validate model.fold

# Upgrade
origami v2upgrade v1.fold -o v2.fold

# Downgrade
origami v2downgrade v2.fold -o v1.fold
```

---

## [2.42.0] - 2026-06-08

### Added

- **3-Way FOLD Merge** — Complete version control workflow
  - New file: `src/utils/fold-merge.js` (350+ lines)
  - Three-way geometric alignment (Base, Ours, Theirs)
  - Conflict detection (opposite vertex movements)
  - Auto-merge for non-conflicting changes
  - CLI command: `origami merge <base> <ours> <theirs>`
  - Options: `--output`, `--json`, `--conflict-only`, `--tolerance`

### Technical Details

- Reuses spatial vertex matching from FoldDiff (v2.31)
- Direction similarity check using dot product
- Edge assignment merge logic (M/V/B)
- Face vertex mapping through vertex maps

### Usage

```bash
# Basic merge
origami merge base.fold ours.fold theirs.fold -o merged.fold

# Conflict report only
origami merge base.fold ours.fold theirs.fold --conflict-only

# JSON output for CI/CD
origami merge base.fold ours.fold theirs.fold --json --exit-code
```

### Related

- v2.31: FoldDiff (2-way comparison)
- v2.42: FoldMerge (3-way merge) ← NEW

---

## [2.41.0] - 2026-06-08

### Added

- **GPU PBD Solver** — WebGPU-accelerated Position-Based Dynamics simulation
  - New file: `src/utils/gpu-pbd-solver.js` (450+ lines)
  - Edge constraint compute shader (parallel processing)
  - Bend constraint compute shader (dihedral angle)
  - Fallback to CPU when WebGPU unavailable
- **CLI Integration** — `--gpu` flag for fold command
  - `origami fold <file> --solver spring-mass --gpu`
  - `origami fold <file> --solver spring-mass-cyclic --gpu`
  - Auto-detects WebGPU support and falls back gracefully

### Performance

- Expected: 10-50ms/frame (CPU) → <5ms/frame (GPU)
- Requires browser with WebGPU support (Chrome 113+, Edge 113+)

### Technical Details

- WebGPU Compute Shaders for parallel edge/bend constraints
- GPU buffer management: positions, rest lengths, edge indices
- Bind groups for shader input/output
- Async initialization with lazy device request

---

## [0.1.0] - 2026-04-16

### Added

- Initial project setup
- Basic CLI framework with Commander.js
- Browser automation with Playwright
- Basic commands:
  - `load` - Load preset models
  - `list` - List available presets
  - `screenshot` - Take screenshots
  - `simulate` - Run simulation
  - `view` - Switch view mode
  - `export` - Export models
  - `record` - Record videos
  - `analyze` - Analyze models
  - `batch` - Batch processing
  - `verify` - Verify file validity
  - `config` - Configuration
- OpenCLI adapter configuration
- Project documentation:
  - README.md
  - PROJECT.md
  - COMMAND-REFERENCE.md
  - ARCHITECTURE.md
  - CONTRIBUTING.md
  - LICENSE
  - TESTS.md

### Known Issues

- File upload (FOLD/SVG) not yet implemented
- Export functions not fully implemented
- Video recording not yet implemented
- Model analysis returns mock data

---

## [0.0.0] - 2026-04-16

### Added

- Project directory created
- npm initialization
- Basic dependencies installed

## [2.19.0] - 2026-06-05 — "fold-analyzer v2.0–v2.19 release"

This is the **fold-analyzer evolution release** — a complete rewrite of the FOLD file analysis engine, replacing the original browser-based v1.0 implementation with a fully local, offline-capable math engine. 19 sub-versions over a single day, 167 new unit tests, 13 new CLI subcommands/flags.

### Major: fold-analyzer v2.0 — Local Math Engine

#### v2.0 — Real origami mathematics
- Basic geometric counts and bounding box
- **Kawasaki's theorem** validation: alternating angles sum to 180°
- **Maekawa's theorem** validation: |M - V| = 2
- Flat-foldability pass/fail per vertex

#### v2.1 — Symmetry over-detection fix
- Strict mode + largest-independent-group filter
- Eliminates spurious 5/6/12-fold matches on small models

#### v2.2 — Robustness & performance
- T-junction detection (was stub)
- Centroid-relative reflective symmetry
- O(V+E) adjacency cache (was O(V*E) per validation)
- Dieline-aware basic analysis (no nonsensical genus)

#### v2.3 — Real layer analysis
- face_orders / 3D z-coord inference
- Spatial nesting via point-in-polygon

#### v2.4 — Strain estimation
- Cosine-based bending: `(1+cos(θ))/2`
- Per-edge detail + M/V filter

#### v2.5 — M/V bend-direction consistency
- Dihedral from face normals (Newell's method)
- Geometric vs declared foldAngle check

#### v2.6 — Self-intersection detection
- AABB pre-filter
- 3D segment-segment closest distance (Ericson §5.1.9)

#### v2.7 — Face normal consistency
- Divergence ratio: |Σ(area × normal)| / Σ(area)
- Complete self-intersection: vertex-inside, coplanar-overlap

#### v2.8 — Holes & boundary loops
- Boundary edge walking
- Shoelace area + classification
- **CRITICAL BUG FIX**: `qualityAnalysis.findDuplicateEdges()` was using `e.sort()` which mutated `this.edges` in place — fixed to `[...e].sort()`. v2.0–v2.7 affected; v2.8+ correct.

#### v2.9 — Fold order topological sequence
- `analyzeFoldOrder()` using max-of-adjacent-faces heuristic on layer data

### Major: Schema & Standardization (v2.10–v2.11)

#### v2.10 — JSON Schema
- `docs/fold-analyzer-schema.json` (draft 2020-12) for full output conformance
- `schemaVersion: "2.10"` field added
- M/V-Layer skip detection: flags `|layer(f1) - layer(f2)| > 1` as `structuralInconsistency`

#### v2.11 — JSON Schema Validator
- `ajv` dependency added (^8.x)
- `validateAgainstSchema()` method
- `--validate-output` CLI flag
- Strips `$schema` field (ajv v8 doesn't support draft 2020-12 meta-schema)

### Major: Deepened Physical Validation (v2.12, v2.14)

#### v2.12 — Strict Kawasaki + Alternating M/V
- `analyzeAlternatingMV()`: M/V must alternate around internal vertices
- `strictKawasaki(topN=10)`: ranks vertices by |evenSum - oddSum|
- **Formula fix during dev**: deviation = |evenSum - oddSum| (NOT |... - 180|, since Kawasaki requires EQUAL sums, both ≈ 180°)

#### v2.14 — Strict Maekawa
- `analyzeMaekawa(topN=10)`: formula `||M - V| - 2|`
- Per-vertex report: M, V, MV (signed), deviation

### Major: Output Modes (v2.13, v2.15–v2.18)

#### v2.13 — Summary Mode
- `summarize()` method: 9 compact fields, 97.4% smaller than `--json`
- `--summary` CLI flag

#### v2.15 — Complete Self-Intersection (Möller)
- `faceTriangles()` for fan-triangulation (handles polygons)
- `triangleTriangleIntersect3D()` (Möller 1997)
- `analyzeCompleteSelfIntersection()` method

#### v2.16 — Visualizer (HTML report)
- `toVisualReport()` method: self-contained HTML with embedded SVG
- M/V color coding, self-intersection highlights
- XSS-safe (HTML-escaped all user inputs)
- `--visualize <file>` CLI flag

#### v2.17 — BVH Acceleration (spatial index)
- `_buildBVH()` / `_queryBVH()` helpers
- `analyzeSelfIntersectionBVH()` method
- O(F log F) build + query vs O(F²) brute force
- `--bvh` CLI flag

#### v2.18 — CLI Refactor (subcommand aliases)
- `summary <file>` (alias for `analyze --summary`)
- `visualize <file>` (alias for `analyze --visualize`)

#### v2.19 — Validate Subcommand (CI/CD-friendly)
- `validate <file>` (alias for `analyze --validate-output`)
- CI/CD-friendly exit codes:
  - 0 = valid
  - 2 = validation failed
  - 3 = version mismatch
- `--json` flag for machine-readable output

### Test Coverage
- **fold-analyzer.test.js**: 9 tests (v2.0) → 176 tests (v2.19) — **+167 tests, +1856%**
- All versions unit-tested, real-file verified on hypar.fold

---

## [2.20.0] - 2026-06-07 — "fold-analyzer first-class CLI integration"

The v2.0–v2.19 fold-analyzer was a strong engine but its CLI surface was scattered: the main `analyze` command, plus three hand-rolled inline alias blocks for `summary`/`visualize`/`validate` in `src/index.js`, and four deep validators (v2.12 Strict Kawasaki, v2.14 Strict Maekawa, v2.15 Möller self-intersection, v2.12 Alternating M/V) that were only reachable via `analyze --all`.

This release makes fold-analyzer a first-class citizen of the CLI: every v2.x feature gets its own top-level subcommand, and a shared helper module removes ~110 lines of duplicated file-loading/error-handling code.

### Added

- **`src/commands/fold-helpers.js`** — shared `runWithFold(file, options, body)` wrapper. Centralizes file resolution, extension check (`.fold` only), JSON parse, `FoldAnalyzer` construction, and `--debug`-aware stack traces. Every fold subcommand now uses it.
- **4 new top-level deep-analysis commands** in `src/commands/fold-deep.js`:
  - `kawasaki <file>` — v2.12 Strict Kawasaki (ranks vertices by `|evenSum - oddSum|`, ±5° tolerance)
  - `maekawa <file>` — v2.14 Strict Maekawa (validates `|M-V| = 2`)
  - `selfintersection <file>` — v2.15 Complete Self-Intersection (Möller triangle-triangle)
  - `mvalternation <file>` — v2.12 Alternating M/V Pattern
  - Each supports `--json` for machine output, `--top <n>` (Kawasaki/Maekawa), `--debug`.
- **3 new subcommand modules** that replaced inline code in `src/index.js`:
  - `src/commands/fold-summary.js` (v2.13/v2.18)
  - `src/commands/fold-visualize.js` (v2.16/v2.18)
  - `src/commands/fold-validate.js` (v2.11/v2.19)
- **`tests/unit/fold-commands.test.js`** — 23 new unit tests covering all 7 new/refactored subcommands, using a fake-Commander pattern (no child_process, no Playwright, runs in <1s).

### Changed

- `src/index.js` shrunk by 110 lines (1116 → 1006). The 3 inline `summary`/`visualize`/`validate` blocks are now one-line `register*Command(program)` calls.
- All fold subcommands now share a single error-handling contract: missing file → `❌ File not found: <path>` and `process.exit(1)`; bad extension → `❌ Unsupported file format: <ext>`; malformed JSON → `❌ Failed to parse FOLD JSON: <msg>`. Behavior matches the old hand-rolled blocks but is now consistent and unit-tested.

### Test Coverage
- **fold-commands.test.js** (new): 23 tests in 0.3s — register, action, JSON output, error paths for all 7 commands
- **Full unit suite**: 15 suites, 450 tests pass in 1.9s
- Performance: 200-300ms for typical origami models

### Performance Characteristics
| Version | Complexity | Notes |
|---------|------------|-------|
| v2.6 self-intersection | O(F²) | Brute-force pair test |
| v2.15 complete self-intersection | O(F²) | Möller tri-tri |
| v2.17 BVH self-intersection | O(F log F) | BVH-accelerated |
| v2.13 summary | 9 fields | 97.4% smaller than full |

### CLI Subcommands (v2.18–v2.19 ergonomic layer)
- `origami analyze <file>` — full analysis (v2.0+)
- `origami summary <file>` — compact JSON (v2.13/v2.18)
- `origami visualize <file>` — HTML report (v2.16/v2.18)
- `origami validate <file>` — schema check, CI/CD exit codes (v2.11/v2.19)
- `origami load`/`list`/`screenshot`/`simulate`/`view`/`export`/`record`/`batch`/`verify`/`config`/`dieline`/`bind`/`render`/`template` (unchanged from 0.1.0)

### Dependencies Added
- `ajv` (^8.20.0) — JSON Schema validation (v2.11)

### Notes
- This release is the **fold-analyzer v2.0–v2.19 series** (a single day's evolution captured)
- For v2.0–v2.7 users, the v2.0 in-place mutation bug fix (`e.sort()` → `[...e].sort()`) is critical — see [docs/FOLD-ANALYZER.md](docs/FOLD-ANALYZER.md) "⚠️ Critical Bug Fix in v2.8"
- Schema version is "2.10" (frozen at v2.10); v2.11+ are additive-only and don't bump schema

### Verified On
- hypar.fold (3D origami, 96 vertices / 207 edges)
- miura-ori, waterbomb, cranes, etc. (origami-examples/FOLD/Origami/)
- Custom-crafted test cases (unit + integration)

---

## [2.21.0] - 2026-06-07 — "DXF/PDF export for manufacturing"

Closes the 'design → verify → manufacture' loop. The fold-analyzer already had complete geometric data and an SVG exporter; this release adds the two formats that actually drive laser cutters / CNC / print.

### Added
- `src/utils/dieline-dxf-exporter.js` — AutoCAD R12 ASCII DXF writer
  - 3 layers: CUT (green, solid), MOUNTAIN (red, dashed), VALLEY (blue, dashed)
  - `$INSUNITS=4` (millimeters) in header
  - LWPOLYLINE for face boundaries + LINE for open segments
  - Output ~12KB for hypar.fold
- `src/utils/dieline-pdf-exporter.js` — pdf-lib cut-pattern sheet (no new dep)
  - A4 default, auto-orients landscape when model is wider than tall
  - Same color/dash conventions as SVG exporter
  - Face fills at 50% gray
  - Bottom legend: Cut / Mountain / Valley
  - Output ~3.4KB for hypar.fold
- `dieline` command now accepts `-f dxf` and `-f pdf` (in both `parse` and `export` subcommands)

### Tests
- `tests/unit/dieline-exporters.test.js` — 19 unit tests (1.1s)

---

## [2.22.0] - 2026-06-07 — "VS Code extension"

A thin VS Code wrapper that integrates the fold-analyzer as a first-class editor experience.

### Added
- `vscode-origami/` — full VS Code extension (no build step, no TypeScript)
  - 6 commands (editor context menu + Command Palette):
    - `Origami: Analyze File` — full analyze --all report
    - `Origami: Visualize` — self-contained HTML in Webview panel
    - `Origami: Validate Output (Schema)` — ajv validation
    - `Origami: Summary (Compact JSON)` — compact JSON
    - `Origami: Strict Kawasaki` — v2.12
    - `Origami: Strict Maekawa` — v2.14
  - Settings: `origami.cliPath` (default `"origami"`), `origami.showOutputOnRun`
  - Activation: onLanguage:json + onCommand:origami.*
  - Visualize reuses a single WebviewPanel (reveal instead of recreate)

### Tests
- `tests/unit/vscode-origami.test.js` — 4 unit tests using `jest.mock('vscode')`

### Packaging
- `cd vscode-origami && vsce package` produces a `.vsix`

---

## [2.23.0] - 2026-06-07 — "batch-analyze + JUnit XML for CI/CD"

Bulk FOLD validation with CI-friendly output.

### Added
- `batch-analyze <inputs...>` — run fold-analyzer on many .fold files at once
  - Inputs: file list, comma-list, glob (`*.fold`, `models/**`), directory (recursive)
  - Actions: `--action analyze|summary|validate|kawasaki|maekawa` (default: `analyze`)
  - Per-file checks: `basic` + `<action>` + `schema` (skip any with `--no-basic` / `--no-schema`)
  - Optional JUnit XML output via `--junit <file>` for CI/CD
  - Exit codes: 0=pass, 1=check failure, 2=input error
- Inline glob walker + JUnit XML writer (no new deps)
- `src/commands/fold-batch.js` — 320 lines

### Tests
- `tests/unit/fold-batch.test.js` — 22 unit tests (1.9s)
  - expandInputs (file / glob / dir / dedup / non-existent)
  - toJUnitXML (header, counts, failures, escaping)
  - CHECKS registry (5 actions × 1 real run on hypar.fold)
  - CLI end-to-end (good path, bad path, exit codes)

---

## Test Coverage Summary (v2.0 → v2.23)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| **Total (without preset-constants)** | **495** | **18** | **+486 since v2.0** |

---

## [2.24.0] - 2026-06-07 — "STL export"

Last gap in the design→verify→manufacture pipeline. STL is the de-facto standard for 3D printing (Cura, PrusaSlicer) and CAM software.

### Added
- `src/utils/fold-stl-exporter.js` — Binary + ASCII STL writer (0 new deps)
  - Binary: 80-byte header + uint32 tri count + 50 bytes/triangle
  - ASCII:  human-readable "solid / facet / vertex" blocks
  - Smart 2D→3D extrusion: quad face → 2 top + 2 bottom + 4 sides × 2 = 12 triangles
  - True 3D passthrough: z≠0 coordinates used as-is
  - Inline fan triangulation (matches `faceTriangles()` in fold-analyzer)
  - Inline normal computation via right-hand-rule cross product
- `stl <file>` top-level command
  - `--ascii` ASCII format (default binary)
  - `--thickness <mm>` sheet thickness (default 1.0)
  - `--no-extrude` skip extrusion for 3D models
  - `--flip-normals` reverse all face normals
  - `--name <name>` custom header name
- `dieline` command extended: `-f stl` (parse + export), `--ascii`, `--thickness`
- `tests/unit/fold-stl.test.js` — 22 unit tests (1.4s)

### Verified On
- Synthetic 50×50mm square: 12 triangles, 684 bytes binary
- 3D tetrahedron: 4 triangles (1 per face), 0 extrusion
- `--thickness 3.5` → v1.z = +1.75 (half offset) ✓
- `--flip-normals` → normal (0,0,1) → (0,0,-1) ✓
- `dieline export -f stl --ascii` → valid ASCII STL ✓

### Test Coverage Summary (v2.0 → v2.24)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| **Total (without preset-constants)** | **517** | **19** | **+508 since v2.0** |

---

## [2.27.0] - 2026-06-07 — "Local real-time fold simulator"

Adds a pure-JS kinematic fold solver that runs the fold simulation locally — no Playwright, no browser, no network. The previous `simulate` command at src/index.js:289 launched a Chromium and drove origamisimulator.org's slider; this new `fold` command does the math in-process in < 5ms per frame.

### Added
- `src/utils/fold-simulator.js` — tree-based kinematic fold solver (rigid origami approximation)
  - Builds face adjacency graph → BFS spanning tree → rotates child faces around shared edges
  - Rodrigues' rotation formula + 4×4 matrix composition (no gl-matrix / no three.js)
  - M=+angle, V=-angle around edge axis; cyclic patterns get first-assignment-wins
- `fold <file>` top-level command (avoids name clash with browser-based `simulate`)
  - `--angle <deg>`, `--percent <0-1>`, `--frames N -o out.json`, `--animate out.html`
  - `--no-mountain-up` to flip M/V convention
- `src/commands/fold-simulate-anim.js` — self-contained HTML animation
  - SVG with isometric projection (z → vertical offset, no WebGL)
  - Slider + play/pause, 20 frames embedded as JSON, ~5KB output
- `tests/unit/fold-simulator.test.js` — 21 unit tests (1.1s)

### Performance
| Fixture | V×E×F | ms/frame |
|---------|-------|---------:|
| L-fold | 6×7×2  | < 1ms |
| TREE_3  | 7×10×3 | < 2ms |
| 20 frames in 100ms total (10× real-time at 30fps target) | | |

### Limitations
- For CYCLIC patterns (most dense origamis), this is an APPROXIMATION: the spanning tree ignores back-edges, so the result may not be physically consistent at the cycle. For TREE-LIKE patterns (waterbomb base, bird base, simple L-folds) it's exact.
- For RIGID-FOLDABLE patterns, results are visually accurate.
- For NON-RIGID patterns (those requiring stretching), results are approximate but useful for visualization.

### Test Coverage Summary (v2.0 → v2.27)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| **Total (without preset-constants)** | **538** | **20** | **+529 since v2.0** |

---

## [2.28.0] - 2026-06-08 — "Spring-mass / PBD solver"

Adds a Position-Based Dynamics (PBD) fold solver that handles cyclic patterns correctly. v2.27's tree-based kinematic solver was O(F) and deterministic but approximated cyclic patterns; v2.28 iteratively relaxes edge-length + bending constraints toward a consistent state.

### Added
- `src/utils/spring-mass-solver.js` — PBD solver (280 lines, 0 new deps)
  - Algorithm: bend-once + relax (apply full bending rotation once, then iterate edge constraints)
  - NOT per-iteration bending (that oscillates: rotate 90° every step → never converge)
- `fold <file> --solver spring-mass` flag (kinematic remains default for back-compat)
- `--edge-stiffness 0.3`, `--bending-stiffness 1.0`, `--iterations 100` options
- `tests/unit/spring-mass-solver.test.js` — 17 unit tests (0.3s)

### Bug fixed during dev
- Per-iteration bending oscillates → moved bending to one-shot pre-step
- Root face detection was too loose ("any root vertex" was true for both faces due to shared M-edge vertices) → changed to set-equality

### Limitations (documented in code)
- For CYCLIC patterns, v2.28 only folds edges incident to the root face. Edges between two non-root faces (cyclic inner edges) are skipped. Fully consistent cyclic fold is a v2.29+ goal.

### Test Coverage Summary (v2.0 → v2.28)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| **Total (without preset-constants)** | **555** | **21** | **+546 since v2.0** |

---

## [2.29.0] - 2026-06-08 — "Full cyclic PBD solver"

Fixes v2.28's documented cyclic limitation: v2.28's bend-once + relax only folded M-edges incident to the root face; v2.29's per-iteration dihedral constraint handles ALL M-edges, including inner-cyclic ones between two non-root faces, producing a physically-consistent solution for cyclic patterns.

### Added
- `cyclic: true` mode in `SpringMassSolver` (default: false for v2.28 compat)
- Per-iteration bend CONSTRAINT (replaces v2.28's one-shot bend)
  - Computes CURRENT dihedral via cross-product face normals + atan2
  - Applies rotation = (target - current) * stiffness per outer-face vert
- `cross()` and `projectPerp()` math helpers
- `--solver spring-mass-cyclic` CLI flag
- `tests/unit/cyclic-solver.test.js` — 6 unit tests (0.2s)

### Verified
- square-into-4-triangles fixture (5V, 8E, 4F, cyclic):
  - v2.28: V2/V3 partial folds only. Inner-cyclic M-edges skipped.
  - v2.29: V2/V3 fully folded to z=±5.5. ALL 4 M-edges active.

### Performance
< 5ms for 200 iterations on 5V/8E/4F.

### Test Coverage Summary (v2.0 → v2.29)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| v2.29   |   310 |      9 | +6 cyclic-solver.test.js |
| **Total (without preset-constants)** | **561** | **22** | **+552 since v2.0** |

---

## [2.31.0] - 2026-06-08 — "FOLD file diff"

Adds structural + spatial diff between two FOLD files. Useful for version control, code review, and tracking iterative design changes.

### Added
- `src/utils/fold-diff.js` — diff engine (340 lines, 0 new deps)
  - Match vertices by spatial proximity (closest-unmatched B within tolerance)
  - Match edges by (mapped-A, mapped-B) vertex pair
  - Match faces by translated vertex-set signature
  - Diff metadata fields
- `src/commands/fold-diff.js` — `diff <old> <new>` CLI (80 lines)
- 3 output modes: text (default), JSON, HTML (color-coded)
- `tests/unit/fold-diff.test.js` — 19 unit tests (1.3s)

### Two separate thresholds (split during dev to fix test fixture conflict)
- `vertexTolerance` (default 1e-3 mm): matching threshold — max distance to consider two vertices "the same"
- `moveThreshold` (default 0): reporting threshold — matched vertices with distance > this are reported as "moved"

### CLI
- `origami diff <old> <new>` — text
- `origami diff <old> <new> --json` — JSON
- `origami diff <old> <new> --html out.html` — HTML
- `origami diff <old> <new> --exact` — match by index (no spatial)
- `origami diff <old> <new> --tolerance 0.5` — match within 0.5 mm
- `origami diff <old> <new> --move-threshold 1` — report moves > 1 mm
- `origami diff <old> <new> --exit-code` — 0=no changes, 1=changes (for CI/CD)

### Test Coverage Summary (v2.0 → v2.31)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| v2.29   |   310 |      9 | +6 cyclic-solver.test.js |
| v2.31   |   329 |     10 | +19 fold-diff.test.js |
| **Total (without preset-constants)** | **580** | **23** | **+571 since v2.0** |
---

## [2.32.0] - 2026-06-08 — "REST API service"

Adds a pure-Node HTTP server that exposes every origami CLI command as a JSON-in/JSON-out REST endpoint. Zero new dependencies (uses built-in `http` + `child_process`).

### Architecture
Server is a thin shell — each request is dispatched by spawning the existing CLI as a subprocess and capturing stdout/stderr/exit. This means every endpoint behaves identically to its CLI counterpart, with no code duplication.

### Endpoints (POST /api/v1/{command})
- `analyze`, `summary`, `visualize`, `kawasaki`, `maekawa`, `selfintersection`, `mvalternation`, `validate`
- `stl` — STL export (returns file path)
- `fold` — fold simulator (solver option: kinematic/spring-mass/spring-mass-cyclic)
- `diff` — requires `foldA` + `foldB` in body
- `batch-analyze` — requires `inputs` array (paths or FOLD objects)

### Plus
- `GET /health` — version + uptime + request count
- `GET /` — HTML API docs
- `GET /api/v1/files/:name` — download generated file (path-traversal blocked)
- `OPTIONS /api/v1/*` — CORS preflight

### CLI
- `origami serve` → 127.0.0.1:3000
- `origami serve --port 8080`
- `origami serve --host 0.0.0.0`

### Test Coverage Summary (v2.0 → v2.32)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| v2.29   |   310 |      9 | +6 cyclic-solver.test.js |
| v2.31   |   329 |     10 | +19 fold-diff.test.js |
| v2.32   |   347 |     11 | +18 api-server.test.js |
| **Total (without preset-constants)** | **598** | **24** | **+589 since v2.0** |
---

## [2.36.0] - 2026-06-08 — "WebSocket real-time fold animation"

Adds a WebSocket endpoint that streams fold simulation frames in real-time to a connected client. Zero new dependencies — uses Node's built-in `http.upgrade` event + a hand-rolled minimal WebSocket protocol implementation.

### Protocol
1. Client opens WebSocket to `GET /api/v1/ws/fold`
2. Server sends `101 Switching Protocols`
3. Client sends first text frame: `{"fold": {...}, "options": {...}}`
4. Server streams frames: `ack` → N × `frame` → `done` (or `error`)
5. Either side closes to terminate

### Browser client
`/demo` (v2.36) serves a self-contained HTML+JS+SVG client that connects to the WebSocket, picks a solver, and animates the fold. No build step.

### Test Coverage Summary (v2.0 → v2.36)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| v2.29   |   310 |      9 | +6 cyclic-solver.test.js |
| v2.31   |   329 |     10 | +19 fold-diff.test.js |
| v2.32   |   347 |     11 | +18 api-server.test.js |
| v2.36   |   361 |     12 | +14 ws-fold.test.js |
| **Total (without preset-constants)** | **612** | **25** | **+603 since v2.0** |
---

## [2.40.0] - 2026-06-08 — "MCP tool exposure"

Exposes origami commands as MCP tools so AI assistants (Claude, etc.) can call them directly. Communication: JSON-RPC 2.0 over stdio.

### 10 tools
- `analyze_fold` — full FOLD analysis
- `summarize_fold` — compact summary (9 fields)
- `kawasaki_check` — v2.12 Strict Kawasaki
- `maekawa_check` — v2.14 Strict Maekawa
- `fold_simulate` — fold simulator (3 solvers)
- `diff_folds` — compare two FOLD files
- `stl_export` — STL export
- `validate_fold` — ajv schema validation
- `selfintersection_check` — v2.15 Möller
- `mvalternation_check` — v2.12 Alternating M/V

### For Claude Code / Claude Desktop integration
```json
{
  "mcpServers": {
    "origami": { "command": "origami", "args": ["mcp"] }
  }
}
```

### Test Coverage Summary (v2.0 → v2.40)

| Version | Tests | Suites | Notable |
|---------|------:|-------:|---------|
| v2.0    |     9 |      1 | fold-analyzer.test.js initial |
| v2.19   |   176 |      1 | +167 tests across v2.1-v2.19 |
| v2.20   |   199 |      2 | +23 fold-commands.test.js |
| v2.21   |   218 |      3 | +19 dieline-exporters.test.js |
| v2.22   |   222 |      4 | +4 vscode-origami.test.js |
| v2.23   |   244 |      5 | +22 fold-batch.test.js |
| v2.24   |   266 |      6 | +22 fold-stl.test.js |
| v2.27   |   287 |      7 | +21 fold-simulator.test.js |
| v2.28   |   304 |      8 | +17 spring-mass-solver.test.js |
| v2.29   |   310 |      9 | +6 cyclic-solver.test.js |
| v2.31   |   329 |     10 | +19 fold-diff.test.js |
| v2.32   |   347 |     11 | +18 api-server.test.js |
| v2.36   |   361 |     12 | +14 ws-fold.test.js |
| v2.40   |   379 |     13 | +18 mcp-server.test.js |
| **Total (without preset-constants)** | **630** | **26** | **+621 since v2.0** |
