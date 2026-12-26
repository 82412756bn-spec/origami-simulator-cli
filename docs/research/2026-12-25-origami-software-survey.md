---
date: 2026-12-25
source: ~/文档/Unbuntu_system/origami-survey/origami-software-survey.md
status: reference
---

# 11 款折纸软件深度模块分析

> 来源：文成纸艺「折纸辅技」微信文章（2024-12-25 下载）
> 分析目的：以逆向工程方式，从模块和函数层级理解各项目的架构，为参考/改造提供可控路径

---

## 1. ORIPA（筑波大学，三谷纯）

**定位**：经典折痕图绘制 + 折叠计算
**语言**：Java (Swing)
**许可证**：GPL v3
**源码**：https://github.com/oripa/oripa

### 模块结构（435 个 .java 文件）

```
oripa/
├── src/main/java/oripa/domain/          # 核心领域层（重点）
│   ├── fold/                            # 折叠引擎（核心中的核心）
│   │   ├── Folder.java                  # 折叠接口: fold(OrigamiModel, eps, EstimationType)
│   │   ├── SimpleFolder.java            # 简化折叠器
│   │   ├── AssignedModelFolder.java     # 有山谷分配折叠
│   │   ├── UnassignedModelFolder.java   # 无分配折叠
│   │   ├── AssignmentEnumerator.java    # 山谷分配枚举器
│   │   ├── LayerOrderEnumerator.java    # 层序枚举器
│   │   ├── LayerOrderRule.java          # 层序规则
│   │   ├── TransitivityChecker.java     # 传递性检查
│   │   ├── FoldedModel.java             # 折叠结果模型
│   │   ├── EstimationResultRules.java   # 估算规则
│   │   ├── ErrorAllowedFolder.java      # 允许误差的折叠
│   │   ├── DeterministicLayerOrderEstimator.java
│   │   ├── FaceDisplayModifier.java     # 面显示修饰
│   │   ├── FolderFactory.java           # 工厂
│   │   │
│   │   ├── foldability/                 # 平折性判定（定理层）
│   │   │   ├── VertexFoldability.java   # 顶点平折性测试（核心算法）
│   │   │   ├── MaekawaTheorem.java      # Maekawa 定理 |M-V|=2
│   │   │   ├── KawasakiTheorem.java     # Kawasaki 定理 Σ(交替角)=180°
│   │   │   ├── BigLittleBigLemma.java   # 大小大小引理
│   │   │   ├── GeneralizedBLBLemma.java # 广义大小大小引理
│   │   │   ├── MinimalAngleFolder.java  # 最小角折叠
│   │   │   ├── AngleMinimalityHelper.java
│   │   │   ├── MinimalAngleIndexManager.java
│   │   │   ├── FoldabilityChecker.java  # 平折性检查器
│   │   │   ├── BoundaryCount.java       # 边界计数
│   │   │   ├── FaceIsConvex.java        # 面凸性检查
│   │   │   ├── LineGap.java             # 线间隙
│   │   │   ├── ring/                    # 环形数据结构
│   │   │   │   ├── RingArrayList.java
│   │   │   │   └── RingElement.java
│   │   │
│   │   ├── halfedge/                    # 半边数据结构
│   │   │   ├── OrigamiModel.java        # 折纸模型（核心数据结构）
│   │   │   ├── OrigamiModelFactory.java
│   │   │   ├── OriVertex.java           # 顶点
│   │   │   ├── OriEdgesFactory.java
│   │   │   ├── OriEdge.java             # 边
│   │   │   ├── OriFace.java             # 面
│   │   │   ├── OriFacesFactory.java
│   │   │   ├── OriHalfedge.java         # 半边
│   │   │   ├── OriVerticesFactory.java
│   │   │   ├── FaceOrderComparator.java
│   │   │   ├── ModelComponentExtractor.java
│   │   │   └── ModelType.java
│   │   │
│   │   ├── subface/                     # 子面分割
│   │   │   ├── SubFace.java
│   │   │   ├── SubFacesFactory.java
│   │   │   ├── SplitFacesToSubFacesConverter.java
│   │   │   ├── FacesToCreasePatternConverter.java
│   │   │   ├── ParentFacesCollector.java
│   │   │   ├── StackConditionAggregate.java
│   │   │   └── SubfacesOneTimeFactory.java
│   │   │
│   │   ├── stackcond/                   # 堆叠条件
│   │   │   ├── StackConditionOf3Faces.java
│   │   │   └── StackConditionOf4Faces.java
│   │   │
│   │   ├── condfac/                     # 条件工厂
│   │   │   ├── FaceToSubfacesFactory.java
│   │   │   ├── StackConditionFactoryFacade.java
│   │   │   ├── StackConditionOf3FaceFactory.java
│   │   │   ├── StackConditionOf4FaceFactory.java
│   │   │   ├── FaceIndicesOnHalfEdgeFactory.java
│   │   │   ├── OverlappingFaceIndexIntersectionFactory.java
│   │   │   └── RelationPathEnumerator.java
│   │   │
│   │   └── origeom/                     # 折叠几何
│   │       ├── EstimationResult.java
│   │       ├── OriGeomUtil.java
│   │       ├── OverlapRelation.java
│   │       └── OverlapRelationValues.java
│   │
│   ├── cptool/                          # CP 工具
│   │   ├── compgeom/                    # 计算几何
│   │   │   ├── AnalyticLine.java
│   │   │   ├── SharedPointsMap.java
│   │   │   └── SharedPointsMapFactory.java
│   │
│   ├── paint/                           # 绘制模块
│   │   ├── addvertex/                   # 添加顶点
│   │   ├── deleteline/                  # 删除线
│   │   ├── deletevertex/                # 删除顶点
│   │   ├── line/                        # 绘制线
│   │   ├── linetoline/                  # 线到线
│   │   ├── linetype/                    # 线类型
│   │   ├── outline/                     # 轮廓
│   │   └── selectline/                  # 选择线
│   │
│   └── cutmodel/                        # 裁剪模型
│       ├── CutModelOutlinesFactory.java
│       └── CutModelOutlinesHolder.java
│
├── src/main/java/oripa/persistence/     # 文件持久化
│   └── foldformat/                      # FOLD 格式
│       ├── FOLDFormat.java
│       ├── CreasePatternFOLDFormat.java
│       ├── FoldedModelFOLDFormat.java
│       ├── AssignmentConverter.java
│       ├── CreasePatternElementConverter.java
│       ├── FoldedModelElementConverter.java
│       ├── FaceMaker.java
│       ├── Frame.java
│       └── Geometry.java
│
├── src/main/java/oripa/geom/            # 基础几何
│   ├── GeomUtil.java
│   ├── Line.java
│   ├── Segment.java
│   ├── Ray.java
│   ├── Polygon.java
│   ├── RectangleDomain.java
│   ├── TwoEarTriangulation.java
│   ├── OriEdge.java
│   ├── OriFace.java
│   ├── OriHalfedge.java
│   ├── OriVertex.java
│   └── SubFace.java
│
├── src/main/java/oripa/gui/             # GUI 层
│   ├── presenter/                       # 控制器
│   │   ├── creasepattern/               # CP 绘制控制器
│   │   ├── estimation/                  # 折叠估算控制器
│   │   └── foldability/                 # 平折性检查控制器
│   └── view/                            # 视图
│       └── foldability/
│
└── src/                                 # 旧代码（待清理）
    ├── ORIPA.java                       # 主入口
    ├── Folder.java                      # 旧折叠器
    ├── MainFrame.java                   # 主窗口
    ├── ModelViewFrame.java              # 3D 预览窗口
    ├── RenderFrame.java                 # 渲染窗口
    └── Exporter*.java                   # 导出器 (CP/DXF/EPS/OBJ/SVG/XML)
```

### 关键函数签名（逆向推断）

| 文件 | 关键函数 | 功能 |
|---|---|---|
| Folder.java | `fold(OrigamiModel, double eps, EstimationType)` | 折叠主入口 |
| VertexFoldability.java | `holds(OriVertex)` | 顶点平折性判定 |
| MaekawaTheorem.java | `holds(OriVertex)` | Maekawa 定理检查 |
| KawasakiTheorem.java | `holds(OriVertex)` | Kawasaki 定理检查 |
| MinimalAngleFolder.java | `foldPartially(Ring, int, IndexManager)` | 最小角折叠操作 |
| OrigamiModel.java | (内部) | 半边折纸模型核心数据结构 |
| SubFacesFactory.java | (内部) | 面分割为子面 |
| OverlapRelationFactory.java | (内部) | 重叠关系计算 |
| FaceOrderComparator.java | `compare(OriFace, OriFace)` | 层序比较 |
| SimpleFolder.java | (内部) | 简化折叠计算 |

### 与我们项目的关系

**可参考的模块**：
1. `fold/foldability/` — 顶点平折性判定（Maekawa/Kawasaki/最小角折叠）
2. `fold/halfedge/` — 半边数据结构（OrigamiModel, OriVertex, OriEdge, OriFace）
3. `fold/subface/` — 面分割为子面
4. `fold/origeom/` — 重叠关系计算
5. `persistence/foldformat/` — FOLD 格式读写

**不可直接复用的**：
- GUI 层（Java Swing，完全不同的前端技术栈）
- 绘制模块（paint/）
- 文件导入器（Loader*.java）

---

## 2. ORIEDITA（开源社区，基于 Orihime）

**定位**：高性能折痕图绘制 + 折叠模拟 + CP/FOLD 格式支持
**语言**：Java (Maven 多模块)
**许可证**：未明确（社区维护）
**源码**：https://github.com/oriedita/oriedita

### 模块结构（435 个 .java 文件）

```
oriedita/
├── origami/                     # 折叠引擎（核心）
│   ├── crease_pattern/          # 折痕图
│   │   ├── element/             # 基本几何元素
│   │   │   ├── Point.java
│   │   │   ├── Line.java
│   │   │   ├── LineSegment.java
│   │   │   ├── Polygon.java
│   │   │   ├── Rectangle.java
│   │   │   ├── Circle.java
│   │   │   └── StraightLine.java
│   │   ├── FoldLineSet.java
│   │   ├── LineSegmentSet.java
│   │   ├── PointSet.java
│   │   ├── PointLineMap.java
│   │   ├── OritaCalc.java       # 折纸计算核心
│   │   ├── FlatFoldabilityViolation.java
│   │   ├── FoldingException.java
│   │   └── worker/              # 折痕图工作器
│   │       ├── FoldedFigure_Worker.java
│   │       ├── FoldedFigure_Configurator.java
│   │       ├── LineSegmentSetWorker.java
│   │       ├── WireFrame_Worker.java
│   │       ├── foldlineset/
│   │       │   ├── Check1-4.java
│   │       │   ├── Fix1-2.java
│   │       │   ├── BranchTrim.java
│   │       │   └── OrganizeCircles.java
│   │       └── linesegmentset/
│   │           ├── IntersectDivide.java
│   │           ├── OverlappingLineRemoval.java
│   │           └── GetBoundingBox.java
│   │
│   ├── folding/                 # 折叠模拟
│   │   ├── FoldedFigure.java    # 折叠结果
│   │   ├── HierarchyList.java
│   │   ├── element/
│   │   │   ├── Face.java
│   │   │   └── SubFace.java
│   │   ├── algorithm/
│   │   │   ├── AdditionalEstimationAlgorithm.java
│   │   │   ├── italiano/        # Italiano 算法族
│   │   │   │   ├── ItalianoAlgorithm.java
│   │   │   │   ├── ReactiveItalianoAlgorithm.java
│   │   │   │   ├── ReductionItalianoAlgorithm.java
│   │   │   │   ├── RestorableItalianoAlgorithm.java
│   │   │   │   └── TraceableItalianoAlgorithm.java
│   │   │   └── swapping/        # 子面交换算法
│   │   │       ├── SubFaceSwappingAlgorithm.java
│   │   │       └── SwappingAlgorithm.java
│   │   ├── permutation/         # 排列组合
│   │   │   ├── ChainPermutationGenerator.java
│   │   │   ├── PermutationGenerator.java
│   │   │   ├── PairGuide.java
│   │   │   └── combination/
│   │   │       ├── CombinationGenerator.java
│   │   │       ├── Constraint.java
│   │   │       ├── TernaryConstraint.java
│   │   │       └── QuaternaryConstraint.java
│   │   ├── constraint/
│   │   │   └── CustomConstraint.java
│   │   └── util/
│   │       ├── AverageCoordinates.java
│   │       ├── EquivalenceCondition.java
│   │       ├── IBulletinBoard.java
│   │       ├── SortingBox.java
│   │       └── WeightedValue.java
│   │
│   ├── data/                    # 数据结构
│   │   ├── ListArray.java
│   │   ├── StackArray.java
│   │   ├── quadTree/            # 四叉树
│   │   │   ├── QuadTree.java
│   │   │   ├── QuadTreeItem.java
│   │   │   ├── StaticMinHeap.java
│   │   │   ├── adapter/         # 适配器
│   │   │   ├── collector/       # 收集器
│   │   │   └── comparator/      # 比较器
│   │   └── symmetricMatrix/     # 对称矩阵
│   │       ├── SymmetricMatrix.java
│   │       ├── SparseSymmetricMatrix.java
│   │       ├── ArraySymmetricMatrix.java
│   │       ├── BitmapSymmetricMatrix.java
│   │       └── GiantArray.java
│   │
│   └── Epsilon.java             # 精度常数
│
├── oriedita-common/             # 通用模块
│   ├── editor/
│   │   ├── AbstractModel.java
│   │   ├── Foldable.java
│   │   ├── FrameProvider.java
│   │   ├── canvas/
│   │   │   ├── FoldLineAdditionalInputMode.java
│   │   │   ├── LineStyle.java
│   │   │   ├── MouseMode.java
│   │   │   ├── MouseWheelTarget.java
│   │   │   └── animation/       # 动画
│   │   │       ├── Animation.java
│   │   │       ├── LinearInterpolation.java
│   │   │       └── EaseOutInterpolation.java
│   │   ├── drawing/
│   │   │   └── tools/
│   │   │       └── Camera.java
│   │   ├── service/             # 服务层
│   │   │   ├── AnimationService.java
│   │   │   ├── FoldingService.java
│   │   │   ├── ResetService.java
│   │   │   ├── TaskExecutorService.java
│   │   │   └── ButtonService.java
│   │   ├── exception/
│   │   └── text/
│   │   └── tools/               # 工具函数
│   └── converter/               # 类型转换器
│
├── oriedita-data/               # 数据持久化
│   ├── editor/
│   │   ├── AnimationDurations.java
│   │   ├── Animations.java
│   │   ├── canvas/
│   │   │   ├── CreasePattern_Worker.java
│   │   │   └── TextWorker.java
│   │   ├── colors/
│   │   ├── databinding/         # 数据绑定
│   │   ├── export/              # 导出
│   │   │   ├── CpExporter.java
│   │   │   ├── CpImporter.java
│   │   │   ├── FoldExporter.java
│   │   │   ├── FoldImporter.java
│   │   │   ├── ObjImporter.java
│   │   │   ├── OrhExporter.java
│   │   │   ├── OriExporter.java
│   │   │   └── OriImporter.java
│   │   ├── folded_figure/
│   │   ├── handler/
│   │   ├── json/
│   │   ├── save/                # 保存
│   │   │   ├── Save.java
│   │   │   ├── SaveV1_0.java
│   │   │   ├── SaveV1_1.java
│   │   │   ├── OrieditaFoldFile.java
│   │   │   └── FileVersionTester.java
│   │  