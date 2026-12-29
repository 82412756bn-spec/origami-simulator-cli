# M6-42 memory FULL audit

- memory.json: miura-ori 89 MB, reschTri 150 MB (baseline 91.5 / 154.5 → -2.7% / -2.9%)
- UNKNOWN memory issues: 0
- final: rule4=0 PASS, rule4=1 WARNING (tiered ALARM 1)
- semantics: VmHWM MB; worker failure → key omitted → UNKNOWN; not 0-filled
