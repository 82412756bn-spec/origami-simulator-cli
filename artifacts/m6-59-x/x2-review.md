# X2 — SP/SE 聚合机制审计

- 生产 planarize (`conversion.js L_eps_2_V_EV_EL`) 使用 eps 量化 comparator 吸附端点，`on_line(eps)` 把近似共线点/线纳入同段，`SL` 合并重叠 line，最后按 snapped P pair 合并冗余 segment 并合并 SE。
- eps_i=22，推导 eps=3.079568280461125e-8；11 个 micro 候选全部由多条原始 SE line 共享同一 snapped SP segment。
- 11/11 union EF faces 与 SF_map unique 一致，说明 face incidence union 可从 SE provenance 恢复。
- 但 snap cluster 成员、逐 line 截取区间、原始交点候选未记录；这些信息在输出中不可唯一恢复。
