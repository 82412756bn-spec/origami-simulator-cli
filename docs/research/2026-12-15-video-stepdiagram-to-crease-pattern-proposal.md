---
date: 2026-12-15
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/video-stepdiagram-to-crease-pattern-proposal-2026-12-15.md
status: reference
---

# 新立项：参考视频 / 步骤图 → 折痕图（2026-12-15）

> 目标链路：**输入参考视频或折叠步骤图 → 生成/提取折痕图（.fold/.svg）→ 预览 → 折叠视频 / 教学图**
> 现状：`deliver` 已打通「意图 / 模板 / pattern / 已有 `.fold` → 标准文件 + 动画 SVG + 步骤图 + mp4」；
> **唯一没打通的是输入侧**：仓库里没有 CV / 图像解析，`analyze` 明写不支持 SVG 输入，
> `generate` 注「repo 内无 CP SVG→FOLD 转换器」。本立项只针对这一缺口。

## 1. 为什么难（先写清楚，避免假装能做）

| 输入 | 难点 |
|---|---|
| **步骤图（2D 教学图）** | 教学图通常只画**当前可见**的折线/箭头；隐藏层、背面折痕、层序不画 → 信息不完整，**不足以唯一还原 CP**。需要人补充或做假设，且需要判断"这是不是一张可折平的图" |
| **折纸视频** | 需先抽帧 → 识别手/纸的运动与折线变化 → 推断每一步的折叠操作 → 反推 CP；是研究级 CV + 几何推断问题，误判率高 |

**结论**：不能承诺「自动从任意视频/步骤图生成 CP」。可行路径是**人工描图**或**半自动草稿 + 判据筛选**。

## 2. 可用的现有资产（不重复造轮子）

| 资产 | 位置 | 用途 |
|---|---|---|
| Oriedita（MIT，Java，`.fold` 支持，可检验平面可折性） | Gitee `wenchengzhiyi/oriedita-zh` / GitHub `oriedita/oriedita` | 人工描 CP 的 GUI（可离线用） |
| ORIPA（GPL-3.0，Java） | Gitee `wenchengzhiyi/oripa-zh` | 另一款 CP 编辑器（**GPL → 只能借思路，不抄代码**） |
| `svg_to_fold.py`（主项目 `evolution/`，SVG 颜色→M/V/B → FOLD） | `~/文档/Unbuntu_system/evolution/svg_to_fold.py` | 矢量 SVG 折痕图 → `.fold` |
| `scripts/rebuild-corpus-from-svg.js` | 仓库 `origami-simulator-cli/scripts/` | 「判据全过才采用」的选择器思想（可复用） |
| `analyze` / `kawasaki` / `maekawa` / `selfintersection` / `mvalternation` | 我们 CLI | **验收判据**：候选 CP 必须过这些 |
| `fold` / `deliver` | 我们 CLI | 候选 CP → 折叠动画 / 步骤图 / mp4 |
| Flat-Folder / Line-Folder（MIT，JS） | GitHub `origamimagiro/*` | 有效平折态求解（若需要「每步折叠态」） |
| Qwen-SVG（arXiv 2612.15631） | 只有 README + 报告，**无权重无代码** | PixelVideo→CodeVideo 只是视觉动画近似，**不反推几何** → 不能当 CP 生成器 |

## 3. 候选方案（按性价比排序）

**A. 人工描图工作流（今天的可用版本，零新代码）**
步骤图/视频 → 人在 Oriedita（或 ORIPA）描 CP → 导出 `.fold` → `origami deliver <file.fold>`。
- 成本：一件作品约 10-40 分钟（人工）；准确度靠人。
- 价值：可立刻把「参考素材 → 标准文件 + 视频/教学图」跑通（人工在环）。

**B. 半自动（建议的最小可行实验）**
步骤图（PNG）→ 矢量化/线段提取（CV，如 OpenCV Hough / 轮廓追踪）→ 生成候选折痕线 →
人工/规则补全（山谷/边界）→ `svg_to_fold.py` → `analyze` + `kawasaki` + `maekawa` 判据筛选
→ 通过才进 `deliver`。
- 关键：**判据是闸门**（不过就退回，不假装成立）；草稿可接受不完美。
- 难点：颜色→M/V、隐藏层补全、缩放/旋转不变性。

**C. 视频 → 折痕图（研究级，不建议先做）**
抽帧 → 关键帧检测 → 折痕线检测 → 步骤推断 → CP 求解。高风险，先不做。

**D. 多模态大模型读步骤图 → 生成 SVG/CP（只作草稿）**
产出必须过 `kawasaki`/`maekawa` 判据；大概率不过 → 只能当草稿入口。等 Qwen-SVG 权重/API 或其它 VLM。

## 4. 建议的最小可行实验（MVE）

需要 rayna 提供 **1-2 个样例**（步骤图 PNG 或折叠视频）。

步骤：
1. 人工按图描 1 件 CP（Oriedita）→ 导出 `.fold`。
2. 跑 `origami analyze <fold> --validate` + `kawasaki` + `maekawa` → 记数。
3. 跑 `origami deliver <fold> --video` → 看动画/步骤图是否「讲得通」。
4. （若样例是矢量步骤图/SVG）走 `svg_to_fold.py` → 同样跑判据。
5. 记录：耗时 / 判据通过率 / 需要人工补什么。

**成功判据（先写死，不软化）**：
- 产出 `.fold` 能通过 `analyze --validate`，Kawasaki/Maekawa 达到与「模板基线」同级（模板侧 10 verified / 2 partial，见 CHANGELOG）。
- `.fold` 能被 `deliver` 产出动画 + 步骤图，且帧序列与步骤图步骤对得上（人工看）。
- 单件总耗时可接受（先测后定阈值）。

## 5. 边界与风险

- **不承诺**「任意视频/步骤图 → 自动 CP」；A/B 是人工在环，C/D 是研究级探索。
- 步骤图信息可能不足 → 必须允许「无法唯一恢复」的明确失败，不静默编造。
- 许可证：Oriedita MIT（可借代码）；ORIPA GPL-3.0（只借思路）；其他汉化仓多非开源（仅学习）。
- 若 B/C 走视觉模型/外部 API → 涉及外部费用/数据出域，需 rayna 授权。

## 6. 待决

- rayna 给 1-2 个样例文件 / 或用哪张步骤图。
- 是否只做 A（人工），还是做 B（半自动 CV）的 MVE。
- 是否把本研究笔记 commit 进主项目（当前 consulting/ 整目录 untracked）。
