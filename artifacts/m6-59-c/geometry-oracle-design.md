# M6-59-C · Geometry Oracle 设计

> 设计评审，不实现生产代码。输入：折叠态面多边形（Vf/FV/Ff）；输出：FaceRelation / EdgeFaceRelation + provenance。
> 硬约束：**不允许把 sampling 结果直接当作精确几何证明**；无法判定的保留 `ambiguous`。

## 1. API 草图（接口级，非生产代码）

```
oracle.faceRelation(faceA, faceB, cfg) -> {
  relation: 'positive-area-overlap'|'disjoint'|'boundary-touch'|'degenerate-contact'|'zero-area-face'|'self-intersecting'|'ambiguous',
  score: { intersection_area, area_a, area_b, ratio_to_min_area },
  method: 'convex-clip'|'triangulation+clip'|'sampling-estimate',
  proof: 'exact'|'sampling-estimate'|'inconclusive',
  eps_rel_list, thresholds, boundary: {...}, health: {...},
  provenance: { input_id, input_sha256, geometry_hash, oracle_version, scale }
}
oracle.edgeFaceRelation(edge, face, cfg) -> EdgeFaceRelation + flags + eps sensitivity + provenance
```
- 缓存以 `(geometry_hash(A), geometry_hash(B), cfg_hash)` 为 key；`geometry_hash` 由顶点坐标/面顶点序列/scale 决定。
- 输入快照（面多边形、坐标、eps、阈值）随结果一并保存，保证每个判定可复算。

## 2. 分层求解策略（exact-first，失败降级）

1. **FaceHealth 前置**：对每个面计算折叠态/展开态面积、自交、重复顶点/重复坐标、凸性、等周比。若任一面 `zero-area/collapsed/self-intersecting`，返回对应主分类（或升级为 `self-intersecting` 优先），不进入裁剪。
2. **凸面—凸面**：`Sutherland–Hodgman` 精确裁剪 → 交集多边形面积（shoelace）→ `proof=exact`。例：miyamoto 71/112、Polygami 121/5 等。
3. **简单非凸面**：耳切三角剖分（ear clipping）+ 逐三角形凸裁剪面积求和 → `proof=exact`（需要 triangulate 成功；若退化/自交失败降级）。
4. **非简单面（自交/重复/退化）**：不允许声称精确；用确定性采样 (N=256 与 N=512 两档) 给区间估计，标 `proof=sampling-estimate`、`ambiguous`（除非精确边界判据可证明 0 或 >0；当前设计默认 ambiguous）。**采样结果不做 variable existence 证明**。
5. **边界关系**：独立于面积，输出 proper/endpoint/collinear/strict/no 的 flag 与 eps 敏感性（`eps_rel_list`），供约束语义层使用。

> 实施顺序建议（后续阶段）：先做凸面精确裁剪（已存在）→ 三角剖分 exact → 非简单面健康诊断 → 采样估算只做 diagnostics。

## 3. 统一容差与尺度

- `scale = bbox_diag(P)`（同 M6-59-A 口径）或 `max(face bbox)`；所有距离容差用 `eps_rel · scale`。
- 容差列表固定为 `eps_rel = [1e-4, 1e-3, 1e-2, 1e-1]`（先沿用 M6-58-B/A 口径，便于比较）。
- 分离两类阈值：
  - `ratio` 阈值（area ratio）：当前证据支持 `degenerateRel=1e-5`、`positiveRel=1e-4` 作为**暂定**参数，必须在 oracle 配置中显式；灰带 `[degenerateRel, positiveRel)` → `ambiguous`。
  - 边界/角度阈值：`angleSinFloor=1e-3`（proper crossing 去端点/近平行），`collinearSinFloor=1e-6`（M6-58-B 口径）。
- **冲突处理**：同一 pair 若 `convex-clip` 与 `sampling` 分类不一致，优先 exact；若只有 sampling，输出 `ambiguous` 并把两种 N 的数值都保留（如 FTpoly7 `[221,285]` 的教训）。
- 已知问题：`TRUE_REL=1e-4` 把 FTpoly7 `[183,221]` (4.0e-4) 判 true、`[221,285]` (1.54e-4) 处于 `sampling-64` 未捕获的边界 → 必须先建最小复现测试集再定阈值，不现在调阈值。

## 4. 退化/不确定降级策略

| 情况 | 输出 | 消费方行为 |
|---|---|---|
| 面零面积/塌缩（Moosers 23） | `zero-area-face` | 不进 BF；约束引用写入 quarantine/error 记录 |
| 面自交（Moosers 9 等） | `self-intersecting` | 不进 BF；只做诊断，不声称精确面积 |
| 交集面积落在灰带（miyamoto 71/112 5.36e-6） | `degenerate-contact` 或 `ambiguous`（eps 依赖） | 不进 BF；记录为 contact evidence |
| 采样两档不一致 | `ambiguous`（`proof=inconclusive`） | quarantine，保留两种估计 |
| triangulation 失败 | 降级 sampling-estimate + ambiguous | 同上 |

- `ambiguous` 不是错误，是**一等输出**；不允许下游把它静默当 true 或 false。
- 质量门：每次批量运行输出 `ambiguous_count`、`exact_count`、`sampling_only_count`，供人工/后续判定。

## 5. 复杂度与工程约束

- 候选生成不能全量 `O(F²)`：对 FaceRelation 用 bbox 空间网格/R-tree（按 cell 或全局网格），先做 bbox 重叠过滤，再调用精确 oracle；缓存对结果去重。
- `F=1326`（shell14）候选约 878k；bbox 过滤后实际相交候选在 cell 邻域内小得多；网格 cell 粒度以 `scale/64` 起步，需基准测试。
- 每个判定可重放：保存输入 hash、参数、方法、阈值；oracle 版本号写入 provenance。
- 错误处理：任何异常返回 `ambiguous` + error provenance，不抛出中断整批普查（但生产约束生成不能静默吞）。

## 6. 验收测试（基于已有反例）

| 用例 | 期望 |
|---|---|
| miyamoto `[71,112]` | `degenerate-contact`（eps≥1e-3）或 `ambiguous`（eps=1e-4），绝不 `positive-area-overlap` |
| B1 的 8 对 | `positive-area-overlap`, `proof=exact`（非简单面标 method/proof 并在报告中注明） |
| Polygami 36 对 | `zero-area-face`/degenerate-sliver 优先（不判 robust overlap） |
| shell14 51 BF pairs | `disjoint`（ratio 0），验证 CF 假阳性 |
| FTpoly7 `[221,285]` | `ambiguous`（除非阈值/方法统一后重新判） |

## 7. 未验证假设（显式标注）
- `positiveRel=1e-4`、`degenerateRel=1e-5` 是暂定阈值，未做最小几何复现校准（M6-59-B 之后应做）。
- 非凸面 triangulation 对带孔/多连通面不适用（当前 FOLD 面是否有孔需确认）。
- `strict-inside` 对约束语义是否合法尚未验证（见 `constraint-semantics.md`）。
