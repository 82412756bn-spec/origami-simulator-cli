# V5 — 144 条未裁决 Membership Identity Registry

- 总数：**144**（added 102 + removed 42）
- unique identity_key：**144**，duplicate=**0**
- 单主分类：**是**
- 全部 unresolved：**是**
- 分类分布：{"unresolved_add_invalid_face_boundary_supported":21,"unresolved_add_invalid_face_boundary_absent":66,"unresolved_add_partial_near_full_boundary_supported":5,"unresolved_add_partial_overlap_boundary_supported":9,"unresolved_add_partial_boundary_absent":1,"unresolved_remove_partial_near_zero_boundary_supported":2,"unresolved_remove_invalid_face_boundary_absent":28,"unresolved_remove_invalid_face_boundary_supported":12}
- 每条记录同时保存 geometry、boundary segment、parity propagation、anchor 四类证据；invalid face 不因 invalid 就判映射错误，partial 不因非零面积就判不安全。
