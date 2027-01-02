# H1 — Production Transitivity Contract 调用图与源码证据

> 只读源码分析；引用行号来自本项目 `src/solver/defox/`（commit 基线见 G）。不修改生产实现。

## 1. 入口与调用链

```
SOLVER.initial_assignment(BA,BF,BT,BI,FC,CF,CC,trans_count)       solver.js:197-242
  └─ for (type of CON.types)                                      solver.js:214
      └─ SOLVER.unpack_cons(C,type,f1,f2,FC,CF,CC,trans_count)    solver.js:215-216 / 118-122
          └─ if type==3 (CON.T.transitivity):
              X.FC_CF_CC_Bf_2_Bt3(FC,CF,CC,[f1,f2],trans_count)   conversion.js:768-793
                └─ returns f3[] -> .map(f3 => [f1,f2,f3])         solver.js:120
      └─ SOLVER.infer(type,F,BI,BA)                               solver.js:218 / 11-30
          ├─ pairs = CON.type_F_2_pairs(type,F)                   solver.js:18; constraints.js:22
          ├─ a = BA[BI.get(M.encode_order_pair([x,y]))]           solver.js:19-21
          ├─ I = CON.implied[type].get(tuple.join(""))            solver.js:23
          └─ if (!Array.isArray(I)) return I                      solver.js:24
      └─ if I==conflict/alive/dead continue                      solver.js:219-224
      └─ for (const [i_,a_] of I)                                solver.js:225  ← `I is not iterable`
```

同类路径（同一个 unpack_cons/infer 调用约定）：
- `SOLVER.propagate`: line 47-50（`for (type of CON.types) TF = SOLVER.unpack_cons(...)`）
- `SOLVER.get_components`: line 88-91（同上）
- `SOLVER.error_faces`: line 282-285（`SOLVER.unpack_cons(BT[bi], type, f1, f2, FC, CF, CC)`）

## 2. 数据输入/输出

| 函数 | 输入 | 输出 | 备注 |
|---|---|---|---|
| `FC_CF_CC_Bf_2_Bt3(FC,CF,CC,[f1,f2],trans_count)` (`conversion.js:768-793`) | `FC: face→cells`, `CF: cell→faces`, `CC: face→Map(face→component id)`, pair `[f1,f2]` | `f3[]`（满足共享 cell 的第三个面；经 CC 过滤；不含 f1,f2） | **不接受 BI**；不检查 pair 是否在变量域 |
| `unpack_cons(C,type,f1,f2,FC,CF,CC,tr)` (`solver.js:118-122`) | `C=BT[i]`、`type`、`f1,f2`、FC/CF/CC | `type==3` 时 `[[f1,f2,f3],...]`（`FC_CF_CC_Bf_2_Bt3` 映射）；其他 type 解码 `C[type]` | 无 BI 参数 |
| `infer(type,F,BI,BA)` (`solver.js:11-30`) | `type`, `F`, `BI: Map<key,index>`, `BA: number[]` | `CON.state` 0/1/2（conflict/alive/dead）或 `[[bi,a],...]` | 依赖 `BI.get(key)` 必须有定义；否则 `BA[undefined]`→`undefined` |
| `CON.type_F_2_pairs(3,[A,B,C])` (`constraints.js:19-22`) | transitivity F | `[[A,B],[B,C],[C,A]]` | 3 个 pair 全部要在 BI（infer 逐 pair 查 BA[BI.get(...)]） |
| `CON.implied[3]` (`constraints.js:35-100`) | `build()` 预计算 | 由 `valid[3] = ["112","121","122","211","212","221"]` 生成的 3^n 状态表 | key 为定长 3 字符串；缺失/未匹配 → get 返回 undefined |

## 3. 缺失 BI pair 的直接触发（源码链）

1. `SOLVER.infer` line 19-21：对每个 pair 取 `BI.get(M.encode_order_pair([x,y]))`；若该 pair 不在 BI，`BI.get` 返回 `undefined`，`BA[undefined]` 为 `undefined`；`flip[+(y<x)][undefined]` 为 `undefined`。
2. line 22 `tuple` 含 `undefined` 元素；line 23 `tuple.join("")` 产生长度 < 3 的字符串（或不等长键），`CON.implied[3].get(...)` 查不到 → `I = undefined`。
3. line 24 `!Array.isArray(I)` 为真 → 返回 `undefined`（不是 0/1/2）。
4. `initial_assignment` line 219-224 只比较 `I == CON.state.conflict/alive/dead`（undefined 均不等），line 225 `for (const [i_,a_] of I)` 对 undefined 迭代 → `TypeError: I is not iterable`。

## 4. 四层契约拆分

| 层次 | 发现 |
|---|---|
| 数据结构契约 | `BI` 被 `infer` 当作**全函数** Map（所有被 infer 查询的 pair 都有定义）；`BA` 按 BI 索引；`FC_CF_CC_Bf_2_Bt3` 不接收 BI/不做存在性检查。 |
| 变量域契约 | 生产 transitivity 隐式要求：每个在 `FC[f1]∩FC[f2]` 共享 cell 出现的 f3，其三个 pair `[f1,f2],[f2,f3],[f3,f1]` 都在 `BI`。在 legacy 中 BF 由 cell 派生（可能覆盖）；在 Shadow 中 `core_BF` 不包含 quarantine/pending pair → 缺键。 |
| 约束逻辑前提 | `CON.type_F_2_pairs(3,[A,B,C]) = [[A,B],[B,C],[C,A]]`；`valid[3]` 为 6 个配置；transitivity 不要求三对 pair 都是几何正面积/健康，只要求它们作为变量存在。 |
| Solver 实现假设 | `infer`/`initial_assignment` 无 `BI.get(...)===undefined` 防御；`I==undefined` 未检查即 for-of；`propagate`/`get_components`/`error_faces` 走同 path。 |

## 5. 测试证据（`h1-transitivity-contract-tests.json`，5/5）
- `pair_maps[3]` 精确为 `[[0,1],[1,2],[2,0]]`
- `infer(3,[0,1,2],BI 缺 [0,2],BA)` 返回 `undefined`（非 array/state）
- 构造 FC/CF 使 transitivity 产出 `[0,1,2]`，`initial_assignment` 抛 `I is not iterable`
- BI 全含 3 pair 时 `infer` 返回定义值（非 undefined）
- `unpack_cons(3,...)` 在无 BI 参数下仍返回 `[[0,1,2]]`（证明 BI 检查缺失在生成侧）
