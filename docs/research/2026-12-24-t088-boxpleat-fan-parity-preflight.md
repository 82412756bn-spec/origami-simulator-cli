---
date: 2026-12-24
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/t088-boxpleat-fan-parity-preflight.md
status: reference
---

# T-088 preflight — BoxPleating Studio 移植：fan parity 归零

> §0 前置 phase（preflight）。本文件是 **T-088** 的证据来源，不替代 spec。
> Spec 落在主项目 `~/文档/origami-simulator-cli/docs/BOXPLEAT-PORT-PLAN.md`
> （§0 引用本文档路径）。
> 依据：用户级 `AGENTS.md` R14（preflight 是 §0，不是 spec 替代）。

日期：2026-12-24
执行：Jev（agent）｜复核归属：门禁 L1（真跑 + 数字判据核对），独立复核待大副

---

## 1. 知己知彼（7 特征 #1）

BP Studio 源码在 `/tmp/bps`（上游 `bp-studio/box-pleating-studio` v0.8.8, MIT），
**未入库**。两侧关键文件：

| 侧 | 文件 | 作用 |
|---|---|---|
| BP | `src/core/design/layout/generators/generalConfigGeneratorContext.ts` | config 生成（`_applyPlan` / `_makeRelayedJoin`） |
| BP | `src/core/design/layout/pattern/gadget.ts` | `Gadget` 构造 + `$getConnectionSlack` 碰撞循环 |
| BP | `src/core/design/layout/pattern/positioners/positioningContext.ts` | `_setupSlackForOverlap`（obstacles / companions） |
| BP | `src/core/design/layout/generators/spanBound.ts` | `createSpanBounds` / `checkSpanBounds` 剪枝 |
| BP | `src/core/design/layout/joiner/joiner.ts` | `Joiner` 候选（g1 / g2） |
| BP | `src/core/design/layout/junction/junction.ts` | `createJunction` 有效性判定 |
| JS | `src/boxpleat/bp/{gadget,configuration,spanBound,joiner,junction}.js` | 对应移植 |
| JS | `src/boxpleat/bp/path.js` | `pathsOverlap`（BP 的 `Overlap.$test` 替代品） |

**冲突表（本次真踩到的）**：

| BP 语义 | JS 侧当时的状态 | 后果 |
|---|---|---|
| `Gadget` 构造器把 gadget 级 offset 下发给每个 piece | 只存 `this.offset`，**未下发** | piece 轮廓整体缺一段平移 |
| `getRegions(device)` = gadget 轮廓 **+ addOn 轮廓** | 只取 `device.$gadgets` | 碰撞区域不完整 |
| `Overlap.$test` 判**面积**重叠（边界接触不算） | `pathsOverlap(..., {edgeContact: true})` 把边界接触算成重叠 | 合法配置被误杀 |
| `createJunction` 产出 `InvalidJunction` | 有 `invalidJunction.js`，但 JS 的 `ValidJunction.$valid` 硬编码 `true` | 无效 junction 未被拒（F15） |

## 2. 考古探查（#2）

- 本仓库 BP 移植史：`git log --oneline` → v2.98.0 起逐层移植，
  P0→P4 + B 层（B1 validity / B2 surface / B3 quadrant / B4 trace-input），
  最近 `77888ef`（v2.128.1，Repository `$toOrientedJSON` 归一化）。
- 里程碑里记的「F02 3-vs-1 枚举缺口」与「50% parity」：
  **均已证伪**。前者是坏测量 + 顺序敏感性的表象；后者测的是坏的仪器（见 #3）。
- `v2.100.0`（`8943506`）引入 `edgeContact: true` 时，同时改了恐龙
  4-junction 布局与两组测试期望 —— 该选项当时**掩盖**了 gadget offset 错位，
  使真实 parity 停在低位而无人察觉（同口径 30.4%）。

## 3. 摸石头过河（#3）

按 R15「5 颗石头」压缩版执行（本次为短真任务：读脚本 + 跑 + 落 + 同步）：

| 石头 | 动作 | 结果 |
|---|---|---|
| 1 读 | 读两侧 `generalConfigGeneratorContext.ts` / `generalContext.js` | plan 枚举序列逐条一致 → 不是枚举缺口 |
| 2 评 | 评估 plan / device / pattern 三层依赖 | 排除 7 个假设（见 #7） |
| 3 跑 | 跑两侧探针（BP `__DBG` / JS monkey-patch）逐层对照 | 收敛到 `checkSpanBounds` 剪枝差异 |
| 4 落 | 落修复到主项目仓库 | v2.129.0 + v2.129.1 两个 commit |
| 5 同步 | 更新 CHANGELOG / version / 新增回归测试 / 推 origin | 已推 `de9c6b5` |

## 4. 三思后行（#4）

- **真要做？** —— 是。里程碑记的「F02 3-vs-1」已证伪，但 parity 只有 30.4%（同口径，见 §8），
  说明移植在真实几何上仍与 BP 有系统性偏差。
- **最坏？** —— 误判「修好了」而实际只是换了坏仪器。**对策**：
  修仪器（`normLine`）与修被测对象（offset）**分开验证**，
  且回归判据必须包含**可证伪的负例**（修复前全红）。
- **跟谁冲突？** —— v2.100.0 的恐龙用例期望值（`edgeContact` 是为其引入）。
  **实测不冲突**：移除该选项后恐龙用例仍全绿，且 M/V 分配从 93/80 变为
  100/90（更接近 BP 的 87/86）。

## 5. 找关联查资料（#5）

| 资源 | 用途 |
|---|---|
| BP `src/core/design/layout/pattern/gadget.ts` | gadget offset 下发 + 碰撞循环 |
| BP `src/core/design/layout/pattern/positioners/positioningContext.ts` | `getRegions` 语义（gadgets + addOns） |
| BP `src/core/design/layout/generators/spanBound.ts` | 剪枝链构造 |
| BP `src/core/math/sweepLine/clip/overlap.ts` | `Overlap.$test` = 面积重叠语义 |
| BP `test/parity_fans.ts` | 23 fan corpus + `describeFan` |
| 上游 `bp-studio/box-pleating-studio` v0.8.8 | 全部对照基准（MIT） |

## 6. 先模仿再超越（#6）

已有实现 ≥2：`src/boxpleat/bp/joiner.js`（BP `joiner.ts` 逐行移植）、
`src/boxpleat/bp/spanBound.js`（BP `spanBound.ts` 逐行移植）。
**本次不造新东西**：全部修复都是「让 JS 侧与已有 BP 忠实移植对齐」，
没有新算法、没有新抽象。

## 7. 盘点并整合资源（#7）

- 内部盘点：23 fan × 96 变换 = 2208 例 corpus 已存在于 BP oracle。
- 外部检索：BP 上游源码（MIT）。
- 成功 ≥2：`twoFlap.spec.ts` / `oracle_relayedjoin.ts` 等既有 oracle。
- **失败 ≥1**：本任务自身的失败即最佳反例 ——
  **测量仪器坏了**（两侧 `normLine` 同错 → 全 NaN → 2208 条 sweep 退化为
  只比计数，却报告「~50% parity」）。这条失败写进 postmortem。

## 8. 判据（真跑，数字）

| 判据 | 修前 | 修后 |
|---|---|---|
| fan parity（2208 例，count + 几何，排序无关；**同口径**：v2.128.1 + 入库 harness + BP golden） | **30.4%（672/2208）** | **100%（2208/2208）** |
| **B. 组内 24 置换全部匹配 BP 的组数**（JS，92 组；同口径） | **12/92**（12 全过 + 64 部分过 6/24 + 16 全败） | **92/92**（= BP 基准） |
| 每 fan 满分 | 3/23 | **23/23** |
| `jest --testPathIgnorePatterns e2e` | — | **1046/1046 通过**（90 suites） |
| `tests/e2e/commands.test.js` | 1 失败（网络） | **不作判据**（失败数随外网波动，见下） |
| 收工门禁 `gate_done.py` | — | **PASS exit 0**（L1） |

> **e2e 为何不作判据**（2026-12-24 大副二轮复核后修正，firstmate R3）：
>
> 早先记录「修复前后同样 1 个失败，逐字相同」是**测量巧合**，不是稳定事实。
> 同一份代码在相邻两个时段实测：修前基线 **7 failed**、修后 **4 failed**，
> 全部是 60s 级超时，失败项全部落在 `describeNetwork` 组
> （`load --preset` / screenshot，需访问 `origamisimulator.org`）。
> ⇒ **失败数由外网可用性决定，与代码无关**，不能用作本次改动的判据。
>
> **本次改动的有效判据**（全部离线、可复跑）：
> - fan parity 2208/2208（count + 几何 + structures）
> - 置换不变性 92/92
> - `npx jest --testPathIgnorePatterns "tests/e2e"` 全绿
> - 两个新增回归测试在修复前全红、修复后全绿

> **作废声明（2026-12-24 大副二轮复核）**：以下修前数字**全部出自退化仪器（几何全 NaN 的比较器）或旧 harness 口径，**一律作废，不得作基准**：

| 数字 | 出处 | 为什么作废 |
|---|---|---|
| 1056/2208 = 47.8% | 早期 parity 报告 | 旧 harness（未按 stretch 分组，多算 junction） |
| 1824/2208 = 82.6% | commit `5cd256f` message | 旧 harness 口径 + 部分修复后 |
| 12/92 | 早期置换不变性 | 未修 `normLine`，几何全 NaN 的退化比较器 |
| 3/23 fan 满分 | 早期判据表 | 同上（退化仪器） |

**统一替代口径**：修前 = **30.4%（672/2208）**，即「v2.128.1 代码 + 入库 harness + BP 派生的 golden」，92 组中 **12 组全过 / 64 组 6-24 部分过 / 16 组全败**，修前置换不变 = **12/92**。修后 = **100%（2208/2208）**，置换不变 **92/92**。

> **commit message 内的旧数字不可改**（历史不可变），引用时须以本声明为准。

## 9. 落点与产物

- 修复 commit（主项目仓库，已推 origin/master）：
  - `5cd256f` v2.129.0 gadget offset 下发给 piece + slack 碰撞区域含 addOn
  - `de9c6b5` v2.129.1 `hasOverlappingDevices` 的 edgeContact 与 BP 语义不符
- 本次新增（未提交，待 rayna 过目后提交）：
  - `tests/parity/fanParity.js` — corpus + JS 侧驱动（含 `normLine` 修正 + `describeFan` 移植）
  - `tests/parity/golden.txt` — BP 派生的 2208 行期望值
  - `tests/parity/README.md` — 再生步骤 + ILine 陷阱警告
  - `tests/unit/boxpleat-bp-fan-parity.test.js` — 回归测试
- Spec §0 引用：`~/文档/origami-simulator-cli/docs/BOXPLEAT-PORT-PLAN.md`
