# S5 — FC Mapping Omission 独立修复提案

## 根因

`conversion.js:467-542` 的 `EF_FV_P_SP_SE_CP_SC_2_CF_FC` 用 BFS 传播 CF cell face 集合：`CF[cj] = Array.from(cF)`（line 529）按最后一次父路径覆写，未对 cell 所有边界 segment 的 SF_map 进行一致性校验/收敛；FC 仅从 CF 聚合（lines 534-540）。因此 cell 几何上位于 face 内、边界 SF_map 也含该 face，但 CF 缺面，FC 随之缺失。

## 证据

- R4 cell 统计：{"cells":28,"cf_has_233":0,"centroid_in_233":20,"boundary_sf_has_233":26,"omission_confirmed":20}
- face 233 统计：{"FC_233_count":1654,"CF_contains_233_count":1654,"segments_SF_contains_233_count":200,"omissions_by_face":{"0":1,"4":1,"7":2,"9":1,"10":1,"11":1,"13":1,"16":1,"17":1,"18":1,"20":1,"23":1,"24":1,"27":2,"28":1,"36":2,"40":1,"52":1,"62":1,"64":1,"74":1,"111":1,"124":18,"127":15,"128":15,"129":2,"133":2,"136":1,"138":1,"149":1,"152":1,"154":2,"164":1,"166":1,"169":1,"173":1,"175":1,"181":1,"198":1,"208":1,"216":1,"218":1,"221":69,"224":1,"227":1,"229":1,"231":1,"233":40,"259":1,"262":1,"280":1,"282":2,"291":1,"302":1}}
- 同案例同类遗漏：**213** cell-face 对，涉及 **54** 个 face；face 233 有 **40** 条
- 最小反例：cell 7414 / face 233（CF 缺 233，FC[233] 缺 7414，但边界 SF_map 含 233，质心在 face 233 内）；控制 cell 7414 / face 183 在 CF/FC 中均存在

## 修复提案（只提案，不修改生产）

1. 对 CF 做 boundary-segment consistency 收敛：cells 的 CF 结果应与所有边界 segment 的 SF_map 切换一致；BFS 赋值需检查已有 CF 冲突并记录冲突，而非直接覆写。
2. 增加只读验证器：对每个 cell 以几何质心/边界 segment 证据检测 CF 缺面；报告为 mapping_omission 而不是静默修改状态。
3. 修复后重新生成 FC 并跑 R4/CERT 验证；在此之前 R4-CERT-183-233 保持只读证据，不写入生产 FC，不改变 V_topology_pending。
4. 禁止直接把 centroid-in-face 结果无条件写入 CF；必须处理边界/非简单面/失效 face 的 fail-closed 规则。
