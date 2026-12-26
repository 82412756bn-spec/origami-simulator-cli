---
date: 2026-12-18
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/GRADIENT0-RESULTS-2026-12-18.md
status: reference
---

# 梯度 0 · 清账 — 执行结果（2026-12-18）

依据：`origami-vision-decision-2026-12-18.md` §4 梯度 0（4 项）

## ① 发布 v2.71.1 — ✅ DONE

- push `27bf957..0ed73c6` → origin/master；tag **v2.71.1** 已推
- GitHub Release **487143421**：https://github.com/82412756bn-spec/origami-simulator-cli/releases/tag/v2.71.1
- 附件 `origami-simulator-cli-2.71.1.tgz` **479,901 B**
- 覆盖 2.69–2.71.1（likeness → intent → `?model=` 修复）
- 验证：`npx --yes github:82412756bn-spec/origami-simulator-cli --version` → **2.71.1** ✅
- 所以：本地=远端 master=0ed73c6；已发布最新 v2.71.1（之前 2.69/2.70/2.71.0 未单独 Release，一起进本条）

## ② review-ledger record + stale_watchdog — ⚠️ BLOCKED（网关口径）

- `gate_done.py --record` dry-run → **拒绝**：「窗口内没有新鲜的 firstmate 判定行（≤30 分钟、已按身份过滤）」
- 需要：重新请大副出一份 ≤30 分钟的新鲜判定 → 再 `--record`
- 现状：review-ledger 已有 `2026-12-17T09:55:43`（firstmate, rid 6169b3457ad9）——但不是刚才的窗口
- `state/dm.txt`：`stale_watchdog calls_since=173 / edits_since=40（阈值 15）`（比 12-16 的 1229/146 已降）；
  另有 `crew_overdue ×7`（最久 2109 分钟）

## ③ faces 校验脚本 — ✅ 跑出数字（D2 债确认）

判别口径：`faces_vertices` 的每条相邻边（首尾闭合）必须出现在 `edges_vertices`（无序对）里。

- **templates 20/20 全部 BAD**（每条 face 有未登记边）：
  - flat_crane 64V/133E/**118F** → missing **118**
  - birdBase 12V/20E/16F → missing 19
  - miura-ori 182V/315E/232F → missing 245
  - flappingBird 23V/32E/27F → missing 36
  - simpleVertex 9V/7E/5F → missing 5；…（其余见第 ③ 步日志）
- **builtin 8 个生成器**（generate <pattern> 实产检查）：
  - ✅ OK：crane 13/24/8、miura 54/93/40、modular 21/30/10、radial 31/60/30、star 41/80/40、unit 4/6/3
  - ❌ BAD：**fish 13/16/2 (missing 2)**、**tiger 13/16/2 (missing 2)**

→ D2 结论：**不是个别，是模板库 20/20 全有面-边不一致 + 2 个内置生成器**。

## ④ 文档写死（待办）

- 需在 repo 文档中写：**本地 FoldSimulator 不作验收**；必要条件（Kawasaki/Maekawa）≠ 验收（rubric 才算）。
- 候选位置：`docs/` 新增 `VERIFICATION.md` 或写入 README「限制」；待做后一起 commit（需版本号提升）。

## 下一步（本轮之后）

- ② 需先请大副出一份新鲜判定（≤30 分钟）再 `gate_done --record` → 清 watchdog → 再跑 `--stats`
- ③ 的 D2 修复方案：给 templates 补 `edges_vertices`（或重建面）——需改 20 个文件 + 重跑测试
- ④ 写文档

## ③-bis D2 修复尝试：face 相邻重复顶点去重（2026-12-18 继续）

- 发现 missing 的绝大部分来源是 `faces_vertices` 里有**连续重复顶点**（如 flat_crane 的 face 里有 `[0,0,2,13,…]` 会出现 `0-0` 这种自回边）。
- 先试「去重相邻重复顶点（含首尾闭合）」后重算 missing：
  - 变为 0 的：flat_crane（118→0）、curvedcrease2（78→0）、simpleVertex（5→0）、waterbombBase（4→0）、squareBase（5→0）、squaretwistManyAngles（193→0）、cubeunwrapping（18→0） 等 6 个
  - 仍 >0 的 **14 个**：Improvisation-62 624、scale 625、triPerfTess 217、Treble_Clef 68、wavy_pleats 50、miura-ori 13、flappingBird 9、pinwheelBase 4、birdBase 3、brochurefold 2、mapfold 2、openSinkBase 1 …
  - 另有 degenerate(<3 顶点) 的 face：Improvisation-62 24、scale 18、triPerfTess 92、curvedcrease2 20 等
- 结论：**去重只清掉一部分；剩下的是真·faces↔edges 不一致**（face 的边真的不在 edges 里）。→ D2 修复 = 单独任务（需要重建 faces 或补边 + 定 assignment），不是梯度 0 一次能做完的。

## ③-ter D2 第二轮尝试（2026-12-18）：half-edge 重建 faces

- 对 14 个仍 bad 的模板试「按 edges 做 half-edge 枚举重建 faces」：
  - 可干净重建（面积=bbox）：birdBase→5 面、flappingBird→8 面、miura-ori→134 面、pinwheelBase→5 面
  - 不可：Improvisation-62（700V/676E 只枚举 26 面，面积 361k ≈ bbox）、scale、wavy_pleats、triPerfTess —— 几何碎/非平面
- builtin fish / tiger：missing 全是 **[0,2] 对角线**，且 faces 只有 2 个三角（【只覆盖半张纸】）→ 不只是补边，是生成器 faces 本身残缺。
- 结论：**D2 不能一刀切修**（逐模板 / 逐生成器），归 T-075 单独立项。

## ④ 文档 — 已完成（docs/VERIFICATION-BOUNDARIES.md + README link，v2.71.2 / commit 7098264，pushed master）
