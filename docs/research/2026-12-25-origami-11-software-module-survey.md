---
date: 2026-12-25
source: ~/文档/Unbuntu_system/origami-survey/11-software-module-survey.md
status: reference
---

# 11款折纸软件 — 模块/函数级深度分析

> 来源：文成纸艺《11款折纸软件汉化版》文章 + 各原版仓库逆向工程
> 分析目的：为项目管线定位参考实现，评估复用/改造成本

---

## 一、项目总览

| # | 软件 | 语言 | 核心定位 | 可参考领域 |
|---|------|------|----------|------------|
| 1 | DEFOX (step-folder) | JS | 图解编辑器 + Flat-Folder求解 | 折叠态求解、图层管理 |
| 2 | Oriedita | Java | CP绘制 + 折叠模拟 | 高性能折叠引擎、CP格式 |
| 3 | Freeform Origami | Java | 约束优化设计 | 逆向3D设计、交互编辑 |
| 4 | OrigamiSimulator | JS/WebGL | 实时折叠模拟 + 物理 | 3D渲染、rigidSolver |
| 5 | Origamizer | Java | 多面体→CP生成 | 3D→2D投影 |
| 6 | ORIPA | Java | 经典CP绘制 + 折叠计算 | 折叠性判定、定理验证 |
| 7 | Origami Editor 3D | Java | 步骤动画编辑器 | 教程导出 |
| 8 | DeltaMod | Java | 正三角形多面体建模 | CP导出 |
| 9 | ORI-REVO | Java | 旋转体折纸设计 | 自动CP生成 |
| 10 | ODAS | 未知 | 图示辅助 | 图解标注 |
| 11 | Origami Piece Finder | Java | 作品检索 | 形状匹配 |

---

## 二、逐个项目深入分析

### 2.1 DEFOX / step-folder (JS)

**原版仓库**：https://github.com/kei-morisue/step-folder
**汉化版**：https://gitee.com/wenchengzhiyi/defox-zh

**架构定位**：折纸图解编辑器，基于 Flat-Folder 的折叠状态估计算法

**模块结构**：
```
src/
├── flatfolder/          ← 核心：平折态求解器
│   ├── solver.js        ← 约束传播求解（3-state CSP）
│   ├── compute.js       ← worker线程：CP→cell graph→fold
│   ├── constraints.js   ← 4类约束：taco-taco/taco-tortilla/tortilla-tortilla/transitivity
│   ├── conversion.js    ← 数据结构转换
│   ├── math.js          ← 矩阵/编码/解码
│   ├── io.js            ← .cp文件读写
│   ├── solver2.js       ← 第二求解器（变形用）
│   └── worker.js        ← Web Worker
├── defox/               ← DEFOX编辑器主逻辑
│   ├── diff.js          ← 变形差异计算
│   ├── draw.js/draw_lin.js ← 渲染
│   ├── gui/             ← 界面组件
│   ├── io.js            ← 输入输出
│   ├── project.js       ← 项目管理
│   ├── segment.js       ← 线段处理
│   └── svg.js           ← SVG导出
├── distortionfolder/    ← 仿射变形
│   └── distortion.js    ← distort操作
├── linefolder/          ← Line-Folder（DEFOX分支来源）
│   └── linear.js
├── cyborg/              ← 图解符号系统
│   ├── action.js        ← 操作
│   ├── draw.js          ← 绘制
│   ├── lath.js          ← 折叠态处理
│   └── z.js             ← 3D变换
└── gekko/               ← 另一套操作面板
```

**核心算法函数**：
- `SOLVER.infer(type, F, BI, BA)` — 约束推断：给定约束类型和面索引，推断变量赋值
- `SOLVER.propagate(bi, a, BI, BF, BT, BA, FC, CF, CC)` — 约束传播（BFS）
- `CON.build()` — 预计算4类约束的所有合法配置 + 蕴含关系表
- `IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE()` — .cp→顶点/边/面数据结构
- `X.L_2_V_EV_EL()` — 线段→点-边-面拓扑
- `distortion.js` — 仿射变形（出图用）

**可复用价值**：⭐⭐⭐⭐⭐
- Flat-Folder 求解器是 **3-state CSP 约束传播**实现，与我们 BP 移植的目标高度相关
- 约束类型定义（4类）与 ORIPA 的 stack condition 同源
- JS 实现，可直接参考改造

---

### 2.2 Oriedita (Java)

**原版仓库**：https://github.com/oriedita/oriedita
**汉化版**：https://gitee.com/wenchengzhiyi/oriedita-zh

**架构定位**：CP绘制 + 折叠模拟，高性能

**模块结构**（Maven多模块）：
```
oriedita/
├── oriedita-common/     ← 公共模块
│   └── editor/
│       ├── canvas/      ← 画布系统（MouseMode, LineStyle, Animation）
│       ├── drawing/     ← 绘图（Camera）
│       ├── service/     ← 业务服务（AnimationService, FoldingService, ButtonService）
│       └── tools/       ← 工具类
├── oriedita-data/       ← 数据层
│   └── editor/
│       ├── canvas/      ← CP_Worker, OperationFrame
│       ├── databinding/ ← 20+ Model（CameraModel, FoldedFigureModel等）
│       ├── drawing/     ← Grid
│       ├── export/      ← 导出器（Cp/Dxf/Fold/Orh/Ori）
│       ├── import/      ← 导入器
│       ├── save/        ← 文件保存（SaveV1_0, SaveV1_1, SaveProvider）
│       └── folded_figure/ ← 折叠态表示
├── oriedita-ui/         ← UI层（Swing）
├── origami/             ← ⭐ 核心折叠引擎
│   ├── crease_pattern/  ← CP数据结构
│   │   ├── element/     ← Point, Line, Polygon, Rectangle, Circle
│   │   ├── FoldLineSet/ ← Check1-4, Fix1-2, BranchTrim, OrganizeCircles
│   │   ├── worker/      ← FoldedFigure_Worker, LineSegmentSetWorker
│   │   ├── OritaCalc/   ← 折叠计算
│   │   └── PointLineMap/ ← 点线映射
│   ├── data/            ← 数据结构
│   │   ├── quadTree/    ← 四叉树（碰撞检测/空间索引）
│   │   ├── symmetricMatrix/ ← 对称矩阵（稀疏/位图/巨型）
│   │   ├── tree/        ← AVL/BST
│   │   └── save/        ← 持久化
│   └── folding/         ← ⭐ 折叠算法
│       ├── algorithm/   ← 折叠算法
│       │   ├── italiano/ ← Italiano算法（4变体）
│       │   │   ├── ItalianoAlgorithm
│       │   │   ├── ReactiveItalianoAlgorithm
│       │   │   ├── ReductionItalianoAlgorithm
│       │   │   ├── RestorableItalianoAlgorithm
│       │   │   └── TraceableItalianoAlgorithm
│       │   └── swapping/ ← SubFace交换算法
│       ├── element/     ← Face, SubFace
│       ├── permutation/ ← 排列生成
│       │   ├── ChainPermutationGenerator
│       │   └── combination/ ← Constraint（Ternary/Quaternary）
│       ├── constraint/  ← CustomConstraint
│       └── util/        ← 工具类
```

**核心算法函数**：
- `ItalianoAlgorithm` 系列 — 平折态判定（基于Italiano-Tachi算法）
- `QuadTree` — 碰撞检测/空间索引（折叠态重叠判断）
- `PermutationGenerator` — 山谷折分配排列
- `Constraint/TernaryConstraint/QuaternaryConstraint` — 折叠约束

**可复用价值**：⭐⭐⭐⭐
- Italiano算法有4种实现变体，是平折态判定的工业级实现
- QuadTree碰撞检测对面重叠门有参考意义
- Java实现，需要语言转换成本

---

### 2.3 Freeform Origami (Java)

**原版仓库**：http://www.tsg.ne.jp/TT/software/（闭源下载）
**汉化版**：https://gitee.com/wenchess/Freeform-Origami-zh

**架构定位**：约束优化设计，逆向设计3D形态

**核心功能**：
- 在CP上直接编辑折痕，实时折叠模拟
- 通过约束（可展性、可平折性、指定边形状）驱动模型变形
- 逆向设计目标3D形态
- 支持 .obj 导入

**可复用价值**：⭐⭐⭐
- 闭源，无法逆向工程
- 概念上参考其"逆向设计"思想

---

### 2.4 OrigamiSimulator (JS/WebGL)

**原版仓库**：https://github.com/amandaghassaei/OrigamiSimulator
**汉化版**：https://gitee.com/wenchengzhiyi/origami-simulator-zh

**架构定位**：实时WebGL折叠模拟 + 物理效果

**模块结构**：
```
js/
├── main.js              ← 入口
├── globals.js           ← 全局配置
├── model.js             ← 模型（Mesh渲染、线条管理）
├── node.js              ← 节点
├── pattern.js           ← CP模式
├── crease.js            ← 折痕处理
├── rigidSolver.js       ← ⭐ 刚体折叠求解器
├── staticSolver.js      ← 静态力学求解器
├── dynamic/dynamicSolver.js ← 动态求解器（GPU加速）
├── curvedFolding.js     ← 曲面折叠
├── beam.js              ← 梁模型
├── controls.js          ← 交互控制
├── threeView.js         ← Three.js视图
├── saveFOLD.js          ← FOLD格式导出
├── saveSTL.js           ← STL导出
├── videoAnimator.js     ← 视频动画导出
└── importer.js          ← 导入（.fold/.cp/.svg/.opx）

dependencies/
├── fold.js              ← ⭐ FOLD格式处理库（完整）
├── three.js             ← Three.js
├── earcut.js            ← 三角剖分
├── cdt2d.js             ← 约束Delaunay三角剖分
├── numeric-1.2.6.js     ← 数值计算
└── binary_stl_writer.js ← STL二进制写入
```

**核心算法函数**：
- `rigidSolver.solve()` — 刚体折叠：基于矩阵运算（SVD伪逆）求解节点位置
- `staticSolver.solve()` — 静态力学：平衡方程求解
- `dynamicSolver` — GPU加速动力学模拟
- `fold.js` 模块：
  - `convert.edges_vertices_to_vertices_vertices_sorted()` — 边→顶点邻接排序
  - `convert.vertices_vertices_to_faces_vertices()` — 顶点→面拓扑
  - `geom.sortByAngle()` — 角度排序
  - `file.load() / file.save()` — FOLD格式读写

**可复用价值**：⭐⭐⭐⭐⭐
- **最接近我们项目的参考**：JS实现，WebGL渲染，与我们的技术栈一致
- rigidSolver 提供了从 CP→折叠态的求解路径
- FOLD格式库 fold.js 可直接参考或复用
- 3D渲染管线（Three.js）可直接参考

---

### 2.5 Origamizer (Java)

**原版仓库**：http://www.tsg.ne.jp/TT/software/（闭源下载）
**汉化版**：https://gitee.com/wenchengzhiyi/origamizer-zh

**架构定位**：多面体→CP生成器

**核心功能**：
- 导入任意三角网格/多面体模型
- 自动计算可折叠出目标形状的CP
- 交互式调整折痕布局

**可复用价值**：⭐⭐（闭源）

---

### 2.6 ORIPA (Java)

**原版仓库**：https://github.com/oripa/oripa
**汉化版**：https://gitee.com/wenchengzhiyi/oripa-zh

**架构定位**：经典CP绘制 + 折叠计算

**模块结构**（最关键的分析对象）：
```
src/
├── oripa/               ← 旧代码（老接口）
│   ├── Folder.java      ← 折叠主入口
│   ├── geom/            ← 几何基础
│   │   ├── GeomUtil.java
│   │   ├── Line.java / Segment.java / Ray.java
│   │   ├── OriEdge.java / OriFace.java / OriHalfedge.java / OriVertex.java
│   │   └── TriangleFace.java / Triangle.java
│   └── Exporter*.java   ← 多格式导出
│
src/main/java/oripa/
├── domain/              ← ⭐ 核心领域层
│   ├── fold/            ← 折叠引擎（最重要）
│   │   ├── Folder.java          ← 折叠接口: fold(OrigamiModel, eps, EstimationType)
│   │   ├── FolderFactory.java   ← 工厂
│   │   ├── SimpleFolder.java    ← 简单折叠
│   │   ├── AssignedModelFolder.java ← 已分配折叠
│   │   ├── UnassignedModelFolder.java ← 未分配折叠
│   │   ├── ErrorAllowedFolder.java ← 容错折叠
│   │   ├── FoldedModel.java     ← 折叠结果
│   │   ├── EstimationResultRules.java
│   │   ├── LayerOrderEnumerator.java ← 层序枚举
│   │   ├── LayerOrderRule.java
│   │   ├── TransitivityChecker.java
│   │   │
│   │   ├── halfedge/    ← 半边数据结构
│   │   │   ├── OrigamiModel.java    ← 核心数据模型
│   │   │   ├── OriVertex.java
│   │   │   ├── OriEdge.java
│   │   │   ├── OriHalfedge.java
│   │   │   ├── OriFace.java
│   │   │   └── *Factory.java (多个)
│   │   │
│   │   ├── foldability/ ← 平折性判定
│   │   │   ├── VertexFoldability.java    ← 顶点平折性（核心）
│   │   │   ├── MaekawaTheorem.java       ← Maekawa定理
│   │   │   ├── KawasakiTheorem.java      ← Kawasaki定理
│   │   │   ├── BigLittleBigLemma.java    ← 大小引理
│   │   │   ├── GeneralizedBigLittleBigLemma.java
│   │   │   ├── MinimalAngleFolder.java   ← 最小角折叠
│   │   │   ├── AngleMinimalityHelper.java
│   │   │   ├── FoldabilityChecker.java   ← 判定检查器
│   │   │   ├── RingArrayList/Element.java ← 环结构
│   │   │   └── BoundaryCount.java
│   │   │
│   │   ├── subface/     ← 子面
│   │   │   ├── SubFacesFactory.java
│   │   │   ├── SplitFacesToSubFacesConverter.java
│   │   │   └── FacesToCreasePatternConverter.java
│   │   │
│   │   ├── condfac/     ← 层序条件工厂
│   │   │   ├── StackConditionOf3FaceFactory.java
│   │   │   ├── StackConditionOf4FaceFactory.java
│   │   │   └── OverlappingFaceIndexIntersectionFactory.java
│   │   │
│   │   ├── stackcond/   ← 层序条件
│   │   │   ├── StackConditionOf3Faces.java
│   │   │   └── StackConditionOf4Faces.java
│   │   │
│   │   └── origeom/     ← 折叠几何
│   │       ├── OverlapRelation.java
│   │       └── OriGeomUtil.java
│   │
│   ├── cptool/          ← CP工具
│   │   └── compgeom/    ← 计算几何
│   │       ├── AnalyticLine.java
│   │       ├── AngleGettable.java
│   │       ├── SharedPointsMap.java
│   │       └── HashFactory.java
│   │
│   ├── paint/           ← 绘制域
│   │   ├── addvertex/, deleteline/, deletevertex/
│   │   ├── line/, linetoline/ ← 线段绘制
│   │   ├── linetype/    ← 线型
│   │   └── outline/     ← 轮廓
│   │
│   └── cutmodel/        ← 剪切模型
│
├── persistence/         ← 持久化层
│   └── foldformat/      ← FOLD格式
│       ├── FOLDFormat.java
│       ├── CreasePatternFOLDFormat.java
│       ├── FoldedModelFOLDFormat.java
│       └── *Converter.java
│
├── gui/                 ← GUI层
│   ├── presenter/       ← 演示者模式
│   └── view/            ← 视图
│
└── swing/