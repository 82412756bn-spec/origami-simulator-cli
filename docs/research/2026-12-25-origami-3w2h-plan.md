---
date: 2026-12-25
source: ~/下载/mp.weixin.qq.com-折纸辅技11款折纸软件汉化版文成纸艺/research/origami-3w2h-plan.md
status: adopted
---

# 折纸管线项目实施方案（3W2H 规则）

> 基于 T-066 现状 + 11 款软件调研报告 + rayna 裁定
> 日期：2026-12-25（2026-12-26 追加 §9 进度更新）

---

## 1. WHY — 项目目标和价值

### 目标

构建一套**端到端**的折纸管线系统：从"想法"到"可视化教程"，覆盖完整数据流。

### 价值

| 维度 | 价值 |
|---|---|
| **技术** | 补齐折纸管线中段（求解器）+ 打通两端（输入/输出）|
| **产品** | 用户可用：输入想法/参考图 → 自动生成 CP → 折叠求解 → 输出动画/教案 |
| **学术** | 为折纸算法研究提供可验证的 baseline（BP 移植已验证） |

### 核心理由

当前管线中段（T-066）已独立验证通过，但**孤立存在无产品价值**。只有三段联动，才能形成闭环。

---

## 2. WHAT — 交付物定义

### 交付物总览

| 阶段 | 交付物 | 格式 | 验收标准 |
|---|---|---|---|
| **INPUT** | CP 编辑器（轻量） | Web App (TypeScript) | 能绘制折线、自动构建 CP、导出 .fold 格式 |
| **SOLVER** | 折叠态求解器 | TypeScript 模块 | CP → 折叠态，oracle 逐位一致，Maekawa/Kawasaki 验证通过 |
| **OUTPUT** | 折叠可视化 + 教案 | Web App (Three.js) | 3D 折叠动画 + 分步解说稿 + 图片/视频导出 |
| **PIPELINE** | 三段串联 | CLI/CLI-like | `node pipeline.js input.fold → output/` 全链路跑通 |

### 各阶段详细交付物

#### 输入端（INPUT）

| 交付物 | 说明 | 验收标准 |
|---|---|---|
| `src/input/` | CP 编辑器模块 | 1. 线段绘制 + 自动角平分线 |
| | | 2. 顶点检测 + 折痕图构建 |
| | | 3. 导出 .fold 格式（兼容 ORIPA） |
| | | 4. 山谷分配基础功能 |

#### 求解器（SOLVER）— T-066 进行中

| 交付物 | 说明 | 验收标准 |
|---|---|---|
| `src/solver/` | 折叠态求解器 | 1. BP 折叠态生成（已验证 oracle 一致）|
| | | 2. Maekawa/Kawasaki 定理验证（已实现）|
| | | 3. 面重叠检测（已实现 2-face）|
| | | 4. 完整折叠态求解（从 CP → 折叠态 — 核心缺口）|

#### 输出端（OUTPUT）

| 交付物 | 说明 | 验收标准 |
|---|---|---|
| `src/output/` | Three.js 渲染管线 | 1. 折叠态 → 3D 网格渲染 |
| | | 2. 刚性变换动画 |
| | | 3. GIF/视频帧导出 |
| | | 4. 分步解说稿（文字 + 图解标注） |

#### 管线串联（PIPELINE）

| 交付物 | 说明 | 验收标准 |
|---|---|---|
| `src/pipeline.js` | 三段串联入口 | 1. 输入 .fold → 求解 → 输出 3D/视频 |
| | | 2. CLI 模式：`node pipeline.js` |
| | | 3. 端到端测试用例通过 |

---

## 3. WHO — 角色分工

| 角色 | 负责 | 对应 T-066 模块 |
|---|---|---|
| **INPUT 负责人** | CP 编辑器 + 数据格式 | 新建 `src/input/` |
| **SOLVER 负责人** | 折叠态求解 + 验证 | T-066 核心（进行中）|
| **OUTPUT 负责人** | Three.js 渲染 + 教案 | 新建 `src/output/` |
| **PIPELINE 协调者** | 三段对接 + 数据流 | 新建 `src/pipeline.js` |
| **用户（rayna）** | 需求裁定 + 验收 | 外部 |

### 分工原则

1. **每段独立可测**：即使某段未完成，其他段可独立验证
2. **接口先行**：先定义段间接口（.fold 格式），再实现
3. **数据流驱动**：以 `input.fold → pipeline.js → output/` 为验收标准

---

## 4. WHEN — 时间线和里程碑

### 总体时间线

| 阶段 | 时间 | 里程碑 | 交付物 |
|---|---|---|---|
| **Phase 0** | 第 1-2 周 | 接口定义 + 格式对齐 | `src/types/` — 段间接口定义 |
| **Phase 1** | 第 3-5 周 | INPUT 端 MVP | CP 编辑器能绘制 + 导出 .fold |
| **Phase 2** | 第 5-8 周 | SOLVER 完成 | 折叠态求解 + 验证闭环 |
| **Phase 3** | 第 8-11 周 | OUTPUT 端 MVP | Three.js 渲染 + 动画 |
| **Phase 4** | 第 11-12 周 | 三段串联 + 验收 | pipeline.js 端到端跑通 |

### 里程碑

| 里程碑 | 日期 | 验收标准 |
|---|---|---|
| **M0** | 2026-12-29（本周） | 接口定义完成，三段共享类型 |
| **M1** | 2027-01-15 | INPUT 端 MVP：绘制 CP → 导出 .fold |
| **M2** | 2027-01-29 | SOLVER 完成：CP → 折叠态 → 验证通过 |
| **M3** | 2027-02-12 | OUTPUT 端 MVP：折叠态 → 3D 动画 |
| **M4** | 2027-02-26 | 端到端：`input.fold → output/` 全链路跑通 |

---

## 5. HOW — 技术方案和实施步骤

### 5.1 技术栈选择

| 层 | 技术 | 理由 |
|---|---|---|
| **语言** | TypeScript | 已有基础，类型安全 |
| **求解器** | DEFOX/step-folder 参考 | 同语言栈，约束求解成熟 |
| **渲染** | Three.js（参考 Origami Simulator）| JS 栈，WebGL 渲染成熟 |
| **数据格式** | .fold（参考 ORIPA/Fold.js）| 行业标准，11 款软件通用 |
| **测试** | Jest | 已有（1122 tests pass） |
| **管线串联** | Node.js CLI | 简单，可直接运行 |

### 5.2 实施步骤

#### Phase 0：接口定义（第 1-2 周）

**任务**：定义三段共享的数据类型和接口

```typescript
// src/types/crease-pattern.ts
export interface CreasePattern {
  vertices: Vertex[];    // 顶点
  edges: Edge[];         // 折痕（含山谷分配）
  faces: Face[];         // 面
  boundaries: Boundary[]; // 边界
}

export interface FoldedState {
  mesh: TriangleMesh;    // 3D 三角网格
  transforms: Transform[]; // 刚性变换
}

export interface Step {
  state: FoldedState;
  instruction: string;    // 解说文字
  diagram: string;        // 图解标注
}
```

**验收标准**：
- [ ] 接口定义文件提交
- [ ] 三段各自按接口编写 mock 数据
- [ ] Jest 测试通过（mock 数据序列化/反序列化）

#### Phase 1：INPUT 端 MVP（第 3-5 周）

**参考**：ORIPA 的 CP 绘制管线

**实施步骤**：

| 步骤 | 内容 | 参考 ORIPA | 耗时 |
|---|---|---|---|
| 1 | 顶点/线段基础数据结构 | `oripa/Doc.java` | 2 天 |
| 2 | 角平分线计算 | `oripa/domain/paint/line/` | 3 天 |
| 3 | 折痕图构建 | `oripa/domain/paint/creasePattern/` | 3 天 |
| 4 | 山谷分配基础 | `oripa/domain/fold/foldability/MaekawaTheorem.java` | 3 天 |
| 5 | .fold 格式导出 | `oripa/persistence/foldformat/` | 2 天 |

**验收标准**：
- [ ] 能绘制简单 CP（4 顶点以上）
- [ ] 自动计算角平分线
- [ ] 导出 .fold 格式（ORIPA 可读）
- [ ] Jest 测试覆盖 ≥ 80%

#### Phase 2：SOLVER 完成（第 5-8 周）

**参考**：DEFOX/step-folder flatfolder/ + ORIPA 折叠定理

**实施步骤**：

| 步骤 | 内容 | 参考 | 耗时 |
|---|---|---|---|
| 1 | 约束推断引擎 | `step-folder/src/flatfolder/solver.js` | 5 天 |
| 2 | BFS 约束传播 | `step-folder/src/flatfolder/constraints.js` | 5 天 |
| 3 | 折叠态生成 | T-066 已有（BP oracle 一致）| 2 天 |
| 4 | 定理验证闭环 | ORIPA `foldability/*.java` | 3 天 |
| 5 | 全局重叠检测 | Akitaya face-overlap CSP | 5 天 |

**验收标准**：
- [ ] CP → 折叠态 端到端跑通
- [ ] oracle 逐位一致（已有 BP oracle 对照）
- [ ] Maekawa/Kawasaki 验证通过
- [ ] 全局重叠检测（多面）通过

#### Phase 3：OUTPUT 端 MVP（第 8-11 周）

**参考**：Origami Simulator 的 Three.js 渲染管线

**实施步骤**：

| 步骤 | 内容 | 参考 | 耗时 |
|---|---|---|---|
| 1 | Three.js 渲染管线 | `OrigamiSimulator/js/threeView.js` | 5 天 |
| 2 | 折叠态 → 3D 网格 | `OrigamiSimulator/js/model.js` | 5 天 |
| 3 | 刚性变换动画 | `OrigamiSimulator/js/rigidSolver.js` | 5 天 |
| 4 | 视频帧导出 | `OrigamiSimulator/js/videoAnimator.js` | 3 天 |
| 5 | 分步解说稿 | 新建（模板引擎）| 2 天 |

**验收标准**：
- [ ] 3D 折叠动画渲染
- [ ] 刚性变换正确
- [ ] GIF/视频帧导出
- [ ] 分步解说稿生成

#### Phase 4：三段串联（第 11-12 周）

**任务**：`pipeline.js` 端到端跑通

```bash
# 使用方式
node pipeline.js input.fold --output output/ --steps 10

# 输出
output/
  ├── step01.png    # 第 1 步截图
  ├── step02.png    # 第 2 步截图
  ├── ...
  ├── animation.gif # 动画 GIF
  └── instructions.md # 解说稿
```

**验收标准**：
- [ ] `node pipeline.js input.fold` 全链路跑通
- [ ] 输出包含图片 + GIF + 解说稿
- [ ] Jest 端到端测试通过

### 5.3 风险控制

| 风险 | 影响 | 应对 |
|---|---|---|
| 约束求解器复杂度超预期 | Phase 2 延期 | 先用 ORIPA 的折叠定理验证做最小求解 |
| Three.js 学习曲线 | Phase 3 延期 | 直接参考 Origami Simulator 源码 |
| .fold 格式兼容问题 | 三段对接失败 | 先用内部格式，迭代到兼容 ORIPA |
| 测试覆盖不足 | 集成时 bug 多 | 每段独立测试，接口先行 |

### 5.4 质量门禁

| 门禁 | 要求 |
|---|---|
| **Jest 测试** | 每段 ≥ 80% 覆盖，全链路 ≥ 90% |
| **接口兼容性** | 段间接口变更需三方确认 |
| **数据格式** | .fold 格式需 ORIPA 可读 |
| **oracle 一致** | 求解器输出需与 BP oracle 逐位一致 |

---

## 6. 逆向工程方法论

### 从示范交付物反推实现

**方法论**（已在 T-066 验证有效）：

1. **克隆原版仓库** — 获取完整源码
2. **分析目录结构** — 定位核心模块
3. **读取函数签名** — 理解接口设计
4. **逆向算法逻辑** — 从调用链推断实现
5. **移植/改造** — 按我们的需求调整

### 各段参考项目

| 段 | 参考项目 | 克隆命令 |
|---|---|---|
| INPUT | ORIPA | `git clone https://github.com/oripa/oripa` |
| SOLVER | DEFOX/step-folder | `git clone https://github.com/kei-morisue/step-folder` |
| SOLVER | Origami Simulator | `git clone https://github.com/amandaghassaei/OrigamiSimulator` |
| OUTPUT | Origami Simulator | `git clone https://github.com/amandaghassaei/OrigamiSimulator` |

### 已克隆仓库（调研阶段）

| 仓库 | 路径 | 状态 |
|---|---|---|
| oriedita | /tmp/origami-survey/oriedita | 已分析 |
| oripa | /tmp/origami-survey/oripa | 已分析 |
| OrigamiSimulator | /tmp/origami-survey/OrigamiSimulator | 已分析 |
| step-folder | /tmp/origami-survey/step-folder | 已分析 |
| deltamod | /tmp/origami-survey/deltamod | 已分析（Java）|

---

## 7. 下一步行动

### 立即执行（本周内）

1. **Phase 0：定义接口** — `src/types/crease-pattern.ts` + `src/types/folded-state.ts`
2. **清理调研仓库** — `/tmp/origami-survey/` 中的克隆仓库可作为参考目录
3. **更新 T-066 状态** — 在 `AGENTS.md` 记录三段联动决策

### 下周启动

4. **INPUT 端 MVP** — 从 ORIPA 逆向工程开始
5. **SOLVER 继续** — 约束求解器移植
6. **OUTPUT 端预备** — 环境搭建（Three.js）

---

## 8. 总结

| 维度 | 方案 |
|---|---|
| **Why** | 补齐管线中段，打通两端，形成端到端折纸系统 |
| **What** | INPUT(SVG/CP) → SOLVER(折叠态) → OUTPUT(动画/教案) |
| **Who** | INPUT/SOLVER/OUTPUT 各负责人 + PIPELINE 协调者 |
| **When** | 12 周，4 个里程碑 |
| **How** | TypeScript + Three.js + 逆向工程参考 11 款软件 |

---

## 9. 进度更新（2026-12-26，v2.137.5）— 正文未覆盖的实际进展

> 正文写于 2026-12-25 20:03。其后 12-25 22:28 rayna「我不做裁定，你摸石头过河」→ 12-26 的实测 + 两次提交（`071657e` v2.137.4 / `ed7dd86` v2.137.5）改变了 SOLVER 的状态。本节是**对正文的 drift 更正 + 补齐**。

### 9.1 与正文的 drift 对照（计划写的 → 实际）

| 正文位置 | 计划写的 | 2026-12-26 实际 |
|---|---|---|
| §2 SOLVER 表 | 「4. 完整折叠态求解（从 CP → 折叠态 — 核心缺口）」 | **部分落地**：`origami solve-mv`（v2.137.0）求 M/V；`origami layer-order`（v2.137.4）求 faceOrders；`inferFaceOrders` + G5c 自洽（v2.137.5）。**仍缺：Akitaya 全局面重叠 CSP** |
| §5.1 技术栈·语言 | TypeScript | 实际仓库 = **JavaScript (CommonJS)**，无 TS 构建、无 `src/types/` |
| §5.1 测试 | 「Jest 已有（1122 tests pass）」 | **100 suites / 1131 tests**（2026-12-26） |
| §5.2 Phase 0 | 交付 `src/types/` | **未建**（该目录不存在） |
| §5.2 Phase 1 | `src/input/` | **未建**（INPUT 仍只有 `generate` 预设，无 .svg/.fold 导入） |
| §5.2 Phase 2 步骤 1/2 | 约束推断引擎 + BFS 约束传播 | ✅ **已 vendor**：`src/solver/defox/`（上游 11 文件 + index.js = 12 个 js，2,889 行，MIT） |
| §5.2 Phase 2 步骤 5 | Akitaya 全局重叠检测（CSP） | **仍缺**（现有 `face-overlap.js` 只做 2D 两两面重叠 → G5b 门） |
| §5.2 Phase 3 | `src/output/` | **未建**（`src/commands/pipeline.js` 是「验证管线」8 门，不是三段串联） |
| §5.2 Phase 4 | `src/pipeline.js` | 实为 `src/commands/pipeline.js`（8 门：G1 G2 G3 G4 G5 G5b G5c G6），**不是** input→solver→output 三段串联 |
| §4 里程碑 | M0 2026-12-29 … M4 2027-02-26 | 未发生；需按 9.4 重排 |
| §6 已克隆仓库 | `/tmp/origami-survey/...` | 仍在；另有一份 DEFOX 源码在 `~/文档/defox-source`（`215584b`）|
| §7 下一步 | 「Phase 0：定义接口」 | 已不是实际下一步（见 9.4） |

### 9.2 12-26 新增的交付（正文没有列）

| 交付 | 内容 | 版本 / commit |
|---|---|---|
| `src/solver/defox/` | DEFOX flat-folder（`flatfolder/` 9 + `defox/nath.js` + `defox/solver2.js` + `index.js`；12 js / 2,889 行，MIT © 2022 Jason S. Ku）| v2.137.4 `071657e` / v2.137.5 `ed7dd86` |
| `origami layer-order` | faceOrders 求解 CLI：`--json --out --limit --side --from-fo --verify` | v2.137.4 / 5 |
| `scripts/defox-bridge.js` | bridge 脚本（face 映射 + 可选 `--solve-assign`）| v2.137.4 |
| `src/utils/face-orders.js` | `analyzeFaceOrders`（invalid / self / conflict / cycle）| v2.137.5 |
| pipeline **G5c faceOrders** | faceOrders 格式 + 自洽门（无 faceOrders → N/A）| v2.137.4 / 5 |
| `docs/TODO-LEGACY.md` §2 | 「有效平折态求解」→ **部分完成**（改写为 12-26 事实，并更正 DEFOX 的旧描述）| v2.137.5 |
| `tests/unit/` | 新增 `layer-order.test.js`(9) / `face-orders.test.js`(6) / `defox-ui-helpers.test.js`(3)；`pipeline.test.js` G5c 正反 + conflict/cycle | v2.137.4 / 5 |

### 9.3 12-26 实测结论（应写进方案的判据/事实）

- **求解器现状（4 个模块）**：`fold-simulator.js`(v2.27 tree-kinematic) · `spring-mass-solver.js`(v2.28 PBD) · `gpu-pbd-solver.js`(v2.41 WebGPU) · `boxpleat/assignment.js`（v2.137.0，M/V 赋值 CSP，`solve-mv`）。
- **assignment.js 能力边界**（dinosaur-cp 实测）：`feasible:false`，**36 个不可行**（27 odd-degree + 9 Kawasaki）；`edgesAssigned 256/385`；**面重叠前后 20→20 不变**（它不碰面）。
- **dinosaur-cp 36 个不可行顶点归因 = 设计层**（不是脏图：重复坐标/零长边/未拆分交点 全 0）：
  - 27 个 odd-degree：**补 1 条线** Kawasaki 即可成立（其中 14 个是 deg-3 `[45,45,270]` 的 45° 三叉角）
  - 9 个 Kawasaki 违例：1 条线不够（8/9 补 2 条线才成立；v140 补 2 条也不行）
- **DEFOX flat-folder 实跑**：`sample-crane`（先 solve-mv）→ **faceOrders 6 条**（全序 2>0>3>1）；`boat-base` 19 线 → FO 50；`flat-crane` 带 4 条 F 线 → 崩（BI 缺 67 对）；**剥 F 线** → FO 1069 / 246 ms。
- **12-22 的「选 A」路线（面重叠 2-SAT）未实施**：靶子被 12-23 `e6ea5d9`（删 bbox 伪面 face 173 → 20 overlaps → 0）化解；12-25 以 DEFOX flat-folder 形态重来 → 本轮已 vendor。
- **三段现状（20 石头）**：INPUT 只生成预设（不能导入 .svg/.fold）；SOLVER 验证器全绿（parity 2208/2208）但此前无全局求解器；OUTPUT kinematic 对 cyclic 近似；PIPELINE 7 门（现 8 门）。

### 9.4 建议的下一步（按当前状态重排）

1. **仍缺（缺口清单）**：Akitaya 全局面重叠 CSP · INPUT 的 `.svg`/`.fold` 导入 · OUTPUT 的 3D/视频 · 三段串联（input→solver→output）
2. **正文 §5.2 的 `src/types/`、`src/input/`、`src/output/` 均未动** —— 12 周计划是 12-25 定的，12-26 的实测说明既有仓库已经做了很多，**先重排路线再动工**
3. **里程碑需重排**（M0 2026-12-29 未发生）
4. 可直接接的：`src/solver/defox` 已有 `computeFaceOrders` / `inferFaceOrders` / `faceOrdersToBA0` —— 下一步可在它上面做「面重叠 / 层序」的下一步，或把 `origami layer-order` 接进 `pipeline` 的产线（G5c 已在）
