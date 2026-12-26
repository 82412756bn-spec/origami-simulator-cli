---
date: 2026-12-18
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/origami-vision-decision-2026-12-18.md
status: reference
---

# 折纸生成器 · Vision 判定 & 攻坚排险（船长决定）

日期：2026-12-18（Jev / 船长）
依据：历史会话 + git log（117 commits）+ task-ledger + 12-10 证伪窗 + T-066 盲测 v1–v6 + 技术与复盘（`ORIGAMI...` 见文末）

## 0. 判定所依据的事实（可复核）

- 仓库 `~/文档/origami-simulator-cli`：117 commits，本地 HEAD `0ed73c6`（v2.71.1，未 push），远端 master `27bf957`（v2.68.0）；41 suites / 812 tests。
- **14 天证伪窗（11-26→12-10）结论 = 「信息不足」**：13 个采集日 issues/forks/stars/PR/nonowner 变化全 0（stars 1 为本人）；三条判据 ①③ 结构性锁死，② 不成立。
- 12-15 rayna 定 **A（转包装线）**；12-15~16 A 落地：5 盒型真实化、`template deliver`、3D 折起 mockup、showcase、元数据；12-16 定「包装线暂缓」（无真实客户，T-070）。
- **T-066（视频/步骤图→折痕图）盲测 v1–v6 全败**：v6 判据 49/49 全过，但官方 simulator 60% 是弯折条带，rubric 0/6 → 12-17 `blocked`。
- 关键老账：Kawasaki 口径错（11-26 修，44%→87%）；D5 语料证伪（12-04）；本地折叠求解器 ≠ 官方 simulator（12-16 实测）；`likeness` 剪影代理误判（tiger 0.80 PASS、flat_crane 0.417 FAIL）。
- 外部信号：0（无客户、无 issue、无外部调用）。

## 1. Vision 判定（一句话）

**把 `origami-simulator-cli` 定位为：FOLD-native 的「折纸 / 包装结构 · 本地验证 + 交付」引擎 —— 输入意图/模板/刀模 → 几何判据 → 标准文件（.fold/.svg/.dxf/.pdf）→ 可交付的预览/渲染/视频；CLI·CI·agent 可调用，可复核、可复跑。**

**不是**（明确否决）：
- ❌ **AI 折纸设计器**（T-066 盲测 v1–v6 证明目前没有 box-pleat 设计能力）
- ❌ **折纸内容平台**（0 外部需求信号，12-10 结论「信息不足」不是「有需求」）
- ❌ **量产刀模厂**（5 盒型只是几何近似，未经压痕/压切验证）

### 生态位
在 Origami Simulator / ORIPA / Oriedita 这些 **GUI 之下**的那层——**批处理/CI/agent 通道**（11-25 对比结论）；以及包装线的 **量化交付物**（dieline SVG/DXF/PDF + 3D mockup + preview）。

## 2. 方向裁决（资源分配）

| 线 | 裁决 | 理由 |
|---|---|---|
| **包装线（模板→dieline→3D→交付）** | **主攻**（但先要真实客户/样例才投工） | 唯一有明确定义付费场景的方向；资产已齐（5 盒型/ deliver/ mockup） |
| 折纸 generate/deliver/analyze 工具链 | **保留、不新投** | 已有资产（39 命令/判据/交付），不要删；有需求再扩 |
| **T-066 视频/步骤图→CP** | **冻结（blocked）** | 缺设计能力 + 缺需求证据；再投 = 为假设用户建流程 |
| 渠道 | **只做能被验证的**（1 个真实客户/样例） | 12-10 的教训：没有分发面就会再测出 0 |

## 3. 攻坚排险（Top 6 风险，按杀伤排序）

| # | 风险 | 现状证据 | 排险动作（可判） |
|---|---|---|---|
| R1 | **版本没闭环** | 本地 `0ed73c6`（v2.71.1）领先远端 `27bf957`；v2.68.0 之后无 Release | push + tag v2.71.1 + Release + tgz；判据：`ls-remote master == HEAD` ∧ `npx --version == 2.71.1` |
| R2 | **验收判据不可信** | 「必要条件过」≠「像」；`likeness` 误判；rubric 仅 Jev(VLM) 非独立 | 写死：验收 = rubric（人/独立）+ 官方 simulator 截图；`likeness` 降为前置筛查；禁说「verified」 |
| R3 | **数据债：faces 不一致 / 本地 fold ≠ 官方** | tiger/flat_crane/dinosaur faces 缺边；`OFFICIAL-STUDY §9` 官方 60% 鸟形 vs 本地皱纸 | 一份校验脚本：所有 templates/generator 产物 `faces_vertices` ↔ `edges` 一致；本地 fold 只作显示、不作验收 |
| R4 | **需求证据 = 0** | 12-10 结论「信息不足」；stars 1；0 issue | 开 **包装线 14 天窗**（同 12-10 口径）：要 ≥1 个真实样例/客户才算过；否则停 |
| R5 | **治理欠账** | review-ledger 未 `gate_done --record`；stale_watchdog 红（calls 1229 / edits 146，阈值 15） | 按 gate 流程 record + 大副复核一轮；判据 watchdog 清零 |
| R6 | **设计能力缺口** | T-066 v1–v6 全败（D5）；v5.4 发散 47776 V | 冻结；只有当 R4 与样例同时成立才重启；先「研究官方示例→复现过程」当教材 |

## 4. 梯度趋良（3 个梯度，每层有数字判据）

### 梯度 0 · 清账（本周，0 新功能）
- [ ] **发布 v2.71.1**（把 0ed73c6 推上去）— 判据：GitHub Release 存在 + `npx github:... --version` = 2.71.1
- [ ] **review-ledger record** + **stale_watchdog 清零** — 判据：watchdog 无告警
- [ ] **数据债盘点脚本**（templates 20 + generated 8 的 faces 完整性）— 判据：报告数字；修到 100% 或列出剩余
- [ ] 文档写死：本地 FoldSimulator 不作验收、必要条件 ≠ 验收

### 梯度 1 · 需求验证（14 天窗，包装线）
- 目标：**1 个真实客户 / 真实刀模样例**（PDF/EPS/FOLD）
- 判据（照 12-10 口径）：有真实非本人样例 → 过；14 天全 0 → 包装线停线（按 T-070 共识）
- 渠道：showcase / Gitee / 小红书 + 直接找可能的客户（包装作坊/印刷）

### 梯度 2 · 能力建设（有需求证据才做）
- 若梯度 1 过：先做 `dieline parse` PDF 线稿解析（现只返回 bbox，是假解析）
- 若回头做 T-066：解锁条件 = ① 有可复现样例 ② 先复现官方 box-pleat 示例作为教材
- 判据：每个子项先写验收（rubric / 独立复核）

## 5. 为什么用「Kun 系统优势」做这件事（方法论映射）

- **证据优先 / 反假绿**：本次 vision 判定全部引用数字（117 commits / 41 suites / 812 tests / 14 天窗 0 / v6 49:49 判据 vs rubric 0/6）。
- **独立复核**：R2/R5 的验收必须走大副（firstmate）复核并 record；Jev 自审不算。
- **台账 / 决策记录**：本判定写入 task-ledger（T-072）；每个梯度执行时挂 T 号与判据。
- **14 天证伪窗**：R4 复用同一口径（可证伪、到期结账）。
- **冻结承诺、不降级**：T-066 冻结；判据不过不软化。

## 6. 立刻可执行（本日）

1. 发布 v2.71.1（push+tag+Release）→ 我来做（若 rayna 同意对外发布）。
2. 写 faces 校验脚本 → 跑出数字。
3. 补 review-ledger record（走 gate_done）→ 清 watchdog。
4. 梯度 1：找 1 个真实包装样例（rayna 手里有就拿；没有就 14 天后自动判停）。

---
依据文档：
- `OFFICIAL-STUDY.md`（官方示例研究与本地 vs 官方对比）
- `JUDGE.md`（像不像 rubric）
- `PIPELINE-RESULT.md`（4 动物全链结果）
- `blind-test-2026-12-16/README.md`（v1–v6 全记录）
