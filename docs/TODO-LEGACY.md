# 折纸生成器遗留缺口

> 最后更新: 2026-12-26 (v2.137.4)
> 状态: 已知限制，非阻塞

---

## 1. 内容生成（视频/步骤图 → CP）— ❌ 不能

**问题**: 没有 CV/图像解析管线，无法从折纸视频或步骤图自动提取折痕图（CP）。

**为什么这不是 CLI 该做的事**:
- 折纸视频 → CP 提取是计算机视觉问题（需要骨架提取、角点检测、线分类）
- 步骤图 → CP 是文档理解问题（OCR + 几何推理）
- 这些应该由独立的 CV 服务/API 处理，CLI 只负责接收结构化输入后生成输出

**替代方案**:
- 用户手动提供 CP（`.maekawa-fixed` 或 `.kawasaki-fixed` 文件）
- 未来可考虑接入外部 CV 服务（如自有部署的折痕检测模型），但不在 CLI 范围内

**结论**: ❌ 不做。CLI 的职责是给定 CP 后做验证 + 折叠模拟 + 刀模生成 + 交付。

---

## 2. 有效平折态求解 — ⚠️ 部分完成（v2.137.4）

> 2026-12-26 更新：原「缺口」段已于 v2.137.0 / v2.137.4 部分落地；仍缺**全局平折**的独立求解。

**已落地**:
- `origami solve-mv <file.fold>`（v2.137.0）— 给折痕图求 **M/V 赋值**
  （局部必要条件：Maekawa / Kawasaki / BLB / T 型 + 全局一致性 CSP 回溯）。**不做**全局平折。
- `origami layer-order <file.fold>`（v2.137.4）— **vendored DEFOX flat-folder**
  （`src/solver/defox/`，MIT © 2022 Jason S. Ku，ESM→CJS 机械转换）求 **faceOrders**（面层序）。
  - `--from-fo <json>`：部分 faceOrders → CSP 补全
  - `--verify <json>`：用 CSP 校验给定 faceOrders（矛盾 → exit 1）
  - 它**不解 M/V**（先 `solve-mv`）；几何不合法 / M/V 非法 → `presolve assign-error`
- `src/solver/defox/index.js`：`computeFaceOrders` / `inferFaceOrders` / `faceOrdersToBA0`
  （含 face 映射：DEFOX 的 `M.sort_faces()` 按面积重排 FV → 用 faceKey 映回输入面号）
- pipeline 新门 **G5c faceOrders**（v2.137.4）：faceOrders 格式校验 + 自洽（无自指 / 同对矛盾 / 成环）

**仍缺**:
- **全局平折**（面重叠 / 层序约束）的独立求解：`layer-order` 只覆盖「给定 M/V + 合法几何」的层序；
  Akitaya face-overlap CSP 未实现（`face-overlap.js` 只做 2D 面重叠检测 → G5b 门）
- `dinosaur-cp` 的 **36 个不可行顶点**（27 odd-degree + 9 Kawasaki）— 设计层缺陷（非脏图：重复点/零长边/未拆分交点 全 0）：
  27 个 = 缺一条线（补 1 条线 Kawasaki 即可成立）；9 个 = 角度本身不满足 Kawasaki
- 没有折痕图生成算法（"给定形状 → 找到可行折痕图"）
- **DEFOX 的 F（facet）线会崩**：`constraints` 阶段 `BI.get(...)` undefined（上游源码留了 `debugger;`）；
  官方 flat-crane.svg 带 4 条 F 线 → 崩；剥掉 F 线后同一份 CP 可通（FO 1069 条 / 246 ms）
- faceOrders 的「谁在上」语义无独立 oracle（G5c 只验自洽 + 格式；CSP 校验靠 `--verify`）

**可借鉴的研究**（2026-12-26 实查更正）:
- **DEFOX / step-folder**（Kei Morisue × Jason S. Ku，MIT）— 不是「深度学习 + 约束优化」；
  它是**图解编辑器（Diagram Editor）**，求解核心是 **flat-folder 的 3-state CSP 约束传播**（已 vendor）
- **Flat-Folder**（Jason S. Ku，2022）— 基于搜索的有效平折态求解（DEFOX 的算法来源）
- **COrigami**（DeepMind, arXiv 2606.26299）— stick figure → 矩形 packing → hinge solving → shaping

---

## 3. 已知但非阻塞

| 项目 | 状态 | 影响 |
|---|---|---|
| `computeJunctions` 对点 flaps 返回 0 | ✅ 未复现（dinosaur 点 flap 布局 6 junction / 4 valid；threeFlap 点 flap 3 valid）| — |
| npm 未发布 | 历史决策 | 11-26 裁定"不走 npm" |
| dinosaur-cp 面重叠（原 20 处） | ✅ 已归零 | 根因 = bbox 伪面 face 173（`e6ea5d9` 删掉 → 0） |
| dinosaur-cp 36 个不可行顶点 | 已知（设计层） | `solve-mv` 判 infeasible；需补线/改几何 |
