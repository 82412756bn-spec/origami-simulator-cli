# M6-59-AU — Persistent Alternative AVL Tree Full-Sweep Trajectory Replay

**最终结论（并存）：**

- `PERSISTENT_ALT_TREE_CHANGES_REMOVAL_ORDER_75_OF_86`
- `PERSISTENT_ALT_TREE_CHANGES_INSERTION_CATEGORY_13_OF_86`
- `PERSISTENT_ALT_TREE_CHANGES_P_COORDS_11_OF_86`
- `SP_SE_UNCHANGED_86_OF_86`
- `FACE_CELL_SEMANTIC_CHANGE_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED`

## AU1 — 方法

对 AR 的 86 个事件逐个使用其 non-base z-witness 构造顺序：

1. 目标 seq 前，production Q active identity set 与 witness order 节点集必须完全一致
2. production precheck 必须返回 AF survivor
3. 用同一 point_comp/AVL class 按 witness 顺序重建 Q
4. 插入 pending event 返回 competing z
5. 此后整段 sweep 持续使用该替代树

86/86：status ok、intervention applied、active set matched。

## AU2 — 完整 sweep 结果

| 指标 | 结果 |
|---|---:|
| 事件总数 | 86 |
| active set exact match | 86/86 |
| 插入总数 | 全部 18,690 |
| removal/event order 改变事件 | **75/86** |
| 首次 removal 差异最大范围 | diff max 9,745 |
| removal 长度变化 | 5/86（11,906 → 11,907） |
| 插入接受类别序列改变事件 | **13/86** |
| 类别 diff 最大 | 3 |
| P 精确等于生产 | 75/86 |
| **P 坐标改变** | **11/86** |
| SP 精确等于生产 | **86/86** |
| SE 精确等于生产 | **86/86** |
| P 长度 | 11,333 全部 |
| SP 长度 | 22,489 全部 |
| SE 长度 | 22,489 全部 |

11 个 P 改变事件全部只差在同一个 P index **1959**，且都只差 1 个坐标：

- max coordinate distance：**7.667352498812746e-8**
- coordinate set symmetric diff：2
- 关系：P_changed 且 insertion category changed = 9；P_changed 但 category unchanged = 2

逐事件轨迹与差异在：

`au3-persistent-trajectory-registry.jsonl`

## AU4 — 边界

已证明：
- 持续替代 AVL 树会改变后续 removal/processing order（75/86）
- 会改变插入接受类别序列（13/86）
- 会改变最终 P 坐标（11/86，单 index 1959，最大距离 7.667e-8）
- SP/SE 在 86/86 全部精确不变

未证明：
- 11 个 P 坐标改变事件的 face/cell/geometry/incidence 变化（未独立重算）
- 持续替代树与 survivor/z 哪个语义正确
- 多事件同时持续替代树组合场景
- 生产输出损坏或生产修复

由于 P 坐标确实发生变化，不能假设 downstream CP/CF/FC/SF/face/cell 不变；需要后续单独的 candidate-only face/cell 对照。

status：

`PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_AND_P_COORDS_11_OF_86_SP_SE_UNCHANGED_FACE_CELL_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED`

## AU6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AT 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**AU 不批准生产接入或生产修复设计。**
