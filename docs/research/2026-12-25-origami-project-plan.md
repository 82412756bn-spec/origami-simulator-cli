---
date: 2026-12-25
source: ~/下载/mp.weixin.qq.com-折纸辅技11款折纸软件汉化版文成纸艺/research/origami-project-plan.md
status: reference
---

# 折纸管线项目实施方案（3W2H）

> 版本: v1.0
> 日期: 2026-12-25
> 状态: 草案，待 rayna 裁定

---

## WHAT — 项目交付什么？

### 核心交付物

| 交付物 | 描述 | 验收标准 |
|---|---|---|
| **折纸管线引擎** | 从 CP 输入 → 折叠态求解 → 3D 渲染的完整管线 | 端到端跑通，pipeline.js 7 门全过 |
| **CP 编辑器** | 参考 ORIPA 的 CP 绘制管线，轻量 JS/TS 实现 | 支持线段绘制→折痕图构建→山谷分配 |
| **3D 渲染管线** | 参考 Origami Simulator 的 Three.js 渲染 | 折叠态→WebGL 实时预览 + GIF/视频导出 |
| **BP 移植基准** | 已完成的 BP 移植（baseline） | 1122 测试全绿，与 BP oracle 逐位一致 |
| **折叠定理验证** | Maekawa/Kawasaki 定理 + 面重叠检测 | 44/44 Maekawa 通过，2-face 重叠检测通过 |

### 范围定义（In-Scope / Out-of-Scope）

**In-Scope**:
- CP 输入管线（基于 ORIPA 逆向工程）
- 折叠态求解器（基于 DEFOX/ORIPA 逆向工程）
- 折叠态验证（Maekawa + 面重叠）
- 3D 渲染 + 视频导出（基于 Origami Simulator 逆向工程）
- 管线集成（7 门闭环）

**Out-of-Scope** (本轮):
- AI/ML 生成（文本→CP / 参考图→CP）— 留给后续迭代
- 物理仿真（应变/应力）— 留给后续迭代
- 移动端/Web 前端 — 管线引擎先行，前端后续

---

## WHY — 为什么要做？

### 当前问题

1. **管线断裂**: 生成器吐图 → 缺求解器 → 输出端无法渲染。中间断层导致端到端不可用。
2. **重复造轮子**: 有 11 款成熟折纸软件，但我们的 BP 移植是"从零开始"，没复用现成实现。
3. **对接错位**: 输入端、求解器、输出端各自发展，接口不对齐，集成时大量返工。

### 项目价值

1. **用逆向工程替代从零造轮子**: 克隆原版仓库 → 分析模块结构 → 移植核心算法，风险可控。
2. **三段联动，接口先行**: 先定义中间数据格式（CP → 折叠态 → 渲染数据），再各自实现，避免对接错位。
3. **管线闭环**: 从输入到输出的端到端管线，才是可验证、可演示、可迭代的真正交付物。

---

## WHO — 谁负责什么？

### 角色分工（船队模型）

| 角色 | 负责人 | 职责 |
|---|---|---|
| **船长** (Jev) | 项目统筹 | 三段任务拆分、接口定义、进度协调、质量门禁 |
| **大副** (Noul/firstmate) | 独立复核 | 三段代码的独立复核、接口一致性验证、gate 检查 |
| **水手** (subagents) | 具体实施 | 输入端/求解器/输出端的模块移植 |

### 任务分配（按段）

| 任务段 | 负责人 | 依赖 |
|---|---|---|
| **INPUT** (CP 编辑器) | 水手 A | 接口定义（与求解器对齐） |
| **SOLVER** (折叠态求解) | 水手 B + T-066 现有代码 | 接口定义（与 INPUT/OUTPUT 对齐） |
| **OUTPUT** (3D 渲染) | 水手 C | 接口定义（与求解器对齐） |
| **INTEGRATION** (管线集成) | 船长 | 三段代码都就绪 |

### 技术栈

- **语言**: TypeScript/JavaScript (同现有项目)
- **框架**: Three.js (渲染)
- **构建**: npm (jest 测试)
- **参考**: DEFOX (求解器) + ORIPA (CP) + Origami Simulator (渲染)

---

## WHEN — 时间线和里程碑

### 总体时间表（8 周）

| 阶段 | 周次 | 时间 | 里程碑 | 交付物 |
|---|---|---|---|---|
| **M0: 接口定义** | W0 | 第 1 周 | 三段接口契约定稿 | `interfaces/` 目录，类型定义 + 接口签名 |
| **M1: INPUT 端** | W1-3 | 第 2-4 周 | CP 编辑器 MVP | 线段绘制→折痕图→山谷分配 |
| **M2: SOLVER 段** | W1-5 | 第 2-6 周 | 折叠态求解器 MVP | Flat-Folder 求解器 + 验证 |
| **M3: OUTPUT 段** | W3-6 | 第 5-8 周 | 3D 渲染管线 MVP | WebGL 实时预览 + GIF 导出 |
| **M4: 管线集成** | W5-8 | 第 7-8 周 | 端到端管线闭环 | pipeline.js 7 门全过 |

### 详细里程碑

| 里程碑 | 周次 | 具体内容 | 验收标准 |
|---|---|---|---|
| **M0** | W0 | 接口契约定稿 | 输入/输出接口签名确定，测试桩验证 |
| **M1** | W3 | CP 编辑器 MVP | 能绘制折线→构建 CP→山谷分配→导出 |
| **M1+** | W3 | 第一段联调 | CP 编辑器输出 → 求解器输入 |
| **M2** | W5 | 折叠态求解器 MVP | Flat-Folder 求解器跑通 BP oracle 场景 |
| **M2+** | W5 | 第二段联调 | 求解器输出 → 渲染器输入 |
| **M3** | W6 | 3D 渲染管线 MVP | WebGL 实时预览 + GIF 导出 |
| **M3+** | W6 | 第三段联调 | 端到端跑通 |
| **M4** | W8 | 管线集成 | pipeline.js 7 门全过，100+ 测试 |

---

## HOW — 怎么实现？

### 实施路径：三段联动 + 接口先行

```
         ┌────────────────────────────────────────────────────┐
         │              M0: 接口定义 (W0)                      │
         │  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
         │  │ INPUT→SOL │ │ SOL→OUT  │  │ OUT→SOL  │         │
         │  └──────────┘  └──────────┘  └──────────┘         │
         └────────────────────────────────────────────────────┘
                    ↓                ↓                ↓
         ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
         │  M1: INPUT 端   │ │  M2: SOLVER 段  │ │  M3: OUTPUT 段  │
         │  (W1-3)         │ │  (W1-5)         │ │  (W3-6)         │
         │  ┌─────────────┐│ │ ┌─────────────┐ │ │ ┌─────────────┐ │
         │  │ ORIPA CP    ││ │ │ DEFOX       │ │ │ │ OrigamiSim  │ │
         │  │ 逆向工程    ││ │ │ 逆向工程    │ │ │ │ 逆向工程    │ │
         │  └─────────────┘│ │ └─────────────┘ │ │ └─────────────┘ │
         └─────────────────┘ └─────────────────┘ └─────────────────┘
                    ↓                ↓                ↓
                    └────────────────┼────────────────┘
                                     ↓
                    ┌────────────────────────────────┐
                    │   M4: 管线集成 (W5-8)          │
                    │   pipeline.js 7 门闭环          │
                    └────────────────────────────────┘
```

---

### HOW.1 — 接口定义（M0，W0）

**目标**: 定义三段之间的数据契约，确保对接不错位。

#### 核心接口

**INPUT → SOLVER 接口** (CP 数据):
```typescript
interface CreasePattern {
  vertices: Vertex[];        // 顶点列表
  edges: Edge[];             // 折痕边 (含山谷分配: 0=谷, 1=山, -1=未分配)
  faces: Face[];             // 面列表
  config: CPConfig;          // 配置参数
}
interface Vertex { x: number; y: number; }
interface Edge { p0: number; p1: number; type: number; }
interface Face { vertices: number[]; }
```

**SOLVER → OUTPUT 接口** (折叠态数据):
```typescript
interface FoldedState {
  vertices: Vertex3D[];      // 3D 顶点位置
  faces: Face3D[];           // 3D 面数据
  mountainValley: number[];  // 山谷分配
  layers: number[][];        // 层序关系
  isFlatFoldable: boolean;   // 是否可平折
}
```

**OUTPUT → INPUT 接口** (渲染反馈):
```typescript
interface RenderFeedback {
  viewMode: 'flat' | 'folded' | 'step';
  animationProgress: number;  // 0.0 ~ 1.0
  selectedFace?: number;
}
```

#### 验收标准

- [ ] 接口文件 `src/interfaces/types.ts` 创建
- [ ] 三段各自写测试桩 (stub)，验证接口兼容性
- [ ] 大副复核接口定义

---

### HOW.2 — INPUT 端实现（M1，W1-3）

**参考**: ORIPA 的 CP 绘制管线

**实施步骤**:

| 步骤 | 周次 | 内容 | 参考文件 |
|---|---|---|---|
| 2.1 | W1 | 线段绘制引擎 | ORIPA `domain/paint/line/*.java` |
| 2.2 | W1-2 | 折痕图构建 | ORIPA `domain/fold/halfedge/OriFacesFactory.java` |
| 2.3 | W2 | 山谷分配 | ORIPA `domain/fold/AssignmentEnumerator` |
| 2.4 | W2-3 | 导出接口 | ORIPA `persistence/foldformat/CreasePatternFOLDFormat.java` |
| 2.5 | W3 | 联调测试 | 输出 CP → 输入求解器 |

**参考逆向工程路径**:
```
ORIPA 源码
  → oripa/Doc.java (文档主类)
  → oripa/domain/paint/line/OriLine.java (线段)
  → oripa/domain/paint/outline/OriOutline.java (轮廓)
  → oripa/domain/paint/vertex/*.java (顶点)
  → oripa/domain/fold/halfedge/OriFacesFactory.java (面工厂)
  → oripa/domain/fold/assignment/*.java (分配)
```

**验收标准**:
- [ ] 能绘制线段 → 构建 CP 数据结构
- [ ] CP 输出符合接口契约
- [ ] 单元测试 ≥ 20 个，全绿

---

### HOW.3 — SOLVER 段实现（M2，W1-5）

**参考**: DEFOX/step-folder (flatfolder/) + ORIPA (foldability)

**实施步骤**:

| 步骤 | 周次 | 内容 | 参考文件 |
|---|---|---|---|
| 3.1 | W1 | 约束推断 (Flat-Folder) | DEFOX `flatfolder/solver.js` |
| 3.2 | W1-2 | 约束传播 (BFS) | DEFOX `flatfolder/constraints.js` |
| 3.3 | W2 | 折叠态数据构建 | DEFOX `flatfolder/compute.js` |
| 3.4 | W2-3 | Maekawa/Kawasaki 验证 | ORIPA `domain/fold/foldability/*.java` |
| 3.5 | W3-4 | 面重叠检测 (Akitaya) | T-066 已有代码 |
| 3.6 | W4-5 | 联调测试 | 输入 CP → 输出折叠态 |

**参考逆向工程路径**:
```
DEFOX 源码
  → src/flatfolder/solver.js (约束求解)
  → src/flatfolder/constraints.js (约束表)
  → src/flatfolder/compute.js (计算)
  → src/flatfolder/math.js (数学工具)

ORIPA 源码
  → oripa/domain/fold/foldability/VertexFoldability.java
  → oripa/domain/fold/foldability/MinimalAngleFolder.java
  → oripa/domain/fold/foldability/MaekawaTheorem.java
```

**验收标准**:
- [ ] Flat-Folder 求解器跑通 BP oracle 场景
- [ ] Maekawa 定理验证 44/44 通过
- [ ] 2-face 重叠检测通过
- [ ] 输出折叠态符合接口契约
- [ ] 单元测试 ≥ 50 个，全绿

---

### HOW.4 — OUTPUT 段实现（M3，W3-6）

**参考**: Origami Simulator (Three.js 渲染管线)

**实施步骤**:

| 步骤 | 周次 | 内容 | 参考文件 |
|---|---|---|---|
| 4.1 | W3 | Three.js 基础场景 | OrigamiSim `js/threeView.js` |
| 4.2 | W3-4 | 刚性折叠变换 | OrigamiSim `js/rigidSolver.js` |
| 4.3 | W4 | 3D 面/顶点渲染 | OrigamiSim `js/model.js` |
| 4.4 | W4-5 | 折痕线渲染 (山/谷) | OrigamiSim `js/crease.js` |
| 4.5 | W5 | 交互控制 | OrigamiSim `js/controls.js` |
| 4.6 | W5-6 | GIF/视频导出 | OrigamiSim `js/videoAnimator.js` |
| 4.7 | W6 | 联调测试 | 输入折叠态 → 输出 3D 预览 |

**参考逆向工程路径**:
```
OrigamiSimulator 源码
  → js/threeView.js (Three.js 渲染)
  → js/rigidSolver.js (刚性求解)
  → js/model.js (模型数据结构)
  → js/crease.js (折痕管理)
  → js/videoAnimator.js (帧导出)
```

**验收标准**:
- [ ] WebGL 实时渲染折叠态
- [ ] 山/谷折痕线区分显示
- [ ] GIF/视频导出功能正常
- [ ] 输出符合接口契约
- [ ] 单元测试 ≥ 20 个，全绿

---

### HOW.5 — 管线集成（M4，W5-8）

**实施步骤**:

| 步骤 | 周次 | 内容 |
|---|---|---|
| 5.1 | W5 | 接口联调测试 |
| 5.2 | W5-6 | 端到端管线跑通 |
| 5.3 | W6-7 | pipeline.js 7 门闭环 |
| 5.4 | W7-8 | 全量测试 + 性能优化 |
| 5.5 | W8 | 最终交付 |

**验收标准**:
- [ ] pipeline.js 7 门全过
- [ ] 端到端跑通: CP 输入 → 折叠态求解 → 3D 渲染
- [ ] 全量测试 ≥ 150 个，全绿
- [ ] 性能: 1000 面场景实时渲染 ≥ 30fps
- [ ] 文档: README + 使用指南

---

## 风险控制

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| 逆向工程理解偏差 | 中 | 高 | 每个模块写 postmortem，对照原文验证 |
| 接口定义变更 | 中 | 中 | M0 阶段预留 2 周缓冲，接口冻结前充分测试 |
| DEFOX 求解器移植复杂度 | 高 | 高 | 优先实现最小可行子集，逐步扩展 |
| Three.js 渲染性能 | 低 | 中 | 引入 QuadTree 加速 (参考 Oriedita) |
| 三段进度不一致 | 中 | 中 | 每周同步，接口桩提前验证 |

---

## 交付物清单（最终）

| 交付物 | 路径 | 描述 |
|---|---|---|
| 接口定义 | `src/interfaces/` | CP/折叠态/渲染数据契约 |
| CP 编辑器 | `src/input/` | ORIPA 逆向工程实现 |
| 折叠求解器 | `src/solver