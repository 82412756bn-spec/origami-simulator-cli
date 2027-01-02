# Large Registry Files (committed compressed)

> Generated 2027-01-02 when committing the M6-59/A1 evidence chain.
> GitHub rejects single files >100MB and a 1.7GB pack makes the repo unhealthy.
> These 19 `.jsonl` registries (>20MB each) are kept in git as `.jsonl.gz` instead;
> the raw `.jsonl` originals stay in the working tree and are gitignored (see `.gitignore`).

## How to restore a raw file

```bash
gzip -dk artifacts/<dir>/<file>.jsonl.gz
```
## Regeneration

Each directory has a repro script (`repro-<stage>.js` or `run-<stage>.js`) that regenerates its artifacts.

## List (raw bytes -> gz bytes)

| file | raw | gz |
|---|---:|---:|
| `artifacts/m6-59-j/j4-blocked-triple-risk-registry.jsonl` | 416,773,983 | 18,486,493 |
| `artifacts/m6-59-n/n5-shadow-decision-registry.jsonl` | 211,794,348 | 12,130,051 |
| `artifacts/m6-59-l/l4-shadow-decision-registry.jsonl` | 145,244,101 | 10,083,747 |
| `artifacts/m6-59-p/p3-canonical-metadata-registry.jsonl` | 131,086,328 | 2,897,823 |
| `artifacts/m6-59-i/i3-eight-case-triples.jsonl` | 124,158,909 | 7,370,020 |
| `artifacts/m6-59-p/p2-metadata-diff-registry.jsonl` | 70,419,609 | 1,414,685 |
| `artifacts/m6-59-g/g4-constraint-failure-registry.jsonl` | 63,408,703 | 2,659,265 |
| `artifacts/m6-59-o/o3-v2-reference-diff.jsonl` | 58,141,917 | 1,221,757 |
| `artifacts/m6-59-o/o4-quarantine-evidence-registry.jsonl` | 56,504,529 | 1,125,381 |
| `artifacts/m6-59-k/k2-policy-decision-registry.jsonl` | 50,491,964 | 2,582,721 |
| `artifacts/m6-59-l/l4-spec-gap-registry.jsonl` | 46,537,172 | 999,471 |
| `artifacts/m6-59-e/e3-r3-anomalies.jsonl` | 41,401,738 | 1,130,965 |
| `artifacts/m6-59-m/m2-semantic-case-registry.jsonl` | 41,179,483 | 756,308 |
| `artifacts/m6-59-n/n2-decision-precedence-registry.jsonl` | 40,615,813 | 890,218 |
| `artifacts/m6-59-d/d3-bf-shadow-provenance.jsonl` | 39,313,505 | 1,621,686 |
| `artifacts/m6-59-n/n5-k2-l1-m-n-decision-diff.jsonl` | 39,213,379 | 860,031 |
| `artifacts/m6-59-m/m1-overlap-membership.jsonl` | 35,446,272 | 1,941,853 |
| `artifacts/m6-59-e/e4-missing-attribution.jsonl` | 33,788,530 | 1,284,952 |
| `artifacts/m6-59-d/d3-quarantine.jsonl` | 21,047,865 | 907,560 |

**Total raw: 1,666,568,148 bytes (1589.4 MB) -> gz: 70,364,987 bytes (67.1 MB)**
