# U7 — Geometry-only Oracle 数值稳定性与退化输入测试

- 170 回放：relation match 170/170，fail_closed 0，eps_sensitive 0。
- 退化/稳定性用例：8/8 通过。
- 覆盖：exact boundary-touch、near boundary-touch 1e-7 / 1e-3（eps_sensitive）、zero-area collinear、very thin 1e-15、self-intersecting nonzero-area、tiny overlap 1e-8、non-finite 坐标。
- 零面积/非简单/非有限输入 fail-closed；近边界输入保留 class_by_eps 与 eps_sensitive，不静默当作稳定 exact。
