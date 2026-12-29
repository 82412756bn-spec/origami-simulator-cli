# 文档索引（INDEX）— 出口统一表

> **原则**：每类事实只有一个「唯一出口」文件；其它文档只链接、不复述。
> 改了数字或状态，只改**唯一出口**那一处。`npm run docs:check` 会校验出口是否漂移。

## 唯一出口（current）

| 想知道 | 唯一出口 |
|---|---|
| **现在是什么状态**（版本 / 测试数 / 能力 / 缺口 / 技术债 / 待决策）| [STATUS.md](STATUS.md) |
| **目标是什么 / 有没有偏离**（3W2H 交付物 × 验收判据 × 状态）| [GOALS.md](GOALS.md) |
| **研究资料**（增量入口：命名 / frontmatter / 4 步）| [research/README.md](research/README.md) |
| 改了什么（历史）| [CHANGELOG.md](../CHANGELOG.md) |
| 命令清单与用法 | `origami --help`（**唯一出口**）· 详解 [COMMAND-REFERENCE.md](COMMAND-REFERENCE.md) |
| 代码怎么组织（模块 / 函数）| [MODULE-MAP.md](MODULE-MAP.md) |
| 遗留缺口 | [TODO-LEGACY.md](TODO-LEGACY.md) |
| 验证纪律 / 边界（「必要条件≠验收」）| [VERIFICATION-BOUNDARIES.md](VERIFICATION-BOUNDARIES.md) |
| 分析器字段说明 | [FOLD-ANALYZER.md](FOLD-ANALYZER.md) |
| 包装线 | [PACKAGING.md](PACKAGING.md) |
| BP Studio 移植记录 | [BOXPLEAT-PORT-PLAN.md](BOXPLEAT-PORT-PLAN.md) |
| 语料健康 | [CORPUS-HEALTH.md](CORPUS-HEALTH.md) |
| 官方 25 例全量基线（A 方案）| [OFFICIAL-BASELINE.md](OFFICIAL-BASELINE.md) · `benchmarks/official-25-baseline.json` |
| 性能回归机制（阈值 / baseline / 状态优先级） | [PERF-REGRESSION.md](PERF-REGRESSION.md) · `scripts/run-perf-regression.js` · `artifacts/performance/` |
| 性能回归稳定版发布说明（M6-43 封版） | [PERF-REGRESSION-RELEASE.md](PERF-REGRESSION-RELEASE.md) |
| 跨平台 canvas 取证 | [CANVAS-PLATFORM.md](CANVAS-PLATFORM.md) |
| agent skill 说明 | [AGENT-SKILL.md](AGENT-SKILL.md) |
| 快速上手 | [README.md](../README.md) |

## 历史快照（各带「已过时 / 快照」banner，不要再当现状读）

| 文件 | 是什么 | 状态 |
|---|---|---|
| [PROJECT.md](PROJECT.md) | 2026-11-26 v2.47.0 的项目文档 | 历史（头部已标）|
| [ARCHITECTURE.md](ARCHITECTURE.md) | 2026-04-16 的架构说明 | 历史（头部已标）|
| [TESTS.md](../TESTS.md) | 2026-11-26 的测试手册 | 历史（头部已标）|
| [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md) | v2.47.0 发布清单 | 历史（头部已标）|
| [VERIFICATION-AGAINST-OFFICIAL.md](VERIFICATION-AGAINST-OFFICIAL.md) | v2.48.1 官方 78 例验证 | 历史 |
| [origami-simulator-cli.md](origami-simulator-cli.md) | 早期 CLI 说明 | 历史 |
| [../PACKAGING-ENHANCEMENT.md](../PACKAGING-ENHANCEMENT.md) | 包装增强 v1.5.0 | 已标过时 |
| [BOXPLEAT-DESIGN-NOTES.md](BOXPLEAT-DESIGN-NOTES.md) | BP 设计笔记 | 参考 |

## 参考资料 / 参考项目 / 分析 / 融合（项目外 + 项目内）

> 这一节登记「用户给的参考资料 → 调研 → 参考项目源码 → 融合落点」的完整链路。
> 外部路径不在本仓库、**会移动或丢失（尤其 /tmp）** —— 以本表为位置索引。

### 引入级（图例）— 读表前先看

| 级 | 含义 | 代码在仓库？ | 是 npm 依赖？ | 例子 |
|---|---|---|---|---|
| **已 vendor** | 第三方源码收进仓库（+LICENSE+README）| 是 | 否 | `src/solver/defox/`（MIT）|
| **已 port** | 我们重写的 JS（文件头写 Source）| 是（port 版）| 否 | `src/boxpleat/bp/`（MIT，见其 `LICENSE`）|
| **在线 oracle** | 用对方官网/服务做判据，不 vendor 代码 | 否 | 否（运行时需网络）| Origami Simulator |
| **只读参考** | 只读思路/文档，不引入代码 | 否 | 否 | ORIPA（GPL，禁抄）|
| **未融合** | 调研过，没用 | 否 | 否 | Oriedita · DeltaMod |

> `package.json` dependencies 只有 ajv / commander / earcut / pdf-lib / pdf-parse / playwright / three
> —— **没有任何参考项目是 npm 依赖**。参考项目源码只在 `~/文档/defox-source`、`/tmp/origami-survey/`，
> **不在仓库里、不是构建所需**（除已 vendor / 已 port 的那两份）。

### 用户给的参考资料（原始）

| 资料 | 存放位置 | 说明 |
|---|---|---|
| 微信文章《折纸辅技｜11 款折纸软件汉化版》（公众号「折纸日常」）| `~/下载/mp.weixin.qq.com-折纸辅技11款折纸软件汉化版文成纸艺/`（`.md` · `.pdf` · `images/`）| rayna 给的入口资料（11 款软件）|

### 调研 / 项目分析（12-25 起）

| 文档 | 位置 | 说明 |
|---|---|---|
| 11 款软件模块级逆向调研 | `~/文档/Unbuntu_system/origami-survey/11-software-module-survey.md`（+ `origami-11-survey.md` · `origami-software-survey.md`）；`.ai-partner/research/origami-survey/` 另有一份 | 模块/函数级 |
| DEFOX flat-folder 评估（`docs/research/` 增量示例，adopted）| [research/2026-12-26-defox-flat-folder-eval.md](research/2026-12-26-defox-flat-folder-eval.md) | → `src/solver/defox/` |
| OrigamiPieceFinder 1.0 研究（2026-12-26 新增，reference）| [research/2026-12-26-origami-piece-finder.md](research/2026-12-26-origami-piece-finder.md) | 轮廓→检索≤4折库→折法（非生成）|
| **ORIPA CLI 实测**（2026-12-26，JDK21）| [research/2026-12-26-oripa-cli-verification.md](research/2026-12-26-oripa-cli-verification.md) | 外部 oracle：可判局部可平折、可折叠、faceOrders |
| **三工具深挖**（Origamizer 0.47 / Freeform Origami 1.1 / Origami Editor 3D 1.3.5，2026-12-27，reference）| [research/2026-12-27-three-origami-tools-deepdive.md](research/2026-12-27-three-origami-tools-deepdive.md) | 原版均闭源；找到 Origamizer 两个开源复现（C++/Python） |
| 管线全景 | `~/下载/…/research/origami-pipeline.md` | INPUT→SOLVER→OUTPUT |
| 3W2H 实施方案 | `~/下载/…/research/origami-3w2h-plan.md`（§9 已补 12-26 进度）| 12-25 稿 + 12-26 更新 |
| 项目计划草案 | `~/下载/…/research/origami-project-plan.md` | 12-25 |
| 调研原始笔记 | `~/下载/…/research/origami-survey.md` · `…/survey-origami-software.md` | — |
| Vision 判定 / 梯度结果 | `~/文档/Unbuntu_system/consulting/unbuntu-system/research/origami-vision-decision-2026-12-18.md` · `GRADIENT0-RESULTS-2026-12-18.md` | |
| T-066 基线 / 调研 | `~/文档/Unbuntu_system/consulting/unbuntu-system/research/t066-baseline-2026-12-16/` · `t066-mature-methods-research-2026-12-16.md` | |
| T-066 postmortem | `~/文档/Unbuntu_system/research/t066-cp-mv-assignment-postmortem.md` | 12-25 |
| T-088 preflight | `~/文档/Unbuntu_system/consulting/unbuntu-system/research/t088-boxpleat-fan-parity-preflight.md` | |
| 记忆笔记 | `~/.qwenpaw/workspaces/default/memory/2026-12-{15,22,25,26}/…origami*.md`（12-26 的 `origami-solver-capability-audit.md` 最全）| |
| digest 方针 | `~/.qwenpaw/workspaces/default/digest/personal/origami-pipeline-graded-improvement-policy.md` · `origami-project-release-constraints.md` · `digest/procedure/origami-*.md` | |
| 早期研究 | `~/文档/Unbuntu_system/.ai-partner/research/opencli-origamisimulator-cli-research.md` 等 `origami-*` | |
| 语料（77 件）| `~/文档/Unbuntu_system/goods/origami-examples/` | `docs/CORPUS-HEALTH.md` |
| 预设缓存（27）| `~/.origami/presets/` | `origami presets sync` |

#### 已归档副本（`docs/research/`，2026-12-26，A 方案）

> 下面这些是**存量的副本**：原件在外部（见 `source:` frontmatter）；**以 repo 内副本为准**。
> 新增研究资料 → 直接写 `docs/research/`（规范见 [research/README.md](research/README.md)），不用两处。

| 副本（docs/research/）| 原件 |
|---|---|
| [2026-12-25-origami-3w2h-plan.md](research/2026-12-25-origami-3w2h-plan.md) | `~/下载/…/research/origami-3w2h-plan.md` |
| [2026-12-25-origami-pipeline.md](research/2026-12-25-origami-pipeline.md) | `~/下载/…/research/origami-pipeline.md` |
| [2026-12-25-origami-project-plan.md](research/2026-12-25-origami-project-plan.md) | `~/下载/…/research/origami-project-plan.md` |
| [2026-12-25-origami-survey.md](research/2026-12-25-origami-survey.md) | `~/下载/…/research/origami-survey.md` |
| [2026-12-25-origami-11-software-module-survey.md](research/2026-12-25-origami-11-software-module-survey.md) | `~/文档/Unbuntu_system/origami-survey/11-software-module-survey.md` |
| [2026-12-25-origami-11-survey.md](research/2026-12-25-origami-11-survey.md) | `~/文档/Unbuntu_system/origami-survey/origami-11-survey.md` |
| [2026-12-25-origami-software-survey.md](research/2026-12-25-origami-software-survey.md) | `~/文档/Unbuntu_system/origami-survey/origami-software-survey.md` |
| [2026-12-18-gradient0-results.md](research/2026-12-18-gradient0-results.md) | `~/文档/…/consulting/unbuntu-system/research/GRADIENT0-RESULTS-2026-12-18.md` |
| [2026-12-18-origami-vision-decision.md](research/2026-12-18-origami-vision-decision.md) | `~/文档/…/consulting/…/origami-vision-decision-2026-12-18.md` |
| [2026-12-15-packaging-line-audit.md](research/2026-12-15-packaging-line-audit.md) | `~/文档/…/consulting/…/packaging-line-audit-2026-12-15.md` |
| [2026-12-18-packaging-window.md](research/2026-12-18-packaging-window.md) | `~/文档/…/consulting/…/packaging-window-2026-12-18.md` |
| [2026-12-15-qwen-svg-research-note.md](research/2026-12-15-qwen-svg-research-note.md) | `~/文档/…/consulting/…/qwen-svg-research-note-2026-12-15.md` |
| [2026-12-16-t066-mature-methods-research.md](research/2026-12-16-t066-mature-methods-research.md) | `~/文档/…/consulting/…/t066-mature-methods-research-2026-12-16.md` |
| [2026-12-16-t066-tiger-collection-audit.md](research/2026-12-16-t066-tiger-collection-audit.md) | `~/文档/…/consulting/…/t066-tiger-collection-audit-2026-12-16.md` |
| [2026-12-24-t088-boxpleat-fan-parity-preflight.md](research/2026-12-24-t088-boxpleat-fan-parity-preflight.md) | `~/文档/…/consulting/…/t088-boxpleat-fan-parity-preflight.md` |
| [2026-12-15-video-stepdiagram-to-crease-pattern-proposal.md](research/2026-12-15-video-stepdiagram-to-crease-pattern-proposal.md) | `~/文档/…/consulting/…/video-stepdiagram-to-crease-pattern-proposal-2026-12-15.md` |
| [2026-12-25-t066-cp-mv-assignment-postmortem.md](research/2026-12-25-t066-cp-mv-assignment-postmortem.md) | `~/文档/Unbuntu_system/research/t066-cp-mv-assignment-postmortem.md` |
| [2026-12-26-defox-flat-folder-eval.md](research/2026-12-26-defox-flat-folder-eval.md) | 新写（2026-12-26，adopted）|
| [research/README.md](research/README.md) | 规范 |

> 仍留在外部、未搬：`t066-baseline-2026-12-16/`（13M，含图）· `.ai-partner/research/` 9 篇旧研究 · `memory/` · `digest/` · `/tmp/origami-survey/` 源码克隆。

### 参考项目源码（上游）

| 项目 | 位置 / 版本 | 许可 | 用途 |
|---|---|---|---|
| DEFOX / step-folder | `~/文档/defox-source`（commit `215584b`）| MIT | SOLVER（flat-folder）→ 已 vendor |
| BP Studio `box-pleating-studio` | 上游 GitHub @`44e77d4`（v0.8.8）；**本机无 checkout**（`tests/parity/README.md` 有 provenance）；port 的 LICENSE 在 `src/boxpleat/bp/LICENSE` | MIT © 2020-PRESENT Mu-Tsun Tsai | `src/boxpleat/bp/` 移植来源 |
| Origami Simulator | 官网 origamisimulator.org（`~/.origami/presets` 27 个本地缓存）| MIT | 官方 oracle 截图 / `remote-verify` / `screenshot` `record` |
| ORIPA | `/tmp/origami-survey/oripa` | GPL-3.0 | 只读思路（不可借代码）|
| Oriedita | `/tmp/origami-survey/oriedita` | MIT | 调研 |
| DeltaMod | `/tmp/origami-survey/deltamod` | MIT | 调研 |
| Origami Simulator（源码）| `/tmp/origami-survey/OrigamiSimulator` | MIT | 调研 |
| OrigamiPieceFinder 1.0 | `~/下载/opfinder_1.0_win/opfinder-1.0/`（.class + 4 个 db）· gitee 汉化仓 clone `/tmp/origami-piece-finder-zh` | **无开源许可 → 作者授权 2026-12-26** | 形状检索 → `src/utils/piece-match.js` |

> `/tmp/origami-survey/` 是临时克隆 —— **/tmp 易失**；丢了可从 GitHub 重克隆（本项目 docs 里 `BOXPLEAT-PORT-PLAN` / `11-software-module-survey` 记了仓库地址）。

### 融合情况（参考 → 我们落地到哪）

| 参考项目 | 落点（本仓库） | 状态 |
|---|---|---|
| **DEFOX / step-folder** | `src/solver/defox/`（12 js / 2,889 行，MIT）· `origami layer-order`（`--from-fo`/`--verify`）· `src/solver/defox/README.md` · CHANGELOG v2.137.4/5 | ✅ **已 vendor**（ESM→CJS 机械转；F 线崩已知）|
| **BP Studio** | `src/boxpleat/bp/`（51 + sweep 18 文件，附 `LICENSE`）· `tests/parity/fanParity.js` + `golden.txt`（2208 例）· `docs/BOXPLEAT-PORT-PLAN.md` | ✅ **已 port**（逐位一致）|
| **OrigamiPieceFinder** | `src/utils/piece-match.js` · `src/commands/piece-match.js` · `scripts/opfinder-db-to-json.py` · `docs/research/2026-12-26-origami-piece-finder.md` | ✅ **已 port**（CJS 重写；作者授权 2026-12-26）|
| **Origami Simulator** | `src/commands/remote-verify.js` · `src/utils/presets.js` · `src/utils/preset-cache.js` · `docs/VERIFICATION-BOUNDARIES.md`（官方截图当「像不像」判据）| ✅ **在线 oracle**（浏览器驱动，非 vendor）|
| **ORIPA** | 只读参考（Kawasaki/Maekawa/折痕图概念）；`docs/VERIFICATION-BOUNDARIES.md` / 11-software-module-survey | ⚠️ **只读参考**（GPL 限制）|
| **Oriedita / DeltaMod** | 仅调研报告 | ⚠️ 未融合 |

（融合细节的「唯一出口」：本表 + [STATUS.md](STATUS.md) 的「已落地的能力」。）

## 维护规则

1. 新写文档前先看本表 —— 有出口就在出口改，不要新开一份复述。
2. 数字（版本 / 测试数 / 命令数 / 源码行数）**只写**在 `STATUS.md` 的「关键数字」表。
3. 别的文档要提现状 → 链接 `STATUS.md`，不写数字。
4. 文档过时：在文件头加一行 `> ⚠️ 历史快照（日期 / 版本）— 现状见 docs/STATUS.md`，并在本表「历史快照」登记。
5. 提交前跑 `npm run docs:check`。
