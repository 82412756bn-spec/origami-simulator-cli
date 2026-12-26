---
date: 2026-12-26
source: https://github.com/keimorisue/step-folder@215584b
status: adopted
---

# DEFOX flat-folder 评估（→ 采纳，vendor 进 `src/solver/defox/`）

**问题**：SOLVER 段缺「面层顺序 faceOrders」的求解器。DEFOX 的 `flatfolder/` 是唯一 JS 参考。

## 实测（Node 20 harness，非只读源码）

| 输入 | 结果 |
|---|---|
| 自造 1 折痕正方形 | ✅ FO 1 条 · 19 ms |
| 官方 `boat-base.svg`（19 线）| ✅ FO 50 条 · 23 ms |
| `sample-crane.fold`（原始，2M2V 非法）| ❌ presolve `assign_error` |
| `sample-crane` 经 `solve-mv` 后 | ✅ FO 6 条（全序 2>0>3>1）· 15 ms |
| `flat-crane.svg`（133 线，含 4 条黄 F）| ❌ `constraints` 阶段崩（BI 缺 67 对）|
| `flat-crane` 剥掉 4 条 F 线 | ✅ **FO 1069 条 · 246 ms** |
| `bird-base` / `flapping-bird` / `frog-base.svg` | ❌ FV 空（无黑边 → 闭合不了面）|
| 我们 `generate crane`（faces 只盖 9/13 顶点）| ❌ Vf undefined |
| `urchin10` | ❌ `solve: component_error` |
| `box-pleat-pyramid.fold` | ❌ 那是 foldedForm（3D），不是 creasePattern |

## 结论

- **能接**，但前置：完整面 creasePattern + 合法 M/V（先 `solve-mv`）+ 剥 F 线 + ESM→CJS。
- 它**不解 M/V**（EA 是输入）；**不修几何**。
- `M.sort_faces()` 按面积重排 FV → face id 必须 mapped 回输入 faces_vertices（faceKey）。
- 已落地：v2.137.4 `071657e`（vendor 9 文件 + `layer-order`）· v2.137.5 `ed7dd86`（`inferFaceOrders` + 自洽）。
- 详见 `src/solver/defox/README.md` 与 `src/solver/defox/LICENSE`。
