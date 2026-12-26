# 模块与函数地图（MODULE-MAP）

> 基于 2026-12-26 v2.137.5 的 `src/`（169 个 js / 44,166 行）自动扫描（exports / 顶层函数 / class+方法）后人工整理。
> 只列「对外导出 / 主要函数」；私有小助手（`_` 开头、未导出）从略。

## 0. 分层总览

```
src/index.js  (Commander CLI, 1,139L)
   ├─ src/commands/* (30 文件, 7,078L)  ── 46 条命令的注册 + 实现
   ├─ src/utils/*    (37 文件, 14,937L) ── 核心：分析器 / 校验 / 模拟 / 渲染 / 格式工具
   ├─ src/boxpleat/* (8 文件 1,597L + bp/ 51 文件 + bp/sweep/ 18 文件) ── BP Studio 移植
   ├─ src/solver/defox/* (12 文件 2,889L) ── DEFOX flat-folder（faceOrders 求解）
   ├─ src/templates/packaging/* (3 文件) ── 包装箱模板 / 材料 / 校验
   ├─ src/api/* (2 文件, 750L) ── REST + WebSocket
   └─ src/mcp/server.js (413L) ── MCP stdio server
```

---

## 1. CLI 入口层

### `src/index.js` (1,139L)
Commander program；**内联**注册 11 条命令：`load` `list` `presets` `screenshot` `simulate` `view` `export` `record` `batch` `verify` `config`
导出：`PRESETS, PRESET_IDS, LEGACY_PRESETS, getPresetById, getPresetFile, buildPresetUrl, launchBrowser, waitForPageReady, BASE_URL, VERSION`

### `src/commands/`（30 文件）

| 文件 | 行 | 导出 | 命令 | 作用 |
|---|---:|---|---|---|
| `analyze.js` | 482 | `registerAnalyzeCommand`, `analyzeFile`, `printReport` | `analyze` | FOLD 本地分析主命令 |
| `bind.js` | 358 | `registerBindCommand`, `addBinding`… | `bind` | 把图片绑到折纸面（artwork binding）|
| `deliver.js` | 946 | `registerDeliverCommand`, `deliverFold`, `buildAnimationSvg`, `buildStepsSvg`, `buildPreviewHtml`, `buildFrames`, `makeFrameFn`, `pickStepIndices`, `boundsOfFrames`, `makeTransform`, `drawFrame`, `buildVideoHtml`, `renderVideo`, `generateInput`, `DEFAULTS` | `deliver` | .fold → 动画 SVG + 步骤图 + preview + 可选 mp4 |
| `dieline.js` | 305 | `registerDielineCommand`, `parseDieline`, `exportDieline`, `validateDieline`, `dielineInfo` | `dieline` | 刀模 parse / export / validate |
| `fold-batch.js` | 402 | `registerBatchAnalyzeCommand`, `toJUnitXML`, `expandInputs`, `CHECKS` | `batch-analyze` | 批量分析 + JUnit XML（CI）|
| `fold-crane.js` | 239 | `registerCraneWebGLCommand`, `generateCraneWebGL`, `animate` | `crane` | 传统鹤专用 3D 预览 |
| `fold-deep.js` | 175 | `registerKawasakiCommand`, `registerMaekawaCommand`, `registerSelfintersectionCommand`, `registerMvalternationCommand` | `kawasaki`/`maekawa`/`selfintersection`/`mvalternation` | 4 个几何判据子命令 |
| `fold-diff.js` | 81 | `registerDiffCommand` | `diff` | 两份 FOLD 比较 |
| `fold-helpers.js` | 105 | `runWithFold`, `runWithFoldJson`, `FoldAnalyzer` | — | 统一的读文件 + 建 analyzer 包装 |
| `fold-merge.js` | 103 | `registerMergeCommand` | `merge` | 三方 merge |
| `fold-obj.js` | 60 | `registerOBJCommand` | `obj` | 导出 OBJ/MTL |
| `fold-simulate-anim.js` | 217 | `renderAnimation`, `renderFrameSVG` | — | 折叠帧的 SVG 渲染（动画 html 用）|
| `fold-simulate.js` | 203 | `registerFoldCommand`, `computeZRange` | `fold` | 本地折叠模拟（kinematic / spring-mass）|
| `fold-solve-mv.js` | 93 | `registerSolveMvCommand`, `scoreWithAnalyzer` | `solve-mv` | M/V 赋值求解 CLI（接 `boxpleat/assignment.js`）|
| `fold-stl.js` | 59 | `registerStlCommand` | `stl` | 导出 STL |
| `fold-summary.js` | 24 | `registerSummaryCommand` | `summary` | `analyze --summary` 别名 |
| `fold-v2.js` | 182 | `registerV2Commands` | `v2detect`/`v2validate`/`v2upgrade`/`v2downgrade` | FOLD v2.0 迁移 |
| `fold-validate.js` | 49 | `registerValidateCommand` | `validate` | analyze 输出 schema 校验别名 |
| `fold-visualize.js` | 34 | `registerVisualizeCommand` | `visualize` | HTML 报告别名 |
| `fold-webgl.js` | 478 | `registerWebGLCommand`, `generateWebGLHTML`, `createMesh`, `animate`, `prepareGeometry` | `webgl` | Three.js 交互 3D 预览 + `--frames` 动画 |
| `generate.js` | 762 | `registerGenerateCommand`, `generatePattern`, `generateFromFoldData`, `verifyArtifacts`, `printReport`, `PATTERNS`, `PATTERN_NAMES` | `generate` | 预设生成 + A–F 判据校验 |
| `intent.js` | 39 | `registerIntentCommand` | `intent` | 文本意图 → family/motif |
| `layer-order.js` | 101 | `registerLayerOrderCommand`, `parseFOArg` | `layer-order` | DEFOX flat-folder 求 faceOrders（`--from-fo` / `--verify`）|
| `likeness.js` | 192 | `registerLikenessCommand`, `computeLikeness` | `likeness` | 「像不像」剪影相似度（Dice）|
| `mcp.js` | 27 | `registerMcpCommand` | `mcp` | MCP server 启动 |
| `pipeline.js` | 196 | `registerPipelineCommand`, `runPipeline`, `detectCurved`, `gate` | `pipeline` | 8 门验证管线 |
| `remote-verify.js` | 146 | `registerRemoteVerifyCommand`, `verifyRemote` | `remote-verify` | 载入 origamisimulator.org 验证 |
| `render.js` | 292 | `registerRenderCommand` … | `render` | Three.js PBR 渲染（mockup）|
| `serve.js` | 152 | `registerServeCommand`, `attachRequestLogger`, `appendSignal` | `serve` | REST API server |
| `template.js` | 606 | `registerTemplateCommand` … | `template` | 包装箱模板 generate / deliver / info |

---

## 2. 核心分析 / 校验（`src/utils/`）

| 文件 | 行 | 导出（要点） | 作用 |
|---|---:|---|---|
| `fold-analyzer.js` | 3,211 | `FoldAnalyzer`（68 方法：`analyze` `basicAnalysis` `structureAnalysis` `validateFlatFoldability` `detectSymmetry` `classifyPattern` `qualityAnalysis` `analyzeLayers` `analyzeMaekawa` `strictKawasaki` `analyzeAlternatingMV` `analyzeSelfIntersection` `analyzeCompleteSelfIntersection` `analyzeFoldOrder` `analyzeStrain` `findTJunctions`/`findIsolatedVertices`/`findStretchedFaces`/`analyzeHoles`/`analyzeFaceNormals` `_buildBVH`/`_queryBVH`/`analyzeSelfIntersectionBVH` `toVisualReport` …） | **核心分析器**（本地，无浏览器）：12 类分析字段 |
| `crease-pattern-2d.js` | 780 | `detectCreaseCrossings` `splitCreasesAtCrossings` `extractPlanarFaces` `computeVerticesEdges` `collapseDuplicateEdges` `vertexAngles` `checkLocalFlatFoldability` `convexHull` `computeSheetBoundaryVertices` `segmentsOverlap` … | 2D 折痕图几何：交叉检测/拆分、面提取 |
| `crease-pattern-validator.js` | 600 | `CreasePatternValidator`（`validate` `validateFormat` `validateMaekawaTheorem` `validateKawasakiTheorem` `validateFaces` `validateFaceOrders` `validateEdgeOrders` `generateReport`）| FOLD 规范校验（含 faceOrders 语法）|
| `crease-pattern-normalizer.js` | 730 | `normalizeCreasePattern` `dedupeVertices` `balanceMountainValley` `fixArtificialBoundaryEdges` `extractPlanarFaces` `createSeededRandom` | 归一化（去重、谷山平衡、补边界）|
| `crease-pattern-factory.js` | 334 | `PATTERNS` `PATTERN_NAMES` `getPattern` `generateRaw` `buildParams` `describePatterns` | 预设 pattern 工厂 |
| `crease-faces.js` | 152 | `extractFacesByCreaseExtension` `convexHullIndices` `clipToHull` | 按折痕延展出面 |
| `svg-crease-parser.js` | 483 | `parseSvgCreasePaths` `parsePathData` `matchSvgToFold` `checkSvgGeometry` `estimateTransform` | SVG↔FOLD 一致性校验（**非** SVG 导入）|
| `face-overlap.js` | 284 | `detectFaceOverlaps` `clipPolygon` `polyArea` `convexHull` `isSimplePolygon` | 2D 两两面重叠检测（G5b）|
| `face-orders.js` | 75 | `analyzeFaceOrders` | faceOrders 自洽检查（invalid/self/conflict/cycle）|
| `fold-diff.js` | 560 | `FoldDiff`, `renderText`, `renderHTML` | FOLD 差异比较 |
| `fold-merge.js` | 563 | `FoldMerge`, `renderText`, `renderJSON` | FOLD 三方 merge |
| `fold-v2.js` | 436 | `FoldV2`（detect/isV2/validate/upgrade/downgrade/summary）| FOLD v1↔v2 迁移 |
| `fold-stl-exporter.js` | 274 | `FoldSTLExporter` | FOLD → STL |
| `fold-obj.js` | 344 | `FoldOBJExporter` | FOLD → OBJ/MTL |

---

## 3. 求解器（SOLVER）

### 3.1 `src/solver/defox/` — DEFOX flat-folder（MIT，vendored）

| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `index.js` | 272 | `computeFaceOrders`, `inferFaceOrders`, `faceOrdersToBA0`（内部 `buildContext`/`faceKey`/`remapFO`）| **对外 API**：EA→faceOrders；部分 FO→补全/校验；面号映射 |
| `solver.js` | 307 | `SOLVER`：`infer` `propagate` `get_components` `guess_vars` `EF_EA_Ff_BF_BI_2_BA0` `initial_assignment` `solve` `error_faces` | 3-state CSP 求解核心 |
| `conversion.js` | 887 | `X`：`L_2_V_EV_EL` `V_EV_2_VV_FV` `EV_FV_2_EF_FE` `EF_FV_P_SP_SE_CP_SC_2_CF_FC` `EF_SP_SE_CP_CF_2_BF` `BF_BI_EF_SE_CF_SC_2_BT` `FC_BF_BI_BT_2_CC` `BF_GB_GA_GI_2_edges` `edges_Ff_2_FO` `V_FV_EV_EA_2_Vf_Ff` … | 几何/拓扑/cell 图/约束构建 |
| `constraints.js` | 106 | `CON`（4 类约束表 + `build()` 预计算）| 约束定义 |
| `io.js` | 296 | `IO`：`doc_type_side_2_V_VV_EV_EA_EF_FV_FE` `FOLD_2_V_EV_EA_VV_FV` `CP_2_L` `SVG_2_L` `OPX_2_L` | FOLD/cp/svg/opx 读入 |
| `math.js` | 276 | `M` | 向量/工具 |
| `note.js` | 133 | `NOTE` | 日志占位 |
| `avl.js` | 267 | `AVL` | AVL 树（sweep 用）|
| `parallel.js` | 33 | `PAR` | worker 消息（未使用）|
| `svg.js` | 141 | `SVG` | SVG 工具（io.js 引用）|
| `nath.js` | 97 | `N` | 数值小工具（UI 层摘出）|
| `solver2.js` | 86 | `SOL2`：`align_face` `align_edge` `additional_assignment` `get_assign` | 部分层序对齐扩散（UI 层摘出）|

### 3.2 `src/boxpleat/assignment.js`（453L）
`solveAssignment`（M/V 赋值 CSP：Maekawa+Kawasaki+BLB+T 型 + 全局一致性 MRV 回溯）、`applyAssignment`、
`analyzeVertex` `enumerateVertexPatterns` `kawasakiCheck` `bigLittleBigOK` `combinations` `incidentEdges` `isBorderEdge` `rayAngles`

### 3.3 折叠模拟器（`src/utils/`）
| 文件 | 行 | 类/导出 | 作用 |
|---|---:|---|---|
| `fold-simulator.js` | 335 | `FoldSimulator`（`simulate` `simulateFrames` `buildAdjacency` `buildSpanningTree` `applyTransformsToVertices` `buildResultFOLD`）| v2.27 tree-kinematic（环 CP 近似）|
| `spring-mass-solver.js` | 457 | `SpringMassSolver`（`solve` `simulate` `simulateFrames` `projectEdgeLength` `applyBendingRotation` `projectBendConstraint`）| v2.28 PBD（cyclic）|
| `gpu-pbd-solver.js` | 570 | `GPUPBDSolver`（`isSupported` `init` `createPipelines` `solve` `simulate`）| v2.41 WebGPU PBD |

---

## 4. BoxPleat（BP Studio）移植 — `src/boxpleat/`

### 4.1 顶层（8 文件）
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `assignment.js` | 453 | 见 3.2 | M/V 赋值 CSP |
| `report-verdict.js` | 103 | `computeSampleVerdict` `computeBatchVerdict` `formatBatchVerdictLine` | 报告结论纯函数 |
| `survivor-baseline.js` | 130 | `buildSurvivorBaseline` `neutralizeToSolverCheckSet` `deepCopyPreservingSignedZero` | 复核基线口径 |
| `stickfigure.js` | 182 | `StickFigure` | COrigami 输入：语义 stick figure |
| `grid-size.js` | 95 | `computeGridSize` `riverNeighbours` | 格子尺寸 |
| `packing.js` | 285 | `flapRects` `packRectangles` `expandPacking` `hingeSegments` `hingeComponents` `findConnectedPacking` `packingToString` | 矩形 packing |
| `solving.js` | 146 | `rectangleStraightSkeleton` `regionsFromLabels` `buildPackingCP` | packing → CP（step1）|
| `pleats.js` | 211 | `splitGridLines` `candidateSegments` `filterPleatCandidates` `buildPleats` `pkey` | pleats 构造（step2，前 3/5 步）|

### 4.2 `boxpleat/bp/`（51 文件）按子层
| 子层 | 文件 | 作用 |
|---|---|---|
| 几何/数值 | `geometry.js`(Point/Vector/Matrix/Line/…) · `float.js` · `fraction.js`(Fraction) · `direction.js` · `rectangle.js` · `pointInPolygon.js` · `path.js` | BP 的几何原语 |
| 树/节点 | `tree.js`(buildTree/BPNode/getLCA) · `nodeSet.js`(NodeSet) · `aabb.js`/`aabbSide.js` · `heap.js`/`binaryHeap.js`/`mutableHeap.js` | flap 树、最近公共祖先、AABB |
| 结点 | `junctionTask.js`(computeJunctions…) · `junction.js` · `validJunction.js` · `invalidJunction.js` · `validity.js`(checkValidity/quadrantIsValid…) | 找 junction / 合法性 |
| 象限 | `quadrant.js`(Quadrant) · `quadrantGroup.js` · `quadrantUtil.js` · `leafGroup.js` · `rawPiece.js` · `hingeSegment.js` | 象限/叶子组/原始 piece |
| 拉伸 | `stretch.js`(buildStretches/grouping/checkGeometricalCovering) · `subdivide.js` · `bands.js` · `regularization.js` | stretch 分组/正则化 |
| 配置 | `configuration.js`(Repository/Configuration/Pattern/Device/Partition/PositioningContext/`singleConfigGenerator`/`deviceGenerator`/`singleJunctionPositioner`/`configFilter`) · `generalContext.js`(GeneralConfigGeneratorContext/generalConfigGenerator/`_makeRelayedJoin`) · `plan.js`(createPlans/createJointPlans/STRUCTURES/RELAY_RANK) · `jointPositioner.js` · `spanBound.js` | CP 配置/pattern 搜索 |
| join | `joiner.js`(Joiner/Joinee/JoinLogic/SimpleJoinLogic/fanJoin/getJoinCandidates) · `gadget.js`(Piece/Gadget/AddOn) · `relay.js`(relayOntoKept) · `splitJoin.js` · `combine.js`(combineContour/tryInsert) · `carve.js` · `invasion.js` · `glue.js` · `gops.js` | 连接 gadget / 轮廓合并 |
| sweep | `sweep/sweepLine.js` · `intersector.js` · `generalIntersector.js` · `aaUnion.js` · `generalUnion.js` · `rrIntersection.js` · `arcSegment.js`/`arcChainer.js`/`lineSegment.js`/`segment.js` · `chainer.js` · `statusBST.js` · `heap.js` · `events.js` · `aaEventProvider.js`/`generalEventProvider.js` · `generalComparators.js` · `stacking.js` | BP 的 sweep-line 布尔运算 |
| trace | `trace.js`(Trace) · `traceContext.js`(TraceContext) · `repoTrace.js`(RepoTrace) · `contourExpand.js` · `faces.js`(FaceMap/resolveAxes) | 轮廓追踪→contour |
| 状态 | `state.js`(State/resetState) · `debug.js` | 全局状态/断言 |

---

## 5. 生成器（`src/*.js` 顶层）
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `crease-pattern-generator-v3.js` | 1,412 | `CreasePatternGeneratorV3`（generateStarTessellation / generateFishBase22 / generateTigerBase22 / generateTrueBirdBase / generateCraneBase / generateMiuraOri / validate / generateSVG / saveFOLD …）| 主生成器 v3（含面/边框构造）|
| `crease-pattern-generator.js` | 244 | `CreasePatternGenerator` | 旧生成器 |
| `radial-origami-generator.js` | 687 | `RadialOrigamiGenerator`（generateRadialStar / generateUrchin / generateSnowflake / generateSimpleCrane / generateRings8 / generateCurvedSquareWeave）| 径向生成器 |
| `modular-origami-generator.js` | 515 | `ModularOrigamiGenerator` | 模块化折纸生成 |
| `modular-unit-generator.js` | 495 | `ModularUnitGenerator` | 模块单元生成 |

---

## 6. 输出 / 渲染 / 交付
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `utils/commercial-renderer.js` | 473 | `CommercialRenderer`, `MATERIAL_PRESETS`, `HDRI_PRESETS`, `CAMERA_ANGLES` | Three.js PBR 渲染（包装 mockup）|
| `utils/renderer.js` | 313 | `Renderer`, `BatchRenderSettings` | 渲染参数/批处理 |
| `utils/procedural-texture.js` | 510 | `ProceduralTextureGenerator` | 程序化材质纹理 |
| `utils/face-binding.js` | 364 | `FaceBinding`, `autoDetectBindings` | 图片绑到面 / UV |
| `utils/likeness.js` | 205 | `rgbaToMask` `silhouetteMask` `dice` `chamferDistance` `compositeSimilarity` … | 剪影相似度指标 |
| `utils/box-fold.js` | 72 | `foldBoxTo3D` `normalizeWinding` `supports3DBox` | 盒型刀模 → 3D 折起 |
| `utils/box-batch-generator.js` | 151 | `BoxBatchGenerator` | 盒型批量变体 |

---

## 7. 包装线（PACKAGING）
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `utils/dieline-parser.js` | 793 | `DielineParser`（parse/parsePDF/parseEPS/parseSVG/parseFOLD/exportToFold/exportToSVG…）| 刀模解析 |
| `utils/dieline-dxf-exporter.js` | 238 | `DielineDXFExporter` | → DXF |
| `utils/dieline-pdf-exporter.js` | 215 | `DielinePDFExporter` | → PDF |
| `utils/dieline-svg-exporter.js` | 206 | `DielineSVGExporter` | → SVG |
| `templates/packaging/box-templates.js` | 736 | `generateFoldingCarton` `generateMailerBox` `generatePizzaBox` `generateTube` `generateAircraftBox` `getAvailableTemplates` | 5 种盒型模板 |
| `templates/packaging/materials.js` | 189 | `MATERIALS` `getMaterial` `listMaterials` | 材料参数 |
| `templates/packaging/validator.js` | 180 | `validateDimensions` `validateDieline` `validateTemplate` | 模板校验 |

---

## 8. 接口层
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `api/server.js` | 461 | `OrigamiAPIServer`（start/stop/handle/handleRoot）| REST API（包所有命令）|
| `api/ws-fold.js` | 291 | `handleWebSocketUpgrade` `startFoldSession` … | WebSocket 折叠会话（实时）|
| `mcp/server.js` | 413 | `TOOLS` `handleRequest` `runCli` `start` | MCP（stdio）工具服务器 |

---

## 9. 基础/支撑（`src/utils/` 余下）
| 文件 | 行 | 导出 | 作用 |
|---|---:|---|---|
| `presets.js` | 124 | `PRESETS` `getPresetById` `buildPresetUrl` `getPresetsByCategory` … | 27 个预设清单 |
| `preset-cache.js` | 115 | `cachePath` `hasCache` `assetUrl` `download` | 预设资源本地缓存 |
| `browser.js` | 70 | `launchBrowser` `waitForPageReady` `navigateTo` | Playwright 封装 |
| `intent-map.js` | 139 | `loadFamilies` `resolveFamily` `mapIntent` | 意图 → family 映射 |
| `intent-recognize.js` | 92 | `recognizeIntent` `LEXICON` | 文本意图识别 |
| `template-transform.js` | 195 | `loadTemplateFold` `transformTemplate` `findTemplate` | 模板变换（旋转/复制/缩放）|
| `generator-status.js` | 81 | `loadStatus` `statusOf` `templateStatus` | 生成器状态清单 |
| `file-utils.js` | 132 | `readFile` `validateFoldFile` `ensureDirectory` … | 文件小工具 |
| `xml-lite.js` | 298 | `parseXml` `findById` `collectByTag` | 轻量 XML 解析 |
| `version.js` | 16 | `VERSION` | 版本（读 package.json）|

---

## 10. 依赖关系（要点）

```
src/index.js
 ├─ commands/analyze, fold-deep, fold-summary, fold-validate, fold-visualize, fold-batch
 │      └─ utils/fold-analyzer.js ── utils/crease-pattern-2d.js · face-overlap.js
 ├─ commands/fold-solve-mv.js ── boxpleat/assignment.js
 ├─ commands/layer-order.js   ── solver/defox/index.js ── {solver, conversion, io, constraints, math, avl, ...}
 ├─ commands/fold-simulate.js ── utils/fold-simulator.js | spring-mass-solver.js | gpu-pbd-solver.js
 ├─ commands/deliver.js       ── utils/fold-simulator.js / spring-mass-solver.js + commands/generate.js
 ├─ commands/pipeline.js      ── FoldAnalyzer + face-overlap + face-orders + deliver
 ├─ commands/generate.js      ── crease-pattern-*generator, crease-pattern-factory, svg-crease-parser, template-transform
 ├─ commands/template.js · dieline.js ── dieline-parser, box-templates, dieline-*-exporter, box-fold
 ├─ commands/render.js        ── utils/renderer.js, commercial-renderer.js, procedural-texture.js
 ├─ commands/bind.js          ── utils/face-binding.js
 ├─ commands/likeness.js      ── utils/likeness.js
 ├─ api/server.js  ── 子进程跑 CLI（commands 全量）
 ├─ mcp/server.js  ── 同上（TOOLS 列表）
 └─ boxpleat/bp/*（BP 移植）── tests/parity/fanParity.js + golden.txt（oracle）
```
