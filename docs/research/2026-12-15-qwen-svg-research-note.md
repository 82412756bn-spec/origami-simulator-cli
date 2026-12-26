---
date: 2026-12-15
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/qwen-svg-research-note-2026-12-15.md
status: reference
---

# Qwen-SVG 调研笔记（2026-12-15）

> 为折纸项目「输入意图 / 参考视频 / 步骤图 → 标准文件 + 预览 → 折叠短视频 / 教学图」的目标做的外部调研。
> 来源全部为 2026-12-15 当天实测（arXiv 摘要页、Qwen 官方博客、GitHub API / README、官方样例 SVG 下载检查）。

## 0. 一句话

**Qwen-SVG 是「把多模态内容写成一份 SVG 代码」的生成模型，不是折纸几何求解器。**
它对我们有用的只有**呈现层（单文件 SVG 动画 / 字幕 / 配音的格式与形态）**，对**几何层**（折痕图生成、可折平判定）与**视频/步骤图 → 折痕图** 帮不上。

## 1. 是什么

- **发布方**：Qwen 团队（Qwen-Image Team），2026-12-09（arXiv 提交），官方博客 2026-12-10 发布。
- **论文**：arXiv:2612.15631，《Qwen-SVG: Unified Vision-Language-Audio Generation via Pure Code Representation》
- **核心主张**：语言、图像、视频、音频统统用**一份可执行的 SVG 代码**表达，模态对齐不再是隐空间问题，而是统一生成问题。
- **四类代码**：
  | 类 | 用什么 | 干什么 |
  |---|---|---|
  | CodeImage | `<path>`、`<linearGradient>`、`<g>` | 画形状、光影、材质 |
  | CodeVideo | `<animateTransform>` 或 CSS `@keyframes` | 平移/旋转/缩放/显隐 —— 动作与时间 |
  | CodeLanguage | `<text>`（排版）或 `<path>`（书法笔画轮廓） | 多语种文字 |
  | CodeAudio | 自定义 `<audio>` 内的 `<cosine>` / `<band>` + JS 解码器 | 音频：MDCT (C-DCT) 量化的余弦系数 + 频带能量包络；JS 做逆变换 + overlap-add 重建波形 |
- **9 个任务**（§4）：文→字、文→图、图→图、文→视频、图+文→视频、**视频→视频（PixelVideo→CodeVideo）**、文→音频、文→视频+音频、图+文→视频+音频。
- **官方示例（blog Figure 2）**：一个 4.4 秒场景 = 1 份 SVG：画面（哆啦 A 梦）+ 举杯动作 + 英文字幕 + 语音。

## 2. 关键实测事实（2026-12-15）

- **GitHub**：`QwenLM/Qwen-SVG`，created 2026-12-08，20 commits，**3.3k star / 137 fork**。
  - **仓库里只有** `README.md`、`README.zh-CN.md`、`Qwen-SVG-tech-report.pdf` —— **没有模型权重、没有推理代码**。
  - 8 个 open issue 全在问开源/权重（"会开源吗"、"Release Qwen-SVG on Hugging Face"、"does weight will be opened？"）—— 官方未回。
  - 仓库未标 license。
- **官方样例 SVG**（README 里的蝴蝶动画，我下载后逐字节统计）：
  - **26,046 字节**；`<path>` 49 个、CSS `@keyframes` 9 组、`<set>` 10 个、**0 个 `<script>`**（纯 SVG+CSS 动画）。
  - 结构：`<defs>` 里放渐变和可复用 `<g id="r-shape-...">`，主体用 CSS keyframes 驱动。
- **音频编码细节**（论文 §3.3）：16 kHz 样例，窗长 64 ms、步长 32 ms（N=512）；每个 `<cosine at="…" gainOffsetDb="…" bins="…">` 存一帧的量化系数（q9: −9…9）；`<band>` 存 11 个频带的能量包络。**渲染依赖一个 JavaScript 解码器**，不是纯静态 SVG。
- **能力边界（论文自己说的）**：SVG 的「表达上限」还不能覆盖真实世界的全部复杂度，只是一个初始探索；它生成的是「看起来对」的矢量画面，不是几何/物理真值。

## 3. 与我们项目目标的关系

目标原文：**手动输入意图（或给参考 视频/折叠步骤图）→ 生成器 → 标准文件 及预览 → 交付 折叠视频（短视频 有内容）或 教学图。**

| 环节 | 我们现有 | Qwen-SVG 能否用 |
|---|---|---|
| 意图 → 折痕图 | `generate`（8 内置 pattern + 20 模板 + intent 族）→ `.fold` + `.svg` + 验证 | ❌ 不保证 Kawasaki/Maekawa/可平折，产出不是 FOLD |
| 视频/步骤图 → 折痕图 | **没有**（无 CV/图像解析；`analyze` 明写 SVG 不支持；`generate` 注「repo 内无 CP SVG→FOLD 转换器」） | ❌ PixelVideo→CodeVideo 只是把视频里的物体运动转成关键帧（视觉近似），不是几何反推；步骤图还缺隐藏层信息 |
| 几何判据 | `analyze` / `kawasaki` / `maekawa` / `selfintersection` / `fold` | ❌ 无折纸几何逻辑 |
| 预览 | `fold --animate`（HTML）、`webgl`、`render`（PBR） | ⚠️ 可借鉴**单文件 SVG 动画**形态（CSS keyframes） |
| 折叠短视频 | `record`（Playwright + FFmpeg）、`fold --frames` | ⚠️ CodeVideo 是一份 SVG 自带动画；实际转 mp4 仍需截图/录屏 + 编码 |
| 教学图（步骤图） | **没有** | ⚠️ 只能借「字幕/标注排版」（CodeLanguage）与网格布局思路；几何图形必须我们自己画 |
| 封面 / 装饰插画 | 无 | ✅ CodeImage 可做封面/背景（等权重/API 开放后） |

## 4. 结论与决策

1. **不引入 Qwen-SVG 作为依赖**（当前无权重/无代码/无 license，不可运行）。
2. **借格式规范，不借模型**：实现 `origami deliver` —— 从 `.fold` 产出自包含 SVG 动画（CSS keyframes）+ 步骤教学图（SVG 网格）。
3. **明确不承诺**：
   - 不做「视频/步骤图 → CP」的自动解析（仍然是人工描 CP 或另立项 CV 管线）。
   - 不把「生成出来的 SVG 好看」当「折痕图几何正确」；几何正确仍只认 `analyze` / `kawasaki` / `maekawa` 的判据。
4. **跟进项**：盯 `QwenLM/Qwen-SVG` 是否放权重/API；若开放，再评估「封面插画 / 字幕排版」辅助环节。

## 5. 本轮落地：`origami deliver`

命令（v2.59.0）：

```
origami deliver <file.fold> [options]
```

- 输入：`.fold`（未折或已折均可）；先跑 `FoldAnalyzer.validateFlatFoldability()` 出报告（不通过不阻断，留给用户判断）。
- 用我们自己的折叠模拟器出 `--frames` 帧（默认 48，默认 kinematic；可选 spring-mass）。
- 产出：
  1. `<out>/<base>.animation.svg` —— **单文件 SVG 动画**：每帧一个 `<g class="frame">`，共享全局包围盒做投影（不抖动），CSS `@keyframes` 轮播 + `prefers-reduced-motion` 回退到最后帧。
  2. `<out>/<base>.steps.svg` —— **教学图**：从帧序列等距取 `--steps` 帧（默认 5），网格排列 + 每格「步骤 N · X%」标签。
  3. 可选 `--video` —— Playwright 逐帧截图 + FFmpeg 合成 mp4（可失败降级，失败时仍保留上面两个 SVG 且 exit code=1）。
- 判据（自检）：
  - SVG 通过仓库的 `xml-lite` 良构检查；
  - 同输入同参数重复运行 → 产出逐字节一致（确定性）；
  - `--json` 报告含 `frames/steps/validation/artifacts/bytes`。

**落地状态（2026-12-15）**：已实现并提交 `d101fb1`（v2.59.0，branch `chore/v2.47.0-closeout`，未 push / 未打 tag）；`50902db` 加上**一次性输入**（`--pattern` / `--intent` / `--template` → 同时产出标准 `.fold`+`.svg` 与交付物，与 `<file>` 互斥）；`27a561a` 透传 pattern 细粒度参数（`--arms/--rings/--radius/--grid/--rows/--cols/...` + `--pattern-width/--pattern-height`）。
`npm test` 37 suites / 773 tests 全过（新增 `tests/unit/deliver.test.js` 9 个）。
端到端实跑：`deliver --pattern crane --video` → crane.fold + crane.svg + crane.animation.svg 225,845 B + crane.steps.svg 24,088 B + crane.mp4 230,684 B（48 帧 / 12 fps）；`--intent base --motif birdbase` 与 `--template birdBase --copies 3 --rotate 120` 都跑通。
视觉核验：steps.svg 5 格网格（步骤 1–5，0%→100%）；animation.svg 抽帧（30%）正常显示。

## 6. 引用

- arXiv: https://arxiv.org/abs/2612.15631 （2026-12-09）
- 官方博客：https://qwen.ai/blog?id=qwen-svg （2026-12-10）
- GitHub：https://github.com/QwenLM/Qwen-SVG
- 样例 SVG（蝴蝶）：README 第三条链接（26,046 B，实测下载检查）
