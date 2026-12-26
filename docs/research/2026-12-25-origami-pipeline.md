---
date: 2026-12-25
source: ~/下载/mp.weixin.qq.com-折纸辅技11款折纸软件汉化版文成纸艺/research/origami-pipeline.md
status: reference
---

# 折纸完整管线全景分析

> T-066 当前只覆盖了管线中段（BP 移植 + 求解器验证），两端缺失。

---

## 完整管线定义

```
[输入端] → [生成/设计] → [求解器] → [验证] → [输出端]
   ↓           ↓            ↓          ↓          ↓
 想法/参考图   CP 生成       折叠态      重叠检测    视频/图片/教案
    ↓           ↓            ↓          ↓          ↓
 参考视频/3D   折痕图(.cp)   山谷分配    平折性检查   数字艺术展示
```

---

## 1. 输入端（缺）

**功能**：接收"想法"→ 生成折痕图（CP）

### 现有工具覆盖

| 工具 | 输入方式 | 输出 |
|---|---|---|
| **ORIPA** | 手动绘制折线 | CP（SVG/DXF/FOLD） |
| **Oriedita** | 手动绘制 + 辅助工具 | CP（.ori/.cp） |
| **ORI-REVO** | 绘制截面折线 | 3D 旋转体 + CP |
| **Origamizer** | 导入 .obj 多面体 | CP |
| **DeltaMod** | 编辑正三角形多面体 | CP |
| **Freeform** | 约束优化/交互设计 | CP + 3D 预览 |

### 我们缺的能力

**从自然输入生成 CP**：
1. **文本/想法 → CP**：用户描述"一只恐龙" → 自动生成 CP
2. **参考图 → CP**：上传照片/素描 → 识别折痕模式 → 生成 CP
3. **参考视频 → CP**：折叠教程视频 → 识别步骤 → 生成 CP
4. **3D 模型 → CP**：导入 .obj/.stl → 自动生成 CP（Origamizer 已做）

### 参考实现（逆向工程方向）

**ORIPA 的 CP 绘制管线**（可参考，但非生成）：
```
用户绘制 → 线段/角平分线输入 → 顶点检测 → 折痕图构建 → 山谷分配 → 折叠预览
     ↓
OriLine (线段) → OriVertex (顶点) → OriFace (面) → 山谷枚举 → 折叠可行性检查
```

**关键参考**：
- `ORIPA/src/oripa/Doc.java` — 文档主类
- `ORIPA/src/oripa/domain/paint/line/*.java` — 线条输入状态机
- `ORIPA/src/oripa/domain/paint/outline/*.java` — 轮廓管理

---

## 2. 生成/设计段（部分覆盖）

**T-066 当前覆盖**：
- ✅ BP 移植（sweepLine / AAUnion / GeneralUnion / contour / trace）
- ✅ Maekawa 定理验证
- ❌ CP 生成（这是生成器的事，T-066 只处理已有的 CP）

---

## 3. 求解器段（正在建设）

**T-066 当前覆盖**：
- ✅ BP 折叠态生成（oracle 逐位一致）
- ✅ 奇价顶点检测
- ✅ 面重叠检测（2-face 几何）
- ❌ 完整折叠态求解（从 CP → 折叠态 — 这是核心缺口）

### 参考求解器架构

#### DEFOX/step-folder（flatfolder/）— 最推荐参考

```javascript
// 求解管线
doc_type_side_2_fold()           // 1. CP 导入 → 数据结构
  → cell graph construction       // 2. 构建单元格图
  → SOLVER.infer()               // 3. 约束推断
  → SOLVER.propagate()           // 4. BFS 约束传播
  → result (折叠态数据)           // 5. 输出
```

**关键接口**：
- `SOLVER.infer(type, F, BI, BA)` — 约束类型+面+变量映射+分配 → 推断结果
- `SOLVER.propagate(bi, a, ...)` — 约束传播
- `CON.build()` — 构建约束表（4 种约束类型 × 合法配置 × 隐含关系）

#### ORIPA — 定理驱动

```java
Folder.fold(OrigamiModel, eps, EstimationType) → Result
  → VertexFoldability.holds(OriVertex)
    → MinimalAngleFolder.foldPartial()
    → AngleMinimalityHelper.check()
  → LayerOrderEnumerator
  → OverlapRelationFactory
```

#### Origami Simulator — 物理/刚性

```javascript
rigidSolver.solve()
  → updateMatrices()
  → solveStep() (数值求解)
  → render()

staticSolver.solve()
  → updateMatrices()
  → solveStep() (力平衡)

dynamicSolver.solve()  // 物理效果
```

---

## 4. 验证段（部分覆盖）

**T-066 当前覆盖**：
- ✅ Maekawa 定理验证
- ✅ 2-face 几何重叠检测（Akitaya face-overlap CSP）
- ❌ 全局重叠检测（多面）
- ❌ 物理合理性验证

---

## 5. 输出端（缺）

**功能**：折叠态 → 视频 / 图片 / 解说稿 / 教案 / 数字艺术展示

### 现有工具覆盖

| 工具 | 输出形式 |
|---|---|
| **ORIPA** | SVG / DXF / FOLD / JPG / PNG |
| **Oriedita** | SVG / DXF / .fold / .ori |
| **DEFOX** | 教程图解（可出版） |
| **Origami Simulator** | GIF / 视频帧 |
| **Origami Editor 3D** | 3D 动画 / GIF / 视频 |
| **ODAS** | 折纸教程图 |

### 我们缺的输出模块

1. **折叠动画视频**：从折叠态 → 分步 3D 动画 → 视频
2. **教程解说稿**：折叠步骤 → 文字说明（含图解标注）
3. **数字艺术展示**：折叠态 → 3D 渲染 → 艺术图片
4. **交互式预览**：WebGL 实时折叠预览

### 参考实现

**Origami Simulator 的渲染管线**（最推荐，同 JS/TS 栈）：

```javascript
// js/model.js
initModel(globals)
  → clearGeometries()
  → setMeshMaterial()
  → 管理 lines: U/M/V/C/F/B (hinge/mountain/valley/cut/facet/border)

// js/threeView.js
ThreeView (Three.js 渲染)
  → 管理 frontside/backside mesh
  → 更新几何体（position/normal）
  → 渲染折痕线

// js/videoAnimator.js
videoAnimator (帧生成)
  → 逐帧渲染
  → 导出 GIF/视频
```

---

## 管线全景图

```
                    ┌─────────────────────────────────────────────────┐
                    │                 完整折纸管线                      │
                    └─────────────────────────────────────────────────┘

 INPUT ───────────────> GENERATION ───────────────> SOLVER ──────────────────────────────────> OUTPUT
     │                       │                              │                                                │
     │  文本/想法             │  CP 生成器                   │  折叠态求解                                    │  动画/视频/教案
     │  参考图               │  （Origamizer/DeltaMod/     │  （DEFOX/ORIPA/OrigamiSim                  │  折叠动画视频
     │  参考视频             │   ORIPA 手动绘制）           │   rigidSolver/staticSolver）               │  教程图解
     │  3D 模型 (.obj)       │                              │                                                │  数字艺术
     │                       │                              │                                                │  交互式预览
     │  ┌────────────────┐   │  ┌──────────────────────┐   │  ┌──────────────────────┐                     │  ┌────────────────────┐
     │  │ ORIPA 绘制管线  │   │  │ Origamizer:         │   │  │ DEFOX/flatfolder:   │                     │  │ OrigamiSim:       │
     │  │ - 线段输入      │   │  │ .obj → CP           │   │  │ - 约束推断          │                     │  │ Three.js 渲染     │
     │  │ - 角平分线      │   │  │ .stl → CP           │   │  │ - BFS传播           │                     │  │ 帧导出            │
     │  │ - 轮廓管理      │   │  │ 正三角面体→CP       │   │  │ - 折叠态数据        │                     │  │ 交互控制          │
     │  │ - 山谷分配      │   │  │ 旋转体→CP           │   │  │ - 重叠检测          │                     │  │                    │
     │  │ - 折叠预览      │   │  │ 约束优化→CP         │   │  │ - 定理验证          │                     │  │                    │
     │  └────────────────┘   │  └──────────────────────┘   │  └──────────────────────┘                     │  │                    │
     │                       │                              │                                                │  │                    │
     └───────────────────────┴──────────────────────────────┴────────────────────────────────────────────────┴────────────────────┘

 T-066 当前覆盖范围:
     ████████████████████████████████████████████
     [GENERATION(部分) → SOLVER(建设中) → 验证(部分)]
     
 缺失:
     [INPUT(无)]  ...  [OUTPUT(无)]
```

---

## T-066 定位重审

### 当前定位（修正）
T-066 不是"折纸生成器"，而是**折纸管线中段的质量验证层**：
- 验证 CP → 折叠态的求解正确性
- 作为下游（生成器 + 输出端）的 baseline

### 完整管线需要建设的模块

| 模块 | 优先级 | 建议方案 |
|---|---|---|
| **INPUT** | P0 | 参考 ORIPA/Oriedita 的 CP 绘制管线，实现轻量 CP 编辑器 |
| **GENERATION** | P1 | 参考 Origamizer/DeltaMod 的多面体→CP 算法 |
| **SOLVER** | **进行中** | T-066 核心任务 |
| **验证** | **进行中** | T-066 核心任务 |
| **OUTPUT** | P0 | 参考 Origami Simulator 的 Three.js 渲染管线 |

---

## 逆向工程建议：从示范交付物反推实现

### INPUT 端参考 ORIPA 的 CP 绘制管线

**示范交付物**：ORIPA 能绘制折线、自动计算折叠态、导出多种格式

**反推实现过程**：
```
用户操作 → 状态机管理 (SelectingFirstVertex → SelectingSecondVertex → SelectingLine...)
  → 几何计算 (AnalyticLine, SharedPointsMap)
  → 折痕图构建 (FacesToCreasePatternConverter)
  → 山谷分配 (AssignmentEnumerator)
  → 折叠预览 (SimpleFolder/AssignedModelFolder)
  → 导出 (ExporterSVG/DXF/FOLD/OBJ)
```

### OUTPUT 端参考 Origami Simulator 的渲染管线

**示范交付物**：WebGL 实时折叠预览 + GIF/视频导出

**反推实现过程**：
```
折叠态数据 (nodes/edges/faces/creases)
  → 刚性变换计算 (rigidSolver.solve())
  → 几何体构建 (model.clearGeometries → setMeshMaterial)
  → 渲染 (threeView: Three.js BufferGeometry)
  → 帧导出 (videoAnimator: CCapture.js)
```

---

## 总结

| 维度 | 现状 | 建议 |
|---|---|---|
| 求解器（中段） | 建设中，T-066 核心 | 继续，参考 DEFOX/ORIPA |
| 输入端（左段） | **完全缺失** | 参考 ORIPA/Oriedita 的 CP 绘制管线 |
| 输出端（右段） | **完全缺失** | 参考 Origami Simulator 的 Three.js 渲染管线 |
| 逆向工程方法 | 已验证有效 | 克隆原版 → 目录结构 → 核心函数签名 → 算法逻辑 |
