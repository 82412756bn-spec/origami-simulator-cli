---
date: 2026-12-25
source: ~/文档/Unbuntu_system/origami-survey/origami-11-survey.md
status: reference
---

# 11款折纸软件模块级深度分析

> 来源：文成纸艺「折纸辅技」汉化版文章
> 分析方式：逆向工程 — 从开源仓库获取代码结构，定位到模块/函数层级

---

## 总览：11款软件定位矩阵

| # | 名称 | 语言 | 核心定位 | 对应管线节点 |
|---|---|---|---|---|
| 1 | DEFOX (step-folder) | JS/ES6 | 折纸图解编辑器, 基于 Flat-Folder 算法 | 折叠态→教程图 |
| 2 | Oriedita | Java/Maven | CP绘制+折叠模拟, 高性能 | CP绘制+折叠模拟 |
| 3 | Freeform Origami | Java (闭源) | 约束优化设计, 逆向设计3D | 3D→CP逆向 |
| 4 | Origami Simulator | JS/WebGL | 实时折叠模拟+物理效果 | 折叠动画演示 |
| 5 | Origamizer | Java (闭源) | 多面体→CP自动生成 | 3D→CP生成 |
| 6 | ORIPA | Java | 经典CP绘制+折叠计算 | CP绘制+平折判定 |
| 7 | Origami Editor 3D | Java | 折叠动画编辑器 | 教程动画 |
| 8 | DeltaMod | Java/Gradle | 正三角形多面体→CP | 3D建模→CP |
| 9 | ORI-REVO | Java (闭源) | 旋转体→CP自动生成 | 剖面→CP |
| 10 | ODAS | Java (闭源) | 折纸图示辅助 | 教程图绘制 |
| 11 | Origami Piece Finder | Java (闭源) | 折纸作品检索 | 形状→折法匹配 |

**本项目最相关的3款**：
1. **ORIPA** — 平折判定定理（Kawasaki/Maekawa）+ 折叠模拟，Java 开源
2. **DEFOX/step-folder** — Flat-Folder 约束传播求解器，JS 开源
3. **Origami Simulator** — WebGL 实时折叠+物理效果，JS 开源

---

## 1. ORIPA — 平折判定引擎（最核心参考）

**仓库**：https://github.com/oripa/oripa
**语言**：Java, Maven 多模块
**许可证**：GPLv3+
**作者**：筑波大学 三谷纯 (Jun Mitani)

### 模块架构

```
oripa/
├── src/main/java/oripa/domain/fold/          # 折叠引擎核心
│   ├── Folder.java                           # 接口：fold(OrigamiModel, eps, EstimationType) → Result
│   ├── AssignedModelFolder.java              # 有assignment的折叠
│   ├── UnassignedModelFolder.java            # 无assignment的折叠
│   ├── SimpleFolder.java                     # 简化折叠
│   ├── ErrorAllowedFolder.java               # 容错折叠
│   ├── LayerOrderEnumerator.java             # 层序枚举
│   ├── AssignmentEnumerator.java             # assignment枚举
│   ├── TransitivityChecker.java              # 传递性检查
│   ├── halfedge/                             # 半邻接表数据结构
│   │   ├── OrigamiModel.java                 # 折纸模型(核心数据结构)
│   │   ├── OriVertex.java                    # 顶点
│   │   ├── OriEdge.java                      # 边
│   │   ├── OriHalfedge.java                  # 半边
│   │   ├── OriFace.java                      # 面
│   │   ├── OriEdgesFactory.java              # 边工厂
│   │   ├── OriFacesFactory.java              # 面工厂
│   │   ├── OriVerticesFactory.java           # 顶点工厂
│   │   └── FaceOrderComparator.java          # 面序比较
│   ├── subface/                              # 子面分割
│   │   ├── SubFace.java                      # 子面
│   │   ├── SubFacesFactory.java              # 子面工厂
│   │   ├── SplitFacesToSubFacesConverter.java # 面→子面转换
│   │   └── FacesToCreasePatternConverter.java # 子面→CP转换
│   ├── foldability/                          # 平折性判定
│   │   ├── VertexFoldability.java            # 顶点级平折判定(核心)
│   │   ├── KawasakiTheorem.java              # Kawasaki定理 |M-V|=2
│   │   ├── MaekawaTheorem.java               # Maekawa定理 |M-V|=±2
│   │   ├── BigLittleBigLemma.java            # 大小小大引理
│   │   ├── GeneralizedBLBLemma.java          # 广义BLB引理
│   │   ├── AngleMinimalityHelper.java         # 角度最小化辅助
│   │   ├── MinimalAngleFolder.java           # 最小角度折叠
│   │   ├── MinimalAngleIndexManager.java     # 最小角度索引管理
│   │   ├── FoldabilityChecker.java           # 平折检查器
│   │   └── ring/                             # 环形数据结构
│   │       ├── RingArrayList.java
│   │       └── RingElement.java
│   ├── condfac/                              # 面约束/层关系
│   │   ├── StackConditionFactoryFacade.java  # 层约束工厂门面
│   │   ├── StackConditionOf3FaceFactory.java # 3面层约束
│   │   ├── StackConditionOf4FaceFactory.java # 4面层约束
│   │   └── OverlappingFaceIndexIntersectionFactory.java
│   ├── origeom/                              # 折叠几何
│   │   ├── OverlapRelation.java              # 重叠关系
│   │   ├── EstimationResult.java             # 估计结果
│   │   └── OriGeomUtil.java                  # 几何工具
│   ├── stackcond/                            # 层约束条件
│   │   ├── StackConditionOf3Faces.java
│   │   └── StackConditionOf4Faces.java
│   └── DeterministicLayerOrderEstimator.java # 确定性层序估计
├── src/main/java/oripa/domain/cptool/        # CP工具
│   ├── compgeom/                             # 计算几何
│   │   ├── AnalyticLine.java                 # 解析线
│   │   ├── SharedPointsMap.java              # 共享点映射
│   │   └── HashFactory.java                  # 哈希工厂
│   └── ...
├── src/main/java/oripa/persistence/          # 文件格式
│   └── foldformat/                           # FOLD格式
│       ├── FOLDFormat.java
│       ├── CreasePatternFOLDFormat.java
│       └── FoldedModelFOLDFormat.java
├── src/main/java/oripa/geom/                 # 几何基础
│   ├── GeomUtil.java
│   ├── Line.java
│   ├── Segment.java
│   ├── Triangle.java
│   ├── TriangleFace.java
│   └── SubFace.java
└── src/test/java/                            # 测试(含定理验证)
    └── domain/fold/foldability/
        ├── KawasakiTheoremTest.java
        ├── MaekawaTheoremTest.java
        └── VertexFoldabilityTest.java
```

### 关键函数签名

```java
// 折叠接口
Folder.fold(OrigamiModel model, double eps, EstimationType type) → Result

// 顶点平折判定
VertexFoldability.holds(OriVertex vertex) → boolean

// Kawasaki定理
KawasakiTheorem.holds(OriVertex vertex) → boolean

// Maekawa定理
MaekawaTheorem.holds(OriVertex vertex) → boolean

// 半邻接表模型
OrigamiModel.getVertices() → List<OriVertex>
OrigamiModel.getEdges() → List<OriEdge>
OrigamiModel.getFaces() → List<OriFace>

// 子面分割
SubFacesFactory.createSubFaces(OrigamiModel model) → SubFace[]

// 重叠关系
OverlapRelationFactory.create(model) → OverlapRelation
```

### 可参考的函数/模块

- **KawasakiTheorem.java**：纯数学判定，无外部依赖，可直接移植
- **MaekawaTheorem.java**：同上
- **VertexFoldability.java**：基于最小角度折叠的递归判定
- **OriVertex/OriEdge/OriFace**：基础几何数据结构
- **FOLDFormat**：.fold 文件格式解析
- **SubFacesFactory**：CP→子面分割，是我们 BP 移植的对照

---

## 2. DEFOX / step-folder — Flat-Folder 约束求解器

**仓库**：https://github.com/kei-morisue/step-folder
**语言**：JS/ES6 (Node.js worker)
**定位**：折纸图解编辑器，DEFOX 是其界面层

### 模块架构

```
step-folder/
├── src/
│   ├── flatfolder/                       # Flat-Folder 核心
│   │   ├── solver.js                     # 约束传播求解器(核心!)
│   │   │   ├── SOLVER.infer()           # 约束推理
│   │   │   └── SOLVER.propagate()       # BFS传播
│   │   ├── compute.js                    # Worker计算线程
│   │   │   ├── actions.setup()          # 构建约束映射
│   │   │   └── actions.doc_type_side_2_fold() # 文档→折叠
│   │   ├── constraints.js                # 约束类型定义
│   │   │   ├── CON.types                # [taco-taco, taco-tortilla, tortilla-tortilla, transitivity]
│   │   │   ├── CON.valid                # 合法配置表
│   │   │   ├── CON.implied              # 隐含映射
│   │   │   └── CON.build()              # 构建约束表
│   │   ├── math.js                       # 数学工具
│   │   │   ├── M.encode_order_pair()    # 对编码
│   │   │   └── M.decode()               # 对解码
│   │   ├── conversion.js                 # 格式转换
│   │   │   └── X.L_2_V_EV_EL()          # 线段→点/边
│   │   ├── io.js                         # 输入输出
│   │   │   └── IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE()
│   │   ├── node_Worker_polyfill/         # Worker polyfill
│   │   ├── solver2.js                    # 第二求解器
│   │   └── svg.js                        # SVG输出
│   ├── defox/                            # DEFOX 界面层
│   │   ├── draw.js                       # 绘图
│   │   ├── draw_lin.js                   # 线条绘图
│   │   ├── project.js                    # 投影
│   │   ├── segment.js                    # 分段
│   │   ├── scc.js                        # SCC求解
│   │   ├── step.js                       # 步骤管理
│   │   ├── gui/                          # GUI
│   │   └── page.js                       # 页面
│   ├── cyborg/                           # 另一个编辑器
│   └── linefolder/                       # Line-Folder
│       └── linear.js                     # 线性折叠
└── main.js
```

### 关键函数签名

```javascript
// 约束传播求解器
SOLVER.infer(type, F, BI, BA) → [[index, assignment], ...] | false
SOLVER.propagate(bi, a, BI, BF, BT, BA, FC, CF, CC) → [assignedIndices, ...] | []

// 约束表构建
CON.build() → void  // 构建 valid/implied 映射
CON.type_F_2_pairs(type, F) → [[A,B],[C,D],...]  // 约束→对

// Worker 计算
actions.doc_type_side_2_fold(doc, type, side) → {V, Vf, VK, EV, EA, EF, FV, FE, Ff}

// 格式转换
IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(doc, type, side)
X.L_2_V_EV_EL(lines) → [points, segments, edges, eps_i]
```

### 可参考的函数/模块

- **constraints.js** — 约束类型定义（4种面关系约束），纯数据驱动，可移植
- **solver.js** — BFS约束传播，是我们 BP 移植的对照
- **math.js** — encode/decode 编解码
- **conversion.js** — 线段→点/边转换

---

## 3. Oriedita — CP绘制+折叠模拟

**仓库**：https://github.com/oriedita/oriedita
**语言**：Java, Maven 5模块
**许可证**：LGPLv2.1
**作者**：开源社区 (基于 Orihime)

### 模块架构

```
oriedita/
├── origami/                          # 折叠引擎(核心)
│   ├── crease_pattern/               # 折痕图
│   │   ├── element/                  # 几何元素
│   │   │   ├── Line.java
│   │   │   ├── Point.java
│   │   │   ├── Polygon.java
│   │   │   └── Circle.java
│   │   ├── FoldingException.java
│   │   ├── FlatFoldabilityViolation.java
│   │   ├── OritaCalc.java
│   │   └── worker/
│   │       ├── FoldedFigure_Worker.java
│   │       └── foldlineset/          # 折线集处理
│   │           ├── Check1-4.java     # 检查规则
│   │           └── Fix1-2.java       # 修复规则
│   ├── folding/                      # 折叠
│   │   ├── algorithm/
│   │   │   ├── italiano/             # Italiano算法
│   │   │   │   ├── ItalianoAlgorithm.java
│   │   │   │   ├── ReactiveItalianoAlgorithm.java
│   │   │   │   └── ReductionItalianoAlgorithm.java
│   │   │   └── swapping/             # 面交换算法
│   │   │       ├── SwappingAlgorithm.java
│   │   │       └── SubFaceSwappingAlgorithm.java
│   │   ├── element/
│   │   │   ├── Face.java
│   │   │   └── SubFace.java
│   │   ├── permutation/              # 排列枚举
│   │   │   ├── ChainPermutationGenerator.java
│   │   │   └── combination/
│   │   │       ├── CombinationGenerator.java
│   │   │       ├── Constraint.java
│   │   │       └── TernaryConstraint.java
│   │   ├── FoldedFigure.java         # 折叠结果
│   │   └── util/
│   │       ├── EquivalenceCondition.java
│   │       └── SortingBox.java
│   └── data/
│       ├── quadTree/                 # 四叉树
│       │   ├── QuadTree.java
│       │   └── collector/            # 收集器
│       └── symmetricMatrix/          # 对称矩阵
│           ├── SparseSymmetricMatrix.java
│           └── GiantArray.java
├── oriedita-data/                    # 数据层
│   ├── editor/
│   │   ├── canvas/                   # 画布
│   │   ├── export/                   # 导出器
│   │   │   ├── CpExporter.java
│   │   │   ├── FoldExporter.java
│   │   │   ├── ObjImporter.java
│   │   │   └── ...
│   │   ├── save/                     # 保存格式
│   │   │   ├── Save.java
│   │   │   ├── SaveV1_0.java
│   │   │   └── OrieditaFoldFile.java
│   │   └── service/                  # 服务层
│   │       ├── FoldingService.java
│   │       └── AnimationService.java
├── oriedita-common/                  # 公共层
│   ├── editor/
│   │   ├── canvas/                   # 画布抽象
│   │   │   ├── FoldLineAdditionalInputMode.java
│   │   │   ├── MouseMode.java
│   │   │   └── LineStyle.java
│   │   ├── drawing/                  # 绘图
│   │   │   └── tools/Camera.java
│   │   └── service/                  # 公共服务
│   └── common/
│       └── converter/                # 类型转换
├── oriedita-ui/                      # UI层
└── pom.xml
```

### 关键函数签名

```java
// 折叠
FoldedFigure fold(OrigamiModel model) → FoldedFigure

// 平折判定
OritaCalc.calculate(model) → OritaCalcResult

// 算法
ItalianoAlgorithm.solve(model) → FoldResult
SwappingAlgorithm.swap(faces) → SubFace[]

// 排列枚举
PermutationGenerator.generate(assignments) → List<Permutation>
ChainPermutationGenerator.generate(chains) → List<ChainPermutation>

// 导出
CpExporter.export(model) → byte[]
FoldExporter.export(model) → FOLDFormat
```

### 可参考的模块

- **quadTree** — 四叉树碰撞检测（高效重叠检测）
- **symmetricMatrix** — 稀疏对称矩阵（可用于 CSP 求解器）
- **foldlineset/Check1-4** — 折线检查规则（平折性验证）
- **export/** — 多种文件格式导出器

---

## 4. Origami Simulator — WebGL 实时折叠模拟

**仓库**：https://