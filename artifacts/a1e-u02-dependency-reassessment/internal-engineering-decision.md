# A1E-U02 Internal Engineering Decision (Dependency-Aware Reassessment)

**Decision:** `DEFER`  
**Status:** `A1E-U02 OPEN` preserved  
**Non-authorization:** internal evidence only; no schema freeze, Adapter/production implementation, or gate change.

## Required answers

1. **Revised rule internally adoptable?** NO. Both branches lack business boundaries and structured/propagated diagnostic evidence.
2. **`partial + error=null` sufficient evidence?** NO. No structured localized diagnostic severity/scope; pipeline videoError loss; generic warning insufficient; per-command partial rule absent.
3. **`partial + error=non-null` sufficient evidence?** NO. Primary sub-operation failure boundary/per-command required-vs-optional artifact/step contract is undefined.
4. **Third rule needed?** NO evidence; do not create third rule. Gaps are artifact role + diagnostic propagation + per-command contract.
5. **Design principles retained:**
   - three-dimension separation (transport/execution/operation) supported by real adapter behavior;
   - partial is business-defined, not exitCode-derived;
   - top-level status placement is preliminary tendency only, not adopted;
   - error and diagnostics serve distinct intended roles; localized vs primary failure distinction must be explicit;
   - generic warning alone cannot justify partial; primary failure should use failed.
6. **Gaps to close:** per-command primary/optional artifact and sub-operation registry (U07); structured diagnostic severity/code/scope/related-operation; pipeline propagation; operation_status=partial enum/placement (U01); status/operation alias (U06); version (U01/U05 context).
7. **U02 still DEFER?** YES. U07 and U01 remain OPEN/DEFER; U02 cannot independently freeze; FB-02 remains BLOCKED.

## Dependency distinction

- Formal U02 dependencies from original map: `A1D-U07`, `A1E-U01` (both OPEN/DEFER).
- Upstream semantic context via formal deps: `A1D-U05`, `A1D-U06`; these are not additional formal U02 dependency_ids.
- U01 formal dependency only `A1D-U05`; `A1D-U06`, `A1D-U07`, `A1E-U02` are semantic associations, not original formal dependencies.

## Final conclusion

**DEFER** — keep A1E-U02, A1D-U07, A1E-U01, A1D-U05, A1D-U06 OPEN; keep FB-02 BLOCKED; no implementation.
