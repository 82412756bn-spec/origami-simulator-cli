# M6-58-A EF 契约对照（上游 vs 本项目）

> 上游：flat-folder `d500048` `src/conversion.js`（与 line-folder/step-folder 同 hash 段）
> 本项目：`1b1dd32` `src/solver/defox/conversion.js`

## 1. 生产者：`EV_FV_2_EF_FE`

上游 `flat-folder/src/conversion.js:400-435`，本项目 `src/solver/defox/conversion.js:424-459`（逐行同构，行号 +24）：

```js
const EF = EV.map(() => [undefined, undefined]);          // 上游 405 / 项目 429
for (const [i, F] of FV.entries()) { ...                 // 430-437
  const c = (v2 < v1) ? 0 : 1;                           // 434
  EF[ei][c] = i;                                         // 435
}
for (const [i, F] of EF.entries()) {                     // 438
  const c = (F[0] == undefined) ? 1 :
            ((F[1] == undefined) ? 0 : undefined);       // 439-440
  if (c != undefined) { EF[i] = [F[c]]; }                // 441-443
}
```

| 边类型 | EF 值 | 说明 |
|---|---|---|
| 双面内部边 | `[f0, f1]`（长度 2） | 槽位 0/1 由端点顺序 `(v2<v1)` 决定；Fe 一侧可见 |
| 单面边界边 | `[f]`（长度 1） | 另一侧是 `undefined` → `EF[i]=[F[c]]` |
| 零面边（孤立/悬挂/重复边） | **`[undefined]`** | `F[0]==undefined` → `c=1` → `F[1]` 也是 `undefined` → `EF[i]=[undefined]` |

**上游同样产出 `[undefined]`，这不是本项目 fork 引入的差异**（hash 相同的 `EV_FV_2_EF_FE` 段）。
本项目额外场景：`rebuildFaces`（`src/utils/rebuild-faces.js`）会在原边上生成重复端点边，导致 3 条零面边 `[9,21,32]`（EV `[17,18],[27,119],[15,57]`）。

## 2. 消费者清单（上游与本项目一致）

| 项目行 | 上游行 | 用途 | 对 0 面边（`[undefined]`）/1 面边的行为 |
|---|---|---|---|
| 442 | 418 | `EV_FV_2_EF_FE` 归一 | 产出 `[undefined]` |
| 472 | 448 | `EF_FV_P_SP_SE_CP_SC_2_CF_FC`：`for (const f of EF[ei]) sF.push(f)` | **undefined 进入 SF_map → CF → FC[undefined] → cell 阶段崩**（A0） |
| 562 | 538 | `EF_SP_SE_CP_CF_2_BF`：`for (const f of EF[ei]) Fs.push(f)` | 同上：undefined 进 SF_map |
| 642 | 618 | `ExE_fill_BT`：`if (EF[e1].length != 2 \|\| EF[e2].length != 2) continue` | 跳过长度 0/1（不崩） |
| 701 | 677 | `ExF_fill_BT`：`if (EF[e].length != 2) continue` | 跳过长度 0/1（不崩） |
| 833 | 809 | `Ctop_SC_SE_EF_Ff_2_SD`：`const [fi, fj] = EF[ei]` | 不解构保护：长度 1 → `Ff[undefined]`（`undefined == undefined` → continue）；长度 2 之外的语义退化 |

补充：`ExF_fill_BT` 还用 `SC[i].length == 2` 判断段两侧（项目 680），所以一个段只要有一侧是零面边/边界，ExF 就不处理。

## 3. M6-57 复现（本轮重跑，只读）

`/tmp/m6-58/diag.js` 在 `normalizeFaces + rebuildFaces` 后的 miyamotoTower 上：
- `V 140 EV 289 FV 147`
- `EF len counts {"0":3,"1":4,"2":282}`
- `raw EF zero-face count 3`（边 9/21/32）

与 M6-57 记录一致：
- **A0（原始 EF）**：`EF[9]=[undefined]` 等 3 条 → CF 阶段 `CF[undefined]` 爆 `reading 'push'`（`conversion.js:538` 附近，M6-57 `zero-face-edge-ablation.json`）。
- **A1（`[undefined] -> []`）**：cell 通过；constraints 在 `add_constraint` 抛 `reading '2'`（`conversion.js:624`，来自 `ExF_fill_BT:711`）。本轮 `diag.js` 直接复现：`TypeError: Cannot read properties of undefined (reading '2') at Object.add_constraint (conversion.js:624:18) ← ExF_fill_BT (conversion.js:711:19) ← BF_BI_EF_SE_CF_SC_2_BT (conversion.js:726:11)`。
- **A2（删 3 条零面边，E 286）**：结果与 A1 等价（同 missing pair）。
- **A3（保留边但阻止进入 SF_map）**：未执行；效果等价于 A1（M6-57 已记录）。

## 4. 契约结论与差异

1. 上游对三态边的语义是"A1 之外无标准"：`EF` 数组本身没有"空面边"的显式表示，靠 `length` 与 `undefined` 隐式区分。
2. 本项目与上游**无代码差异**，差异只在数据侧：项目有 `rebuildFaces`/`normalizeFaces` 自动修复链，会制造零面边（上游工作流没有这一步）。
3. 单点风险：`EF` 长度 0 边在 `EF_FV...CF` 与 `EF_SP_SE...BF` 里会把 `undefined` 带入 SF_map；上游靠"输入面图合法"这个隐含前提避开。一旦项目自动修复介入，就必须重定义零面边契约（本轮按边界不改生产代码）。
4. 建议（仅建议，不执行）：统一"零面边 = `[]`"，并在 `EF_FV...CF`/`EF_SP_SE...BF` 跳 0 长度；同时给 `add_constraint` 加 pair 缺失的显式检查。这两项都属于生产代码变更，需另行开任务。
