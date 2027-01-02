# A0 + B0 Preparation Report

**Status:** Proposed / Not Executed baseline check + read-only evidence index.  
**Scope:** No production code, docs, M6-59 frozen artifacts, or BU ledger changes.

## A0 Architecture Baseline

- Package: origami-simulator-cli 2.181.0; HEAD: 1b1dd328c7720790f50d4b4b08f946920e0d7dd6.
- Machine-checked current values: commands=49, srcFiles=175, srcLines=46208 (matches docs/STATUS machine table).
- docs:check: PASS (exit 0).
- src and docs git status: clean=true.
- Known static baseline: `npm run typecheck` exits 2; src/solver/defox/planarize-pipeline.js(133,25): error TS2339: Property 'lastPairs' does not exist on type '(P: any, SP: any, eps: any, scale: any) => any[]'..
- Observed module gaps: `src/input` MISSING; `src/output` MISSING; `src/adapters` exists but empty; CLI/REST/MCP adapters and output commands are currently mixed with command/util modules.
- ADR draft: `a0-module-boundary-adr-draft.md` (PROPOSED_DRAFT_NOT_IMPLEMENTED).
- MODULE-MAP suggestions: `a0-module-map-update-suggestions.json` (7 suggestions, not applied).

## B0 Existing Evidence Ledger

- Records: 14; grades: {"VERIFIED":11,"OPEN":2,"INFERRED":1}; categories: {"ALGORITHM_SEMANTIC":8,"DOWNSTREAM_IMPACT":1,"SEMANTIC_AUDIT":1,"POLICY_DECISION":2,"FIXTURE_INDEPENDENCE":1,"GOVERNANCE_CONTEXT":1}.
- All records link artifacts, scripts, input snapshots, project commit and upstream commit anchors; no missing referenced files.
- Preserved raw metrics: 86 merge decisions, 0/86 proven semantic winners, 6 events -> 720 permutations -> 5 distinct groupings, production grouping 240/720, 22 boundary-available / 64 missing-P, BO 12 requirements (9 missing / 3 partial / 0 available).
- No new tests/fixtures/simulation or shadow implementation was executed.
