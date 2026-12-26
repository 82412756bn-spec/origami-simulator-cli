---
date: 2026-12-25
source: ~/下载/mp.weixin.qq.com-折纸辅技11款折纸软件汉化版文成纸艺/research/origami-survey.md
status: reference
---

# 11款折纸软件深度调研（模块/函数级）

> 来源：https://mp.weixin.qq.com/s/m3CV3YVujmeI1WyJMzb51g
> 调研方式：逆向工程 — 克隆原版仓库 → 分析目录结构 → 定位核心模块/函数签名

---

## 总览：按管线角色分类

| 管线节点 | 软件 | 定位 | 语言/框架 |
|---|---|---|---|
| **输入/绘制** | ORIPA | CP绘制+折叠模拟 | Java/Swing |
| **输入/绘制** | Oriedita | CP绘制+折叠模拟（高性能） | Java/JavaFX |
| **输入/绘制** | ORI-REVO | 旋转体截面→CP+3D | Java |
| **生成器** | Origamizer | 多面体→CP | Java (闭源) |
| **生成器** | DeltaMod | 正三角形多面体→CP | Java/JavaFX |
| **求解器** | DEFOX/step-folder | Flat-Folder平折态求解 | JavaScript |
| **求解器** | Freeform Origami | 约束优化逆向设计 | Java (闭源) |
| **求解器** | Origami Simulator | 实时折叠模拟（WebGL） | JavaScript/Three.js |
| **图解输出** | ODAS | 折纸教程图辅助 | 闭源 |
| **图解输出** | Origami Editor 3D | 折叠步骤动画 | 闭源 |
| **检索** | Origami Piece Finder | 折纸作品匹配检索 | 闭源 |

---

## 1. ORIPA — 经典 CP 绘制 + 折叠计算

**仓库**: https://github.com/oripa/oripa
**作者**: Jun Mitani（筑波大学）
**语言**: Java (Swing)

### 核心模块（domain 层）

#### 折叠引擎 (`oripa.domain.fold`)

| 文件 | 功能 |
|---|---|
| `Folder.java` | **主接口** — `fold(OrigamiModel, double eps, EstimationType)` → `Result` |
| `SimpleFolder.java` | 简单折叠（最小角度法） |
| `AssignedModelFolder.java` | 带山谷分配的折叠 |
| `UnassignedModelFolder.java` | 无分配折叠 |
| `FolderFactory.java` | 工厂 — 创建不同类型的 Folder |
| `EstimationResultRules.java` | 折叠结果规则枚举 |

#### 半面数据结构 (`oripa.domain.fold.halfedge`)

| 文件 | 功能 |
|---|---|
| `OrigamiModel.java` | 折叠模型主数据结构（半边表） |
| `OriFace.java` | 面（含子面折叠状态） |
| `OriEdge.java` | 边（含山谷分配） |
| `OriHalfedge.java` | 半边 |
| `OriVertex.java` | 顶点（含角度、内外标识） |
| `OriFacesFactory.java` | 从 CP 构建面的工厂 |
| `OriEdgesFactory.java` | 从 CP 构建边的工厂 |
| `OriVerticesFactory.java` | 从 CP 构建顶点的工厂 |
| `OrigamiModelFactory.java` | 组装完整模型的工厂 |

#### 折叠可行性定理 (`oripa.domain.fold.foldability`)

| 文件 | 功能 |
|---|---|
| `VertexFoldability.java` | **顶点级平折性判定** — 基于最小角度折叠 + 角度极小性辅助 |
| `MaekawaTheorem.java` | Maekawa 定理验证（M-V=±2） |
| `KawasakiTheorem.java` | Kawasaki 定理验证（偶角和=360） |
| `BigLittleBigLemma.java` | 大-小-大引理 |
| `GeneralizedBigLittleBigLemma.java` | 广义大-小-大 |
| `AngleMinimalityHelper.java` | 角度极小性检测 |
| `MinimalAngleFolder.java` | 最小角度折叠算法核心 |
| `MinimalAngleIndexManager.java` | 最小角度索引管理 |
| `FoldabilityChecker.java` | 整体折叠可行性检查器 |
| `LineGap.java` | 线段间隙检测 |

#### 子面处理 (`oripa.domain.fold.subface`)

| 文件 | 功能 |
|---|---|
| `SubFacesFactory.java` | 子面工厂（边交叉→子面分割） |
| `FacesToCreasePatternConverter.java` | 面→折痕图转换 |
| `SplitFacesToSubFacesConverter.java` | 面分裂为子面 |
| `ParentFacesCollector.java` | 父面收集 |
| `StackConditionAggregate.java` | 层叠条件聚合 |

#### 层序枚举 (`oripa.domain.fold`)

| 文件 | 功能 |
|---|---|
| `LayerOrderEnumerator.java` | 层序枚举器 |
| `DeterministicLayerOrderEstimator.java` | 确定性层序估计 |
| `StackConditionOf3Faces.java` | 3面层叠条件 |
| `StackConditionOf4Faces.java` | 4面层叠条件 |
| `OverlapRelationFactory.java` | 重叠关系工厂 |

#### 几何计算 (`oripa.domain.fold.origeom`)

| 文件 | 功能 |
|---|---|
| `OriGeomUtil.java` | 折叠几何工具 |
| `OverlapRelation.java` | 重叠关系 |
| `EstimationResult.java` | 折叠估计结果 |

### 文件格式 (`oripa.persistence.foldformat`)

| 文件 | 功能 |
|---|---|
| `FOLDFormat.java` | FOLD 格式读写 |
| `CreasePatternFOLDFormat.java` | CP 格式 |
| `FoldedModelFOLDFormat.java` | 折叠模型格式 |
| `AssignmentConverter.java` | 山谷分配转换器 |

---

## 2. Oriedita — 高性能 CP 绘制 + 折叠模拟

**仓库**: https://github.com/oriedita/oriedita
**语言**: Java (JavaFX)
**435 个 Java 文件**，5 个 Maven 模块

### 模块结构

| 模块 | 内容 |
|---|---|
| `oriedita-common` | 通用模块（画布、工具、服务） |
| `oriedita-data` | 数据模块（保存/加载、格式） |
| `oriedita-ui` | UI 模块（JavaFX） |
| `origami` | **折叠引擎核心**（435 文件中的核心逻辑） |

### origami 核心模块

#### CP 基础结构 (`origami.crease_pattern`)

| 文件 | 功能 |
|---|---|
| `element/Point.java` | 点 |
| `element/Line.java` | 线 |
| `element/LineSegment.java` | 线段 |
| `element/Polygon.java` | 多边形 |
| `element/Circle.java` | 圆 |
| `FoldLineSet.java` | 折线集合 |
| `OritaCalc.java` | Orita 几何计算 |
| `worker/FoldedFigure_Worker.java` | 折叠图处理 |
| `worker/FoldedFigure_Configurator.java` | 折叠图配置 |

#### 折叠引擎 (`origami.folding`)

| 文件 | 功能 |
|---|---|
| `FoldedFigure.java` | 折叠图主数据结构 |
| `element/Face.java` | 面 |
| `element/SubFace.java` | 子面 |
| `algorithm/italiano/*.java` | **Italiano 算法**（平折性判定） — 5 个变体 |
| `algorithm/swapping/*.java` | 子面交换算法 |
| `permutation/PermutationGenerator.java` | 分配枚举 |
| `permutation/combination/*.java` | 四元/三元约束 |
| `constraint/CustomConstraint.java` | 自定义约束 |

#### QuadTree 加速 (`origami.data.quadTree`)

| 文件 | 功能 |
|---|---|
| `QuadTree.java` | 四叉树数据结构 |
| `StaticMinHeap.java` | 静态最小堆 |
| `collector/*.java` | 6 种收集器（碰撞、端点、线段等） |
| `adapter/*.java` | 8 种适配器 |

---

## 3. DEFOX / step-folder — Flat-Folder 平折态求解

**仓库**: https://github.com/kei-morisue/step-folder
**语言**: JavaScript (ES6+)
**定位**: 折纸图解编辑器，**基于 Flat-Folder 的折叠状态估计算法**

### 核心模块 (`src/`)

| 模块 | 文件 | 功能 |
|---|---|---|
| **flatfolder** | | **平折求解器核心** |
| | `solver.js` | **约束传播求解器** — `infer()` / `propagate()` / `solve()` |
| | `constraints.js` | **约束表** — 4 种约束类型（taco-taco/taco-tortilla/tortilla-tortilla/transitivity）|
| | `compute.js` | 工作线程 — `doc_type_side_2_fold()` / 单元格图构建 |
| | `conversion.js` | 数据格式转换 |
| | `io.js` | 文件格式读写 |
| | `math.js` | 数学工具 — `encode_order_pair()` / `decode()` |
| | `note.js` | 日志工具 |
| | `parallel.js` | Worker 并行 |
| | `solver2.js` | 求解器 v2 |
| **defox** | | 折纸图解编辑器 |
| | `project.js` | 项目管理 |
| | `solver2.js` | 折叠求解 |
| | `draw.js` / `draw_lin.js` | 渲染 |
| | `gui/*.js` | GUI 模块（5 文件） |
| **distortionfolder** | | 仿射变形 |
| | `distortion.js` | 部件变形整理展开姿态 |

### solver.js 关键函数

```javascript
SOLVER.infer(type, F, BI, BA)  // 约束推断 — 输入约束类型+面+变量映射+分配 → 推断结果
SOLVER.propagate(bi, a, BI, BF, BT, BA, FC, CF, CC)  // 约束传播 — BFS 传播分配
```

### constraints.js 关键结构

```javascript
CON.T: { taco_taco: 0, taco_tortilla: 1, tortilla_tortilla: 2, transitivity: 3 }
CON.types: [0, 1, 2, 3]  // 约束类型枚举
CON.valid: [...]  // 每种约束的合法配置
CON.implied: [...]  // 隐含关系查找表
CON.build()  // 构建约束表
```

---

## 4. Origami Simulator — 实时 WebGL 折叠模拟

**仓库**: https://github.com/amandaghassaei/OrigamiSimulator
**语言**: JavaScript/Three.js/WebGL
**定位**: 浏览器实时折叠模拟，物理效果+应变/应力可视化

### 核心模块 (`js/`)

| 文件 | 功能 |
|---|---|
| `rigidSolver.js` | **刚性求解器** — 基于约束的折叠求解 |
| `staticSolver.js` | **静态求解器** — 力平衡求解 |
| `dynamicSolver.js` | 动态求解器（物理效果） |
| `model.js` | 模型数据结构 |
| `node.js` | 节点管理 |
| `crease.js` | 折痕管理 |
| `pattern.js` | CP 处理 |
| `beam.js` | 梁模型 |
| `curvedFolding.js` | 弯曲折叠 |
| `threeView.js` | Three.js 渲染 |
| `controls.js` | 交互控制 |
| `3dUI.js` | 3D UI |
| `importer.js` | 文件导入 |
| `saveFOLD.js` | FOLD 格式导出 |
| `saveSTL.js` | STL 导出 |
| `videoAnimator.js` | 动画/视频导出 |

### 折叠算法 (`dependencies/fold.js`)

**FOLD 格式操作库** — 7 个子模块：
- `convert` — 格式转换（edges→vertices→faces）
- `file` — 文件读写
- `filter` — 过滤
- `geom` — 几何计算
- `oripa` — ORIPA 格式兼容
- `viewer` — 渲染支持

---

## 5. Freeform Origami — 约束优化逆向设计

**作者**: Tomohiro Tachi（东京大学）
**语言**: Java (闭源，可试用)
**定位**: 约束优化交互式设计，**从目标 3D 形态逆向设计 CP**

### 核心功能

| 功能 | 说明 |
|---|---|
| 约束驱动变形 | 可展性/可平折性/指定边形状 |
| 实时折叠模拟 | 编辑折痕时实时预览 |
| .obj 导入 | 三维模型导入 |
| 逆向设计 | 目标形态→CP |

---

## 6. Origamizer — 多面体→CP 生成器

**作者**: Tomohiro Tachi（东京大学）
**语言**: Java (闭源)
**定位**: 任意多面体→可折叠 CP 生成器

---

## 7. DeltaMod — 正三角形多面体→CP

**仓库**: https://github.com/tsurutana/deltamod
**语言**: Java (JavaFX)

### 核心模块

| 文件 | 功能 |
|---|---|
| `comp/MainFrame.java` | 主窗口 |
| `comp/OpsPanelAssemble.java` | 增广操作 |
| `comp/OpsPanelConnect.java` | 连接操作 |
| `comp/OpsPanelDivide.java` | 细分操作 |
| `comp/OpsPanelElongate.java` | 拉伸/扭转 |
| `comp/OpsPanelFill.java` | 填充操作 |
| `comp/OpsPanelTuck.java` | 嵌入/拉出 |
| `comp/OpsPanelRegularize.java` | 正则化 |
| `comp/OpsPanelOptimize.java` | 优化 |
| `geom/Model3D.java` | 3D 模型 |
| `geom/ModelOps.java` | 模型操作 |
| `geom/Regularization.java` | 正则化 |
| `geom/Optimization.java` | 优化 |
| `geom/ModularOrigamiConverter.java` | 模块化折纸转换 |
| `file/ExporterSVG.java` | SVG 导出 |
| `file/OBJStream.java` | OBJ 读写 |

---

## 8. ORI-REVO — 旋转体设计

**作者**: Jun Mitani（筑波大学）
**定位**: 截面折线→3D 旋转体折纸+自动 CP 生成

---

## 9. ODAS — 折纸图示辅助

**作者**: Naoya Tsuruta（东京工科大学）
**定位**: 辅助绘制折纸分步教程图

---

## 10. Origami Editor 3D — 折叠动画

**作者**: Attila Bágyoni
**定位**: 折叠步骤编排+3D 动画+教程导出

---

## 11. Origami Piece Finder — 作品检索

**作者**: Jun Mitani（筑波大学）
**定位**: 轮廓/着色区域→相似折纸作品检索（1~4 折数据库）

---

## 对比分析：针对我们项目的参考优先级

| 参考项 | 与我们项目的关系 | 可复用程度 | 建议 |
|---|---|---|---|
| **DEFOX/step-folder** | JS/TS，Flat-Folder 求解器 | **高** — 同语言栈，求解器逻辑可直接参考 | **第一优先级** |
| **ORIPA** | foldability 定理、halfedge 数据结构 | **中** — Java，但折叠理论完全通用 | 理论参考 + 接口设计参考 |
| **Oriedita** | Italiano 算法实现、QuadTree 加速 | **中** — Java，但算法逻辑可转译 | 算法参考 |
| **Origami Simulator** | rigidSolver/staticSolver、Three.js 渲染 | **高** — JS/TS + Three.js，同技术栈 | 渲染 + 求解参考 |
| **DeltaMod** | 多面体→CP 生成 | **低** — Java，正三角形专用 | 仅参考模块化设计 |

---

## 逆向工程建议

**最可控的参考路径**：
1. **DEFOX/step-folder**（flatfolder/）— 直接移植约束求解器
2. **Origami Simulator**（rigidSolver/staticSolver）— 参考求解器接口 + Three.js 渲染管线
3. **ORIPA**（foldability/）— 参考折叠定理验证接口
4. **Fold.js**（fold.js）— FOLD 格式操作库，可直接引入

**不建议直接参考的**：
- 闭源软件（Origamizer、Freeform、ORI-REVO、ODAS）— 只能看功能
- DeltaMod — 正三角形专用，通用性低
