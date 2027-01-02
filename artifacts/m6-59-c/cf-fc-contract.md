# M6-59-C · CF / FC 契约设计

> 设计评审；不修改生产代码。依据：M6-59-A（14/33 例对偶违例、1532/136099；10/33 例 BFS 路径依赖）、M6-59-B（Polygami FC 空、shell14 BF 51 对几何 0、miyamoto cell 694 假含 71）。

## 1. 现状与语义问题

当前（`conversion.js:467-541` `EF_FV_P_SP_SE_CP_SC_2_CF_FC`）：
- `CF[cell]` = 用 **BFS 跨 segment 对 `SF_map` 做对称差（XOR toggle）** 得到的面集合；`FC[face]` 由 `CF` 反建（510-516）。
- 语义混用：`CF` 同时被当作 (a) cell 的“面栈”，(b) `CF_2_BF`/ExF `CF[c1]∩CF[c2]` 的输入。它**不验证几何**：
  - miyamoto cell 694：`CF[694]` 含 71，但 `area(cell∩71)=0.00102`（sliver），质心不在 71 内（M6-58-B）。
  - shell14：`CF_2_BF`/BF 的 51 对几何交集全为 0（M6-59-B B5）。
  - Polygami：face 121/122/133 `FC=[]`（36/36），完全没进 CF 体系。
  - 对偶违例 1532/136099（14 例）、BFS 起点变化 10/33 例（最大 shell14 98.3%、FTpoly7 74.8%）。

## 2. 建议契约（分层定义，不把 CF 当真值）

引入两个不同概念（不要继续用一个 `CF` 同时表示）：

### 2.1 `CellFaceGeometryRelation`（几何事实）
对每个 `(cell c, face f)`，用 Geometry Oracle 判定关系：
`cell-face-positive-area` / `cell-face-boundary-touch` / `cell-face-disjoint` / `cell-face-ambiguous`。
- 定义：cell 多边形与 face 折叠多边形的 `FaceRelation`（调用 oracle，面积比相对 min(cell_area, face_area) 或绝对 floor——需标注）。
- 仅在 `positive-area`（或显式接受 `ambiguous` 并标注）下允许作为“关联证据”；**boundary-touch 不自动产生关联**（与 M6-59-C 指令一致：研究边界接触是否应产生关联，默认先 `boundary-touch ≠ association`，记录待评审）。

### 2.2 `CF/FC`（计算关联，保留为拓扑索引）
- 保留 `CF`/`FC` 作为 cell 拓扑索引（现有算法可直接复用），但 **不得作为变量存在性的最终真值**。
- 明确正向/反向一致性：
  - **R1**：`f ∈ CF[c] ⇔ c ∈ FC[f]`（当前实现满足：M6-58-B 检查过 CF/FC inconsistent memberships=0；仍需全局断言）。
  - **R2（编码一致性）**：`CF[c]` 中不含 `undefined/null`；长度 0 边不进 CF（当前零面边 `[undefined]` 会污染 SF_map→CF→FC[undefined]；M6-57/M6-58-B）。
  - **R3（几何对齐，软校验）**：对 `f ∈ CF[c]`，应满足 `CellFaceGeometryRelation ∈ {positive-area, ambiguous}`；若为 `disjoint/boundary-touch` → 记为 `CF_geometry_false_positive`。
  - **R4（覆盖完整性，软校验）**：对 Geometry Oracle 判定的每个 `positive-area-overlap` 面 pair，必须至少有一个 cell 同时含两面（`positive-area` 或 ambiguous），否则记为 `CF_coverage_gap`（例：Polygami 36 pair 全部违反 R4）。
  - **R5（对偶一致性，软校验）**：对 `SC[i].length==2` 的 segment：`CF[c1] Δ CF[c2]` 与 `SF_map(seg)`（faces bounding segment）应相等；不等 → `dual_violation`。**不直接当错误**，按类别归因：
    - 合法例外候选：同一 segment 含多条边/重叠边（SE len>1）、face 边界与 segment 共线、tiny/零面积面、cell 边界的合法接触；
    - 非法：传播误差/漏覆盖。
    每次输出 violation 的 seg/cells/diff/sf/SE/incident face health，供分类。
  - **R6（face 覆盖）**：每个健康且正面积的面至少应出现在一个 cell/FC 中（当前 Polygami 121/122/133 为空）；空则 `orphan_face`（先记录，非过滤）。

### 2.3 Cell 覆盖完整性检查
- 从 Geometry Oracle 的 positive-area pair 的 intersection 区域取代表点（顶点/质心/网格采样，记录采样策略与 provenance），查询这些点落在哪些 cell（point-in-cell），核对 `CF` 是否包含两面。
- 若点落在 cell 但 CF 缺面 → `CF_face_association_missing`（Polygami 36/36 正是此阶段）；
- 若点不在任何 cell 内 → `cell_coverage_gap`（平面化/多边形覆盖问题）。
- 反例：B2 中 36 对统一是 `cell_covers_point_but_CF_misses_one_face`（face 121/122/133 `FC=[]`），不是 cell 覆盖缺失；由此把修复定位到 face-cell 关联阶段。

## 3. 合法例外（不允许一刀切断言）

- 对偶违例不能直接判定为 bug：需先枚举合法来源（M6-59-A：1532 条中 816 条涉及自交面，1220 条邻 cell 面积/bbox<1e-5，14/14 例有近共线；存在大量合法窄 cell 候选）。
- 设计一个 `cell_exception_registry`（机读）：每条例外带原因分类与证据，评审后才决定是否永久合法。
- 边界接触：`cell-face-boundary-touch` 默认**不**写入 CF 关联；但作为 `contact_evidence` 单独保存，供 ExF/ExE 语义层使用（避免把“接触”误读为“内部共 cell”）。

## 4. 输出（验证层产物）

- `cell_relation_report`：`cells`, `CF/FC` 一致性、R3/R4/R5/R6 各自的违例计数 + 列表（seg/cell/face/pair/原因）。
- `orphan_faces`（FC=[]）：Polygami 121/122/133、Moosers 零面积面等。
- `coverage_gap_pairs`：几何 true 但无 cell 覆盖的 pair。
- `dual_violations` 分类计数：涉及自交/近共线/sliver/SE_len>1/未知。

## 5. 与变量层的关系（核心设计）

**CF/FC 不是变量生成的必要真值，而是候选/验证结构**：
- 候选来源可以包括 CF/FC（高效），最终 `FaceRelation=positive-area-overlap` 由 Geometry Oracle 决定。
- `CF` 对偶一致性作为**诊断与修复信号**，不直接决定 BF；但若某 candidate pair 几何 true 而 `CF` 缺失（Polygami 类），则验证层必须暴露 `CF_coverage_gap`，而不是让 BF 静默漏掉。
- 保留“CF 作为索引”的性能价值，但禁止把它包装成几何事实；所有下游输出带 `evidence.source = geometry-oracle | cell-index | both`。

## 6. 验收判据（后续阶段）
1. 在 33 个 CF-reachable 例上，R1/R2 必须 100% 通过；R3/R4/R5/R6 输出完整计数且均有归因。
2. 反例：miyamoto `(71,112)` 被标 `CF_geometry_false_positive`（cell 694 对 71 为 sliver/boundary）；Polygami 36 对被标 `CF_coverage_gap`/`orphan_face`（不进入 BF）；shell14 51 对被标 `CF_geometry_false_positive`；B1 8 对的共享 cell 被标 `positive-area`/`ambiguous` 通过。
3. 不把任何 CF 违例直接变成生产硬断言，先产出 registry 供评审。
