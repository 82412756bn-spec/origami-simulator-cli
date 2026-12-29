# M6-56 逐边删除消融（miyamotoTower）

## 更正：M6-55 的「去重后 undefVf 0→3」

normalizeFaces 输出本身 undefVf=3（顶点 37/50/110）；undefVf=0 只在 **rebuildFaces** 之后。去重（在 normalizeFaces 上）前后 undefVf 都是 [37,50,110]。

## 消融结果

### normalizeFaces 基线（E292 F144 dups 17_18/27_122/15_59，undef [37,50,110]）

| 删除 | E | undef | computeFaceOrders |
|---|---:|---|---|
| 无 | 292 | [37,50,110] | folded-state: vf-undefined |
| 17_18 | 291 | [37,50,110] | vf-undefined |
| 27_122 | 291 | [37,50,110] | vf-undefined |
| 15_59 | 291 | [37,50,110] | vf-undefined |
| 全部 | 289 | [37,50,110] | vf-undefined |

### rebuildFaces 基线（E289 F147 dups 17_18/27_119/15_57，undef []）

| 删除 | E | undef | computeFaceOrders |
|---|---:|---|---|
| 无 | 289 | [] | cell: reading 'push' |
| 17_18 | 288 | [] | cell: reading 'push' |
| 27_119 | 288 | [] | cell: reading 'push' |
| 15_57 | 288 | [] | cell: reading 'push' |
| 全部 | 286 | [] | constraints: reading '2' |

## 结论

- 单删任一条重复边都不改变结果（仍 cell crash）；全删 → 过了 cell、撞 constraints reading '2'
- 重复边不是 cell crash 的直接原因，也不是 undefVf 的原因
- 未做 rotation system diff / 定向 T-split 去重实现
