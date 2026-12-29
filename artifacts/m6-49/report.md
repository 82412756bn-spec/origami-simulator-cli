# M6-49 miyamotoTower rebuildFaces 后 cell crash 诊断

- 异常点：`conversion.js:538  FC[f].push(ci)`（`EF_FV_P_SP_SE_CP_SC_2_CF_FC`）
- 原因：`FC = FV.map(()=>[])`（147 项），但 CF 中带着 `undefined` face id
  ← SF_map 的 sF 含 undefined ← `EF[ei] = [undefined]`
  ← `EV_FV_2_EF_FE`：对「无界面」边（F[0]=F[1]=undefined → `EF[i]=[F[1]]=[undefined]`）
- rebuildFaces 后这样的边 3 条：[17,18]、[27,119]、[15,57]
- 结构：V140 E289 F147 · EF {1-face 7, 2-face 282, undefined 3} · P776 SP1557 SE1557 CP782 SC1557 · FV 无退化面
- 诊断性修补（EF 去 undefined）→ cell 通过 → constraints 阶段新错：
  `Cannot read properties of undefined (reading '2') @ conversion.js:624 add_constraint`
- 未改生产代码；84 例结果不变（13 ok）
- 四个对照：original（IO 直接 EV_FV_2_EF_FE 崩 setting '0'，因为 raw folds 有 missing face edges）· normalizeFaces（undefVf 3 → vf-undefined）· rebuildFaces（undefVf 0 → cell crash push）· rebuildFaces + EF sanitize（→ constraints reading '2'）
