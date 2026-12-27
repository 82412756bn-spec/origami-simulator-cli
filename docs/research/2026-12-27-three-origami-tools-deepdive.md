---
date: 2026-12-27
source: https://github.com/MFSaavedra/open-origamizer · https://github.com/KoyanoBunsho/mac_origamizer_open · https://github.com/susiDX/Origamizer · https://gitee.com/wenchengzhiyi/origamizer-zh
status: reference
---

# 三个折纸工具深挖：Origamizer 0.47 · Origami Editor 3D 1.3.5 · Freeform Origami 1.1

> 2026-12-27，用户点名「需要深挖的项目」。
> 结论先行：**三家的原版都是闭源 Java/Win32 程序**；唯一能拿到算法细节的是 **Origamizer**——
> 它的两篇论文 + 2026 年出现的两个开源复现（C++ / Python）。另两家只能到「功能清单」这一层。

## 0. 速览

| 工具 | 作者 | 原版 | 源码可得性 | 对我方管线 |
|---|---|---|---|---|
| **Origamizer 0.47** | 舘 知宏 (东大) | Win32 闭源 (2008) | ❌ 汉化包只有 exe；✅ 找到 2 个开源复现 + 2 篇论文 | ⭐⭐⭐ 我们缺「3D 模型→CP」这一整块 |
| **Freeform Origami 1.1** | 舘 知宏 | Java 闭源 | ❌ 无源码（gitee 汉化库 404） | ⭐ 概念参考（约束优化/逆向设计）|
| **Origami Editor 3D 1.3.5** | Attila Bágyoni | Java 闭源 | ❌ 无源码 | ⭐⭐ 「按步骤 3D 动画」的教程导出 |

## 1. Origamizer 0.47

### 1.1 原版与汉化包

- 原版：`tsg.ne.jp/TT/software/`，Win32 可执行，v0.47（2008）——**闭源**
- 汉化包仓库：`gitee.com/wenchengzhiyi/origamizer-zh`（API 实测）—— 仓库里只有 9 个条目：
  `Origamizer_cn-0.2.exe`（Windows 安装包）+ README + `docs/汉化验证报告.txt` + 原版说明 html + 截图 —— **没有源码**

### 1.2 算法（论文）

- Tachi, *Origamizing Polyhedral Surfaces*, IEEE TVCG 16(2):298–311, 2010
  （「tucking molecules」启发式、两步映射、edge splitting）
- Demaine & Tachi, *Origamizer: A Practical Algorithm for Folding Any Polyhedron*, SoCG 2017
  （可证明的构造）

### 1.3 开源复现（2026 年新找到的 3 个）

**① `MFSaavedra/open-origamizer`（C++20 · GPL-3.0 · 74 文件 · 最新 2026-11）—— 最接近原版结构**

头文件里的模块与论文对应关系（读 `include/origamizer/*.hpp` 注释）：

| 模块 | 文件 | 对应论文 | 内容 |
|---|---|---|---|
| 网格准备 | `mesh.hpp/.cpp` | M1 | OBJ → PolygonSoup → 单连通流形检查(check_soup) → 非凸面拆凸 → `CGAL::Surface_mesh` → 定「干净面」朝向 |
| 剪开成圆盘 | `cut.hpp/.cpp` | TVCG10 §2.2.1 / §8.1 | 把曲面（闭曲面/带柄/多边界）沿边剪成多边形 schema：`CutStrategy::kMinimal` / `kTree`，`root_face` 可选 |
| 分子网格 | `molecules.hpp/.cpp` | TVCG10 §3, §4.1 | 每条内边一个 edge-tucking molecule（`kEdge`）、边界顶点一个 `kBoundary`、可选 digon（`kDigon`）；每个顶点星形表的 sector 角 |
| 两步映射 | `layout.hpp/.cpp` | TVCG10 §6（M2）| 旋转步（`theta` 角，线性/二次规划）+ 平移步（宽度 `w`）——用 **HiGHS** 解 LP/QP（`quadratic_program.cpp`）|
| 检查 | `check.hpp/.cpp` | — | 几何/拓扑校验 |
| 绑定 | `src/bindings/module.cpp` | — | Python (nanobind) + `python/origamizer` |

- 状态（README）：**到 M2（两步映射）**，还没到 fabrication / SoCG17 的「可证明」构造
- 依赖：CGAL + Eigen + HiGHS（重）

**② `KoyanoBunsho/mac_origamizer_open`（Python · MIT · 最新 2026-12）—— 一站式的「能跑」版本**

| 模块 | 内容 |
|---|---|
| `geometry.py` `mesh.py` | 2D/3D 向量、OBJ/STL 读、顶点焊接、绕向修复、三角形化 |
| `unfold.py` | 沿面邻接图展开成 2D 网（含 overlap-aware 布局搜索、可选切缝/根面/候选数）|
| `molecules.py` `single_sheet.py` `paper.py` | 「单张纸」模式：正方形/长方形/凸多边形 + 折进去的余量 |
| `tucking.py` `tuck_volume.py` | tucking molecule 的引导绘制 / 四面体体积收缩 |
| `surface_wrap.py` `surface_layout.py` | 带条带（strip）的单张纸包裹（对 bunny 4,968 面：所需正方形边长 136.79 → 39.35）|
| `exporters.py` `cli.py` `gui.py` `web_gui.py` | SVG/FOLD 导出、CLI、Tkinter GUI、本地浏览器 GUI（React） |

- README 自述**没实现的**：Tachi 的一般顶点 molecule 的 Voronoi 折线、**edge splitting**、crimp/sink、全局约束求解；
  也没验证层序、厚度、折序

**③ `susiDX/Origamizer`（Python · 6 文件 · 2019）** —— 学生实现，`conv3dTo2d.py` 等，参考价值低

### 1.4 对我方

- 我方 `STATUS.md` 的缺口里，「INPUT（3D模型→CP）」完全没有：`generate` 只有 8 个预设，`import` 只能读 .svg/.cp
- **Origamizer 是这缺口的唯一算法参考**；但完整复现要 LP/QP 求解（HiGHS）+ 计算几何（CGAL）——重
- 可行的最小切入点（若要做）：`open-origamizer` 的 cut → molecules → layout 三段结构（不依赖 CGAL 的部分可以读）

## 2. Freeform Origami 1.1

- 原版：舘 知宏，Java 闭源，`tsg.ne.jp/TT/software/`
- 中文汉化包：`gitee.com/wenchess/Freeform-Origami-zh` —— **API 返回 404**（已删/改名）
- GitHub 搜索（`freeform origami`）只有一个无关仓库 → **无开源实现**
- 能看到的是功能/论文：交互式 CP 编辑 + 约束（可展性 / 可平折性 / 指定边形状）+ 实时折叠模拟，驱动「目标 3D 形态 → CP」的逆向设计（Tachi 2013）
- 对我方：只有概念参考（约束驱动的逆向设计）；**不能采纳代码**。我方对应能力 = `cp` 最小编辑器 + `solve-mv` + `fold` 模拟（分开的），没有「约束优化」这一层

## 3. Origami Editor 3D 1.3.5

- 作者：Attila Bágyoni（匈牙利），Java 闭源
- 自述功能：按步骤编排 → 每步 3D 折叠动画 → 导出 GIF/视频 → 多语言（汉化版加入简中）
- GitHub 搜索（`origami editor 3d`）**无源码**；第三方下载页只有一句介绍
- 对我方：
  - 我方 `deliver` 已有：`animation.svg`（2D CSS 动画）+ `steps.svg`（步骤图）+ `steps.md` + `preview.html` + `mp4`（Playwright 截图）
  - **缺的是「逐步骤的 3D 动画」**（我方 3D 走 `fold`/`webgl`，但不是按着步骤编排）
  - 这一层可以自己做（用 `fold` 的 PBD/kinematic 求解器逐帧渲染 `webgl`）——不需依赖 OE3D

## 4. 我方现状对照

| 能力 | 我方现在 | 这三家 | 是否值得做 |
|---|---|---|---|
| 3D 模型 → CP | ❌ 没有（`generate` 仅 8 预设）| **Origamizer**（唯一）| 想做就照 `open-origamizer` M1–M2 结构 |
| 约束优化反向设计 | ❌ 没有 | Freeform Origami（无源码）| 暂无路径 |
| 逐步骤 3D 动画 | ❓ 有 2D 动画 + 3D 静态 | Origami Editor 3D | 可用自家 `fold` 渲染器自己拼 |
| CP 编辑 | ✅ 最小编辑器 `cp new/line/bisector/finalize` | Freeform/OE3D 有 GUI | 暂不 |
| 折叠模拟 | ✅ kinematic / PBD / GPU-PBD | Freeform 实时模拟 | — |

## 5. 来源清单（2026-12-27 实测可访问）

- `https://api.github.com/repos/MFSaavedra/open-origamizer`（74 文件，C++20，GPL-3.0，push 2026-11-24）
- `https://api.github.com/repos/KoyanoBunsho/mac_origamizer_open`（99 文件，Python，MIT，push 2026-12-03）
- `https://api.github.com/repos/susiDX/Origamizer`（6 文件，Python，2019）
- `https://gitee.com/api/v5/repos/wenchengzhiyi/origamizer-zh/git/trees/master?recursive=1`（仅 exe + 文档）
- `https://gitee.com/api/v5/repos/wenchess/Freeform-Origami-zh` → 404
- 本地旧调研：`docs/research/2026-12-25-origami-11-software-module-survey.md` §2.3 / §2.5（当时只记了「闭源」）

## 6. Origamizer 0.47 原版实物（/home/rayna/下载/Origamizer047，2026-12-27 实测）

- 目录：`Origamizer.exe`（2,415,104 B · 2008-08-29）· `Model/`（8 个 .obj）· `Readme/`（Readme.html + 截图）
- `file`：PE32 GUI Intel 80386 (MS Windows)；PE imports：KERNEL32 USER32 GDI32 comdlg32 ADVAPI32 SHELL32 ole32 COMCTL32 **OPENGL32 GLU32**
- `strings -el`（UTF-16）里有 **wxWidgets** 类名（wxEvtHandler/wxSplitterWindow/wxListView…）→ GUI 是 wxWidgets + OpenGL
- 没有 wine（`which wine` 为空）→ 本机跑不了 exe（只能静态看）

### 6.1 Readme 写的工作流（菜单）

| 步骤 | 菜单/工具 | 说明 |
|---|---|---|
| 输入 | File → Open / D&D | Wavefront OBJ，必须单流形多边形网格 |
| 剪开成圆盘 | Tool → Flood（重算）/ Cut（增删改纸边）| 自动把网格剪成拓扑圆盘（polygonal schema）|
| 展开 | Model → Develop | 自动算初始布局（**迭代优化**）；不收敛可再 Develop 一次 |
| 足够条件 | System → Angle Condition | 勾上 → 按**充分条件**定布局（不是必要条件）|
| CP 生成 | System → Crease Pattern Generation | 显示折痕（绿色四边形 = tuck 可能穿过后面的面）|
| 交互 | Tool → Move / Explode / Split / Cut / Flood | 拖面、胖瘦 tuck、split 过宽 tuck、改纸边 |
| 输出 | File → SaveAs | DXF |

历史：0.43 (2008-05-26) → 0.47 (2008-08-29：「fixed problems in importing obj from wing3D」)。

### 6.2 exe 字符串里露出的算法线索（UTF-16）

- `Penalty for Angle Condition (2D and 3D)` · `Avoid Intersection Penalty` → 布局是**罚函数/迭代优化**（对应论文 §6）
- `Split too wide edge tucks according to 2D width condition` · `Split Edge Tucking Molecule (ETM)` → ETM + 过宽 tuck 的 split（sink fold）
- `Draw Tuck Proxy` / `Draw Real Tuck` · `Draw Edges of the 3D model` → 3D 视图里的 tuck 代理/真实几何
- `Flood from a face` → 对偶于 open-origamizer 的 cut（root face + 广度优先）
- `Crease Pattern On/Off` `Ctrl-G` · `Develop Facets` `Ctrl-D` · `Explode Model` `E` · `Cut selection`

### 6.3 自带的 Model（8 个 .obj，Wavefront OBJ；bell8x8 头部写 `# Created by Metasequoia`）

| 文件 | V | F |
|---|---:|---:|
| bell8x8.obj | 81 | 64 |
| bunny170.obj | 171 | 327 |
| donut.obj | 128 | 128 |
| double_donut.obj | 238 | 240 |
| hypar8x8.obj | 81 | 64 |
| mask3_eye.obj | 119 | 192 |
| test_surface_triang.obj | 289 | 512 |
| 'ô╩8x8.obj'（文件名乱码；cp932 下 ﾃｴ笊ｩ） | 81 | 64 |

### 6.4 对照结论

- 原版 0.47 的菜单/流程 = 论文 TVCG10 的流水线（cut→develop（迭代优化 + 罚函数）→CP→split tuck）—— 与 `open-origamizer` 的 cut/molecules/layout 三段对上号
- 原版比 open 实现多了交互式「Explode / Split ETM / Move」；open 实现做了 M1–M2 的布局（LP/QP + HiGHS），并未覆盖交互
