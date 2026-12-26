---
date: 2026-12-26
source: http://grusfield.com/tsuruta/projects/origamifinder/ + 論文「幼児向け折り紙作品の創作支援システム」(インタラクション2011, int2011-tsuruta.pdf) + 微信文章 + ~/下载/opfinder_1.0_win/opfinder-1.0/ (1.0 发布包，.class) + https://gitee.com/wenchengzhiyi/origami-piece-finder-zh
status: adopted
---

# OrigamiPieceFinder 1.0 — 「给轮廓 → 检相似折纸 → 显示折法」

## 一句话

**不是"给图片生成折法"，而是"给轮廓，在预先枚举好的 ≤4 步折叠库里检索最像的形状，再播放它的折叠步骤"。**
它是**检索**（precomputed DB + 相似度匹配），不是**生成**（不做 CP / 不做求解）。

## 事实（出自论文 + 官方页）

| 项 | 内容 |
|---|---|
| 作者 | 鶴田直也（Naoya Tsuruta）· 三谷純 · 金森由博 · 福井幸男（筑波大学）2011/2012 |
| 形态 | **Windows 桌面 Java 程序**（需 JRE；用 Batik SVG Toolkit + SQLJet）—— **不是网页** |
| 界面 | 3 个窗口：输入窗口 / 结果窗口 / 折叠步骤窗口 |
| 输入 | 鼠标点出**轮廓多边形**；可选**彩色区域**（纸的表/里）；可选 眼/鼻 部件（画上去）|
| 库（预枚举）| 折 ≤4 步的所有形状：**1 折 4 · 2 折 37 · 3 折 1,505 · 4 折 139,844**（70.9 MB；建库 136 s）|
| 检索 | 外接框归一化 → 绕重心 **10° 步进**旋转 → 与库里形状的轮廓/彩色多边形做**XOR 面积**最小者最像 → 取 top-20 |
| 加速 | 聚类：4 折库聚成 **145 个代表**（簇 10–29252 个，平均 964）；两阶段检索。**线性 439–442 s → 聚类 0.6–3.8 s**（但会漏检）|
| 输出 | top-20 相似形状；点一个 → **显示折叠步骤**（每条库记录保留指向「少折一步」的父指针，可回溯）|
| 没做 | 无 CP / 无折痕 / 无山谷分配；不支持 >4 折（估数千万、GB 级）；论文承认**聚类会漏掉最优解** |

**论文自己说**：这是"力づく（brute force）"路线——把 4 步以内所有能折出来的形状**全列出来**存库，然后**检索**，不是推理。
"4 回折りのデータ数には「折り線をつけて戻す」操作によるデータを含めなかった" 等。

## 跟我们的 INPUT 端像不像？

| | OrigamiPieceFinder | 我们的 INPUT 端（3W2H G-INPUT）|
|---|---|---|
| 用户给什么 | 画一个轮廓多边形（+ 颜色 / 五官）| 想法 / 参考图 |
| 系统怎么答 | **检索**：从预先枚举的库里找最像的形状 | **生成**：画 / 生成 CP |
| 产出 | 某个已存在形状的折叠步骤 | 折痕图 `.fold` |
| 能做多大 | **≤ 4 折**（139,844 个）| 任意 |
| 是否求解折痕图 | 否（无 CP、无 M/V、无层序）| 是（SOLVER 段）|

**结论**：**理念上契合**（"给参考 → 出方案"），**路径不同**（检索 ≠ 生成）。
它更接近我们已有的 `intent`（文字→模板） / `likeness`（剪影相似度）那一类，而不是 `generate` 的 CP 生成。

## 能借的 3 点（可落地，不依赖它闭源代码）

1. **输入模型**：轮廓多边形 + 彩色区域 + 部件（眼/鼻）—— 是一种可表达的"意图草图"。
2. **相似度**：外接框归一化 + 旋转 10° 步进 + **XOR 面积** 最小。我们的 `face-overlap.js` 已有 `polyArea`/`clipPolygon`（Sutherland–Hodgman）可直接复用；`likeness.js` 的剪影 Dice 是另一套（**已判作废**，见 VERIFICATION-BOUNDARIES）。
3. **检索加速**：先比「簇代表」再比簇内（线性 ~440 s → 0.6–3.8 s）——若我们做「模板相似度检索」会用到。
4. **"父指针回溯折叠步骤"**：库记录存「少一步」的指针 → 折叠序列天然可还原（我们 `deliver` 的 steps 是自己排的）。

## 不能照搬的

- **不开源**：发布包是**编译后的 `.class`**（无 Java 源码）；但 `.class` 可读（类/方法签名可解析）→ 可以做**类-方法级**分析（下一节）；
- 它「≤4 折全枚举」策略在我们要的「任意 CP 生成」上**不成立**（5 折就数千万）。

## 代码级看（2026-12-26 下载 `~/下载/opfinder_1.0_win/opfinder-1.0/` 之后）

**包结构**（68 MB 解压；50 个 `.class`，无 `.java`；本机无 JDK，用 Python 解析 class 文件头/方法表）：

| 包 | 类数 | 关键类 |
|---|---:|---|
| `opfinder` | 9 | `OPFinder`（main）· `Config` · `Database`（SQLJet）· `SVGRasterizer`（Batik 光栅化）· `CPoint` · `StringResource_en/ja` |
| `opfinder.matching` | 6 | `Matching`（基类）· `MomentMatch` · `ColoredMomentMatch` · `ColoredAreaMatch` · `HuMoments` · `OrigamiAreaData` |
| `opfinder.geom` | 8 | `Diagram` · `Face` · `Edge` · `Halfedge` · `Vertex` · `Vec2D` · `GeomUtil` · `FacialPart` |
| `opfinder.comp` | 22 | UI：`MainFrame` `MainScreen` `MainToolber` `MainMenu` `RetrievalPanel` `SuggestFrame/SuggestScreen/SuggestMenu` `PrintFrame/PrintPanel` `ColorChooserPanel` `StatusBar` … |
| `opfinder.file` | 5 | `DATStream` · `ExporterEPS` · `ExporterPNG` · `LoaderString` · `FileFilterEx` |

**关键类 / 方法**（来自字节码的签名表）：

| 类 | 方法 | 作用 |
|---|---|---|
| `Database` | `begin() getSize() getData(long) getPrev(long) commit() close()` | SQLJet 打开 `db/*.db`；表 `origami(id, prev, data)` |
| `matching.Matching` | `compare(Diagram) result() insertSort() calcSumOfArea(PathIterator) calcArea() getCenterTranslate() pathIteratorToPointList() setAngleAndScale()` | 相似度通用机：输入 `Area` vs 候选 `Area` → 旋转/缩放到同框 → 面积差 → 排序 |
| `matching.MomentMatch` | `compare(Diagram) getPointList() getCentroid() getHuMoments()` | **Hu 矩**（形状矩）匹配；`RetrievalPanel` 里的 `useContourOnly` 走它（"Contour only"）|
| `matching.ColoredAreaMatch` | `segmentation(Diagram) compare(Diagram)`；字段 `i_whole/i_colored/i_white` × `t_*` | 彩色面/白面/整体三个 `java.awt.geom.Area` 的 `exclusiveOr`（XOR）面积比较；`SuggestScreen` 引用 |
| `matching.ColoredMomentMatch` | `compare(Diagram)` | 未经任何类引用 → 死代码 |
| `matching.HuMoments` | `getHuMoments(...) icvCoutourMoments(...)` | 7 个 Hu 矩（OpenCV 风格）|
| `geom.Diagram` | `fold() setZvalues() setFacesSide() reconstruct() mirroring() turnover() setShapeValue() fitSize() moveToCenterAndRotate() getArea() pickVertex() pickPointOnEdge() …` | 折叠态模型：面/边/半边/顶点 + z 值/正反面；`fold()` 走折叠显示 |
| `geom.GeomUtil` | `Distance* cross getBisectorVec angle isParallel getCrossPoint* isFaceOverlap ... getUnion` | 几何工具（含面重叠/并集）|
| `geom.Face/Edge/Halfedge/Vertex` | `Edge.STATE_EDGE/STATE_VALLEY/STATE_MOUNTAIN/STATE_OPEN` | 半边数据结构 + 边状态（谷/山/折痕）|
| `geom.FacialPart` | `changeSize() updateImage()` + `SVGRasterizer` | 五官 SVG 光栅化贴图 |
| `comp.RetrievalPanel` | `retrieval(Matching)` · `retrieveMethodSelector()` | 开库 → 逐条 `LoaderString.load` → `compare` → 结果 → `SuggestFrame` |
| `comp.SuggestFrame` | `setCandidates(...) generatePanels() refresh() exportFile()` | 结果窗口（含 "Folding Process" 标题；取 `prev` 链） |

**4 个库实测（python sqlite3 能直接读；SQLJet 兼容 SQLite）**：

| 文件 | 行数 | 说明 |
|---|---:|---|
| `db/1fold.db` | **4** | 与论文表一致 |
| `db/2fold.db` | **37** | 与论文表一致 |
| `db/3fold.db` | **1,507** | 论文表 **1,505**（差 2）|
| `db/4fold.db` | **136,284** | 论文表 **139,844**（差 3,560）|

- 表结构：`origami(id INTEGER PRIMARY KEY, prev INTEGER, data TEXT)`
- `data` 文本格式：`v x y` 行（顶点）+ `n i1 i2 … in` 行（面）——例如 `1fold.db` 的 4 条是「正方形对折/对角折」的 4 个 2 面形状
- **`prev` 链已验证**：2fold 的 37 个 prev 全在 1fold、3fold 的 1507 个全在 2fold、4fold 的 136284 个全在 3fold（无悬空）→ **沿 prev 能一路回溯折叠步骤**
- **枚举（建库）不在 1.0 版里**：`grep` 类里没有任何 database generator；论文也明说「別のデータベースを生成する機能は実装されていません」→ **只有检索，没有生成**

**要更正的一句**：之前我写「闭源 → 不能做模块/函数级逆向」不准确 —— 发布包里带 `.class`，**能读到类/方法签名**（本次已做）；
但没有源码、没有 JDK，读不了「算法细节/反编译」级别（需要 CFR/Procyon 之类的反编译器）。

## Gitee 汉化仓库（2026-12-26 clone：`https://gitee.com/wenchengzhiyi/origami-piece-finder-zh`）

clone 在 `/tmp/origami-piece-finder-zh`（35 MB，2 个 commit，全是 2026-10-14 的发布提交）。

**内容 —— 也是没有源码**（只有 bin 件 + 文档）：

| 文件 | 说明 |
|---|---|
| `opfinder_1.0_win.zip` 13 MB | **原版 2011** 完整包（class 日期 2011-11-07，与官网下的 zip 一致）——注意：不是汉化版 |
| `OrigamiPieceFinder1.0-汉化定版.jar` 5 MB | 汉化版单文件 fat-jar（3696 个条目，内含 batik/sqljet/vecmath 依赖）|
| `docs/使用说明.txt` · `README.md` · `licenses/`（Batik Apache 2.0 · SQLJet LGPL 2.1）· `界面截图.png` | 说明 / 许可 / 截图 |

**「汉化」到底改了什么**（对比 jar 与原版 class 的日期/大小）——只有 4 个 class（2026-06-08）：

| class | 大小 原→汉化 |
|---|---|
| `opfinder/StringResource_en.class` | 3397 → **3362**（英文资源包翻成中文）|
| `opfinder/comp/SuggestFrame.class` | 13060 → 13123 |
| `opfinder/comp/PrintFrame.class` | 7893 → 7929 |
| `opfinder/comp/MainFrame.class` | 5273 → 5273 |
| （`StringResource_ja.class` 4090 → 未变）| |

- 机制：启动脚本固定 `-Duser.language=en -Duser.country=US` → JVM 仍加载 `StringResource_en`，只是那个资源包的内容被改成了中文（README 自己写了这一点）。
- 授权：原软件**无开源许可**；README 写明「仅供学习、研究与个人使用，**严禁用于商业用途**」；版权归原作者（"Copyright (C) 2012–2013 Jun Mitani / Sozozo Inoue / et al."，据该 README）。
- ⚠️ 小坑：README 说「方式一 完整便携包（推荐）下载 `opfinder_1.0_win.zip`」——但**该 zip 是 2011 原版**（未汉化）；要中文界面得用那个 `汉化定版.jar`。

## 与旧调研的关系

`11-software-module-survey.md` 里 OrigamiPieceFinder 只有**一行**（`| 11 | Origami Piece Finder | Java | 作品检索 | 形状匹配 |`）——
**没有**前后端 / 模块（函数）级分析；本文是第一次补到「算法级 + 类/方法级」。


## 授权与移植（2026-12-26）

**授权**：rayna 2026-12-26 声明为作者并授权「可自由使用」→ `status: reference` 改为 `adopted`。

**移植（重写成我们的 CJS 代码，不搬 Java 字节码）**：

| 文件 | 内容 |
|---|---|
| `src/utils/piece-match.js` | `parsePieceData`（`v x y` / `n i j k` 文本）· `normalizeShape`（外接框归一）· `rotatePolygon`（10° 步进）· `pointInPolygon` · `xorAreaRatio`（栅格 64×64 近似原版 `java.awt.geom.Area` XOR）· `similarity` · `rankCandidates`（top-N）|
| `src/commands/piece-match.js` | `origami piece-match <outline.json> --library <candidates.json> [--top --angle-step --grid --json]` |
| `scripts/opfinder-db-to-json.py` | opfinder `db/*.db`（sqlite）→ candidates JSON（`[{id,prev,data}]`）|
| `tests/unit/piece-match.test.js` | 12 例（解析 / 归一 / 旋转 / 自匹配 0 / 排序 / CLI 端到端）|

**没搬**：`HuMoments` / `MomentMatch`（只做 Area 相似度那一路）· `ColoredAreaMatch` 的 colored/white 三层（只做 whole 轮廓）· `Diagram.fold` 折叠回放。

**实测**（opfinder db 直读）：

- `1fold.db` 转 JSON（4 条）→ outline = 候选 1 的凸包 → `piece-match` 第一名 `id=1, score=0`（自匹配零）
- `2fold.db`（37 条）→ 0.43 s 出 top-5
