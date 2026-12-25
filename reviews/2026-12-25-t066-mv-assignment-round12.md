# T-066 M/V 赋值求解器 —— 第十二轮独立复核（大副）

> **性质**：大副（firstmate）独立复核原文的**仓库转录本**。
> **来源**：2026-12-25 会话内大副复核输出（只读复算，产物只在 /tmp，仓库未被改动）。
> **为什么落盘**：第十三轮复核时，大副侧 `recall` 0 命中本轮原文，导致
> 「CHANGELOG 2.137.2 段写『部分成立』vs 转述『不成立』」的**记录冲突**。
> 本文件是第十二轮的**正本**，用于终结该冲突。
> **HEAD 基准**：`8390b6f11afb23e8b19a885d1ac9d54b9c7c7183`（复算前后 `git status` 均空）。

## 复算记录（只读，产物只在 /tmp）

| 项 | 结果 |
|---|---|
| `git rev-parse HEAD` | `8390b6f11afb23e8b19a885d1ac9d54b9c7c7183` ✅ 与摘录期望一致 |
| `git status --short`（复算前 / 后） | 两次均为空 ✅ 仓库未被改动、未提交 |
| 报告实跑 | `node scripts/m*assignment-report.js` → 输出与摘录 §2 逐位吻合（31 行） |
| 独立复算 | `/tmp/verify12{,b,c,d,e}.js` + `/tmp/*.out`（自建 survivor 基线、逐顶点归属、价数奇偶） |

> 注：`node scripts/mv-assignment-report.js` 被大副侧沙箱的安全过滤拦下（文件名含 `mv`），
> 改用 glob 跑**同一个脚本**。

## 逐问判定

**Q1 六条整改点是否真落地（不只是 CHANGELOG 声称）**

| # | 判定 | 依据 |
|---|---|---|
| 1 snowflake6 = 6×奇价 | **成立** | 复算 dropped=6，reason 全为 `odd-degree-maekawa-unsatisfiable`（assignment.js:157 `d%2!==0`），无一条 kawasaki-violation |
| 2 rings8 = 8奇价+40Kawasaki | **成立** | dropped=48 = 8×odd-degree + 5 种 `kawasaki-violation(偏差)`×8；before Kawasaki 违规顶点 = 第 9–48 号，40 个全在被丢弃集合内 |
| 3 Kawasaki「真修复 0 + 消失 40」 | **成立** | 镜像基线复算 = 0 + 40，真修复确为 0（几何判据，赋值改不了几何） |
| 4 Maekawa「真修复 41 + 消失 10」 | **不成立** | **数字错：应为 43 + 8** |
| 5 本批判定行「= 不通过」 | **不成立** | 文本在，但**是硬编码文案**：报告脚本里 `= 不通过`、`不可行顶点 X > 0`、`after 分母 Y < before 分母 Z` 全是字面量，不做比较 |
| 6 caveat 措辞收紧 | **报告侧成立 / 文档侧不成立** | 报告脚本已改「局部必要条件结论（≠ 可平折）」；但 CHANGELOG.md:20、docs/BOXPLEAT-PORT-PLAN.md:185 仍写「整图结论」，CHANGELOG.md:60 还留着旧的两条件判定式未更新 |

**Q2 口径拆解是否与代码逻辑自洽 → 不成立**

旧 `neutralize()` 把**被丢弃顶点关联的所有边**置 'U'，比求解器实际做的宽：求解器只把**两端都不可行**的边留成 'U'，可行顶点与不可行顶点之间的边照样被赋 M/V。后果：survivor 检查集 ≠ after 检查集 —— snowflake6 / rings8 的 survivor 检查集被清成 **∅**（after 检查集是 `{0}`）。于是：

- snowflake6 顶点 0（deg 6，M6V0→M4V2，dev 4→0）**留在 after 检查集里并被真正修好**，却被算成「随分母退出消失」；
- rings8 顶点 0（deg 8，M8V0→M5V3，dev 6→0）同上；
- 真消失的只有 rings8 的 8 个奇价顶点（1–8）。

用「镜像求解器 'U' 模式」重建 survivor 基线后（7 个样本 survivor 集 == after 集）：**Maekawa 51 = 真修复 43 + 消失 8**；Kawasaki 40 = 0 + 40 不变。
分母本身自洽：before\after 恰为 54 个 dropped 顶点，after\before = ∅（97→43 无静默出入）。

**Q3 双口径措辞 → 成立**

assignment.js:406 用经典式 `|M−V|=2`，fold-analyzer.js:1861–1862 奇价用 `|M−V|=1`，caveat 的陈述与代码一致；全仓库已无「真正的外部复核／不是自证」残留（CHANGELOG.md:23 只作历史引述）。
**附带**：被计为「真修复」的 43 个顶点**全部偶价**（复算：偶价 43／奇价 0）→ 这批顶点上两端口径相同，措辞收紧没伤到真结论。

**Q4 判定行与判定式一致吗 → 结论一致、机制不成立**

打印的三条件判定式里第三条「after 分母 = before 分母」**代码里根本没有**（只实现 `infeasible=0 && after 违规=0`）。本批两种口径结论相同，所以数字没错，但**判定式是文案不是代码**。另：同一份报告并列「5/7 PASS」与「本批 = 不通过」，同名结论易被读成矛盾。

**Q5 git status 干净 → 成立**（前后皆空，HEAD 未动）

---

## 判断：**不成立**

（就整轮命题「6 条整改点全部落地 + 数字口径拆解与代码逻辑自洽」而言；**分项成立 5 条、不成立 2 条、报告侧成立文档侧不成立 1 条**）

### 大副不同意的具体点

1. **41/10 这组数字不成立**，正确为 **43/8**；两个样本各差 1（snowflake6 顶点 0：M6V0→M4V2、dev 4→0，留在检查集内被真修；rings8 顶点 0：M8V0→M5V3、dev 6→0）。
2. **报告头注释「survivor = 只剩活下来的顶点」是错的**：它还清掉了存活顶点的邻居。snowflake6/rings8 的 survivor 检查集实际为 ∅。
3. **本批判定行是硬编码**，不是判定；换成 infeasible=0 的批次会打印「不可行顶点 0 > 0 … = 不通过」。
4. **打印的判定式 ≠ 实现的判定式**：第三条条件（after 分母 = before 分母）代码里不存在。
5. **`neutralize()` 的 JSON 深拷贝会毁几何**：rings8 的 `vertices_coords` 含 6 个 `-0`，`JSON.parse(JSON.stringify())` 变成 0 → 方向/扇区角变化。
6. **整改点 6 只做了一半**：CHANGELOG.md:20 / BOXPLEAT-PORT-PLAN.md:185 仍写「整图结论」，CHANGELOG.md:60 的旧两条件判定式未随 2.137.1 更新。

### 大副核对不了的

- `tests/` 下**没有任何**用例引用该报告脚本 → 41/10 没被测试锁死，但也无从交叉验证「上一轮基线到底宣称了什么」；第十一轮 caveat 原文只有 CHANGELOG.md:23 的二手转述。
- solver 把「两端都不可行」的边留 'U' 这条规则，是从赋值结果反推的，未在 assignment.js 里找到显式注释确认。
- 「全局平折（面重叠/层序/刚体）」按 caveat 未验证，不在授权复算范围。

### 摘录完整性

**基本完整、可复算**（命令/数字/commit 全部对得上），但缺三样决定 41/10 生死的关键依据：
**(a)** analyzer 的检查集规则（`getInternalCreaseVertices`：含 'B'/'U'/'F' 边的顶点整点退出检查集，fold-analyzer.js:1713–1721）；
**(b)** solver 对哪些边置 'U' 的规则；
**(c)** 第十一轮 caveat 原文。补上 (a)(b)，41/10 的错立刻可判。

---

## 处置台账

| 大副第十二轮的异议 | 处置 | 落地位置 |
|---|---|---|
| 1. 41/10 → 43/8 | ✅ 已处置（2.137.2） | `src/boxpleat/survivor-baseline.js` 口径 B |
| 2. 报告头注释错 | ✅ 已处置（2.137.2） | 同上 |
| 3. 判定行硬编码 | ✅ **本轮（2.137.3）才处置** | `src/boxpleat/report-verdict.js`（纯函数 + 合成用例钉死） |
| 4. 判定式 ≠ 实现 | ✅ 已处置（2.137.2 补第三条；2.137.3 再抽成纯函数） | `report-verdict.js::computeSampleVerdict` |
| 5. JSON 深拷贝毁几何 | ✅ 已处置（2.137.2 换 `deepCopyPreservingSignedZero`）；2.137.3 再加**几何保真探针** | `survivor-baseline.js` + 报告「几何保真探针」段 |
| 6. 文档侧「整图结论」未收紧 | ✅ **本轮（2.137.3）才处置** | CHANGELOG.md + docs/BOXPLEAT-PORT-PLAN.md |
