---
date: 2026-12-16
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/t066-mature-methods-research-2026-12-16.md
status: reference
---

# T-066 网络检索：视频/步骤图 → 折痕图 的成熟方法（2026-12-16）

> 为「参考视频 / 步骤图 → 折痕图（精确 CP）」找现成方法。检索范围：2020–2026 学术论文 + 开源工具。

## 1. 最相关：FoldingAgent（SIGGRAPH Asia 2026）

- **论文**：arXiv:2609.00377《FoldingAgent: Inferring Parametric Origami Procedures from
  Demonstration Videos》（Weizmann + MIT，Moriya/Raab/Vinker/Dekel；2026-08-31）。
- **有代码 + 数据**：<https://github.com/maya-moriya/FoldingAgent> ·
  HF dataset `mayaweiz/PurelandFold` · 项目页 maya-moriya.github.io/origami-page。
- **做什么**：输入折纸演示视频的关键帧序列 → 输出**参数化折纸程序**（每步状态 S=(V,F,E,O,L)
  + 动作序列）→ 可转 CP。
- **方法**：VLM（Gemini 3.1 Pro Preview）作 agent + 工具库（origami simulator 动作 /
  viewing / checkpoint / visual critic）+ controller；支持回滚重规划（rollback）。
  动作空间只 5 原语：`add_vertex / fold / unfold / rotate / flip`。
- **范围**：**Pureland origami**（纯平原折：每条折痕都是直线简单折）——**不含**千纸鹤的
  petal fold / reverse fold 之类复杂折法。
- **评测**：PurelandFold（27 条，OrigamiWay 40 个 pureland 中取）+ 自录视频；指标
  CV（flat-folder 可编译）/ TSS / GS / CS / FFS / CPD。
  结果：100% 完成、CV 96%、TSS 0.90、CS 0.77、用户研究胜 80–84%；
  **成本：平均 140 次 query / 序列、4M input token、68K output、约 $8.9 / 序列**；
  critic 准确率 88%。
- **限制**：遮挡；同时发生的复合动作；尚未延伸到非 Pureland 复杂折法。

## 2. 相近的图像/图解读取工作（比 FoldingAgent 早/弱）

- **Shimanuki et al. 2003**：读干净的教材折纸插图（drill-book illustrations）。
- **Kato et al. 2025**：从 before/after 图像对预测折痕线（受控环境、词汇表小）。
- **ACPR 2025**：《Origami Crease Recognition for Automatic Folding Diagrams Generation》
  （Springer 2026, pp 16–31）——折痕识别方向（自动折叠图解生成）。
- **Kato 2007**《Automatically Making Origami Diagrams》——方向相反（CP→图解）。
- 综述引用还有：OrigamiSpace（Xu 2025）、OrigamiBench（Agarwal 2026）。

## 3. 生成方向（不是我们要的方向，但可参照）

- **COrigami**（Google DeepMind，arXiv:2606.26299，2026-06）：自然语言 → stick figure →
  box-pleat packing → flat-foldable CP → 仿真塑形。
  （说明：即使最强的 AI 研究，直接从像素/文本生成 CP 也不是端到端成功的；
  他们直接用 LLM 生成 SVG-CP 的 baseline 只有 ~60% flat-foldability。）

## 4. 开源工具（现成可用）

- **FOLD** 格式（Demaine/Ku/Lang）— 标准交换格式（我们已用）
- **Flat-Folder**（origamimagiro）— 有效平折态计算（FoldingAgent 的 CV 指标用它）
- **Origami Simulator**（Ghassaei 2018）— FOLD/SVG 折叠模拟
- **Oriedita / Orihime / ORIPA / CP-editor** — CP 编辑器 + 平折判定
- **Creasy**（xkevio/Creasy）— CP → 折叠步骤（反向）
- 列表：<https://oriedita.github.io/awesome-origami/>

## 5. 对我们 T-066 的结论

1. **「视频 → CP」的成熟方法 = FoldingAgent**（有代码/数据，可复现），但**只覆盖 Pureland**
   ——千纸鹤（有 petal fold / reverse fold）**不在其动作空间内**（论文自己说扩展需要更强 VLM）。
2. **「步骤图（图）→ CP」没有现成的端到端成熟工具**；只有零散研究（Kato/Shimanuki）且受控。
3. 现实可行的三条：
   - **A（人工/半自动）**：用 VLM 读步骤图 + 我们的 `analyze/kawasaki/maekawa` 判据筛选；
   - **抄 FoldingAgent 的思路**：VLM agent + 5 原语 simulator + critic + 回滚（需先有 Pureland
     样例；成本 ~$9/序列）；
   - **视频缩略图 → 矢量**：自定义图像处理（无现成工具）。
4. 我方现状：`flat_crane.fold` 全过（42/42）可作标准千纸鹤 CP 的精确结果；
   视频缩略图（168px）分辨率只够结构对照。
