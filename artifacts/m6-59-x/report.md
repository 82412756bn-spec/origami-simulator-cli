# M6-59-X — SE Provenance-Preserving Segment Decomposition

**阶段结论：`SE_PROVENANCE_DECOMPOSITION_PARTIALLY_CLOSED`**

## 1. SE Provenance 重建

- 11 个 micro-segment 候选，共 28 条原始 SE edge。
- 每条 SE edge 已追溯到 EV 端点、Vf 坐标、方向、长度、EF face incidence、投影 t 与垂直距离。
- union EF faces 与 SF_map unique 一致：**11/11**。
- 重复 face incidence 的 4 个 segment：3455, 17403, 22217, 22225。

## 2. 聚合机制

生产 `L_eps_2_V_EV_EL` 使用：

- eps 量化 endpoint comparator 吸附端点（conversion.js:35-39）
- Q 端点去重（55-75）
- `on_line(eps)` 邻域纳入（88-93）
- `SL` 合并重叠 line（150-174）
- 按 snapped P pair 合并冗余 SP 并合并 SE（221-233）

11/11 micro 候选均由多条原始 line 共享同一 snapped SP segment。eps_i=22，推导 eps=3.079568280461125e-8。

## 3. Provenance-preserving decomposition 候选

- 11 个 SP segment 拆为 28 个 provenance leaf（每 SE edge 一个）。
- union EF incidence 保持：**true**。
- leaf 共享同一 snapped cell adjacency；edge 与 face boundary multiplicity 改变。
- 原 8 个 conflict faces 仍全部存在：1, 45, 46, 48, 58, 61, 64, 104。
- 额外暴露冲突 faces：7, 8, 15, 24, 26, 27, 28, 29, 34, 36, 37, 39, 40, 47, 51, 55, 57, 93, 101, 102。
- 结论：provenance 叶级拆分可恢复 per-leaf incidence，但不是 parity 修复；parallel leaves 在同一 cell pair 上 toggle 仍冲突。

## 4. 可逆性判断

- 可恢复：edge identity、EV endpoint ids/coords、EF face incidence、union face incidence。
- 未保存/不可唯一恢复：snap cluster 映射、逐 line 截取区间、raw intersection candidates。
- `exact_unsnapped_decomposition_unique=false`。
- 结论：**provenance 部分保留、部分不可逆**。必须明确标记上游信息丢失，不能通过猜测重建 unsnapped topology。

## 5. 保持性与冻结

- 原始 SP/SE/SF 结构未变：**true**
- 149 条已验证遗漏修复保持：**149/149**
- R4 20 real-overlap cells 保持：**20/20**；noise 8 保持排除
- 新增 true miss 0；false-positive mapping 0
- 8 个 conflict faces 保持 fail-closed；consistent faces 301，consistent violations 0
- core_BF=132437、pending=72、quarantine=68908
- G..W 冻结目录 419 个文件 hash 未变
- v2 hash 未变；P3 94,571 决策未变；src clean
- unit tests 10/10；property tests 10/10
- acceptance gates 10/10；invariants 15/15

## 6. 仍然 unresolved

1. 8 个 parity conflict faces 保持 fail-closed；provenance 叶级拆分不能安全修复。
2. exact unsnapped decomposition 不可唯一重建；需上游 planarization 输出 snap cluster / per-line interval / raw intersection provenance，或重新设计可证明安全的平面化算法。
3. 11 个 micro 候选、4 个 duplicate face incidence 保留为上游信息丢失证据。
4. 144 条 V unresolved membership 保持；2 条 topology pending 保留；P1-B precedence 仍 unresolved。
5. 生产接入未批准。

**X 阶段不批准生产接入。**
