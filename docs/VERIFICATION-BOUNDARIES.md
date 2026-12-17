# 验证边界（Verification boundaries）

> 写死（2026-12-18，船长 / Jev）。这几条是血的教训，别再踩。

## 1. 必要条件 ≠ 验收

`analyze --validate` / `kawasaki` / `maekawa` 通过的只是**可折平的必要条件**（局部）。
**不等于**「用户要的东西被做出来」。

- 反例（实测）：`generate crane`（鹤基，13V/24E）与 `flat_crane`（完整鹤，64V/133E）判据都 100% 过；
  但只有后者看起来像鹤（rubric 4/6），前者 2/6。
- 反例（实测）：恐龙盲测 v6（直角格线构造）`analyze --validate` **49/49（100%）**、Kawasaki/Maekawa 全过；
  官方 simulator 60% 截图是一条弯折条带 → rubric **0/6 FAIL**。
- **规则**：判据全绿只能说明「不是废纸」；要宣称「达标」，必须另过「像不像」验收（见下）。

## 2. 「像不像」验收 = rubric + 官方 simulator 截图

- 模型图：用 **Origami Simulator（origamisimulator.org）的折叠截图**（`?model=` / 上传 SVG / FOLD，
  见 `origami remote-verify`、`?model=` 修复）—— **不要**用本地 FoldSimulator 渲染。
- 判分：rubric —— R1 轮廓/姿态 · R2 关键特征（头/颈/尾/腿/翼…）· R3 一眼可辨认；每项 0–2，≥4 过。
- rubric 需**独立复核**（人或 firstmate）；Jev 自己目视只算初判。
- `origami likeness`（剪影 Dice × 长宽比）**只当前置筛查，不能当验收**：
  已知误判（虎基 0.80 PASS；完整 flat_crane 对 crane 参考 0.417 FAIL）。

## 3. 本地 FoldSimulator ≠ 官方 simulator

- 实测（flat_crane 60%）：官方 = 鸟形；本地 kinematic = 皱纸；本地 spring-mass = 瘪盒。
- 「推拉」是全局形变，不是折痕图上的平面受力。
- **规则**：本地 `fold` / `render` 的图只作技术演示，**不作「像」的判据**；要判「像」看官方截图。

## 4. faces ↔ edges 一致性（D2）

- 判据：每个 `faces_vertices` 的相邻边（含闭合边）必须出现在 `edges_vertices`。
- 现状（2026-12-18，实跑）：
  - **templates 20/20 不合格**（如 flat_crane missing 118、miura-ori 245、birdBase 19；多为 face 里连续重复顶点）
  - 去重连续重复顶点后：**6/20 归零**，**14/20 仍 bad**（Improvisation-62 624、scale 625、triPerfTess 217、miura-ori 13、flappingBird 9、birdBase 3…）
  - builtin 8 生成器：**fish / tiger 各 missing 2**（其余 6 OK）
- → 在跑官方 simulator 前，若文件有该缺陷，可能「Invalid FOLD / 折不动」；是**未修技术债**（单独排期）。

## 5. 数据来源

- `consulting/unbuntu-system/research/origami-vision-decision-2026-12-18.md`
- `consulting/unbuntu-system/research/GRADIENT0-RESULTS-2026-12-18.md`
- `consulting/unbuntu-system/research/t066-baseline-2026-12-16/`（OFFICIAL-STUDY / JUDGE / PIPELINE-RESULT / blind-test）
