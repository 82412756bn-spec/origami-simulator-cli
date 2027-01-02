# ADR-PRODUCT-LAYERS-001 (Draft)

**Status:** PROPOSED_DRAFT_NOT_IMPLEMENTED  
**Baseline:** package 2.181.0, HEAD 1b1dd328c7720790f50d4b4b08f946920e0d7dd6  
**Scope:** A0 architecture baseline only; no runtime/code/doc changes.

## Context

Current repository is CLI-first. Observed structure:

- Input capability exists in `src/commands/{fold-import,cp-edit,piece-match}.js` and `src/utils/{crease-import,svg-crease-import,cp-editor,piece-match}.js`; `src/input/` is missing.
- Interface/protocol code exists in `src/index.js` (CLI), `src/api/{server,ws-fold}.js` (REST/WS), `src/mcp/server.js` (MCP), and `src/commands/`; `src/adapters/` is empty.
- Solver/analysis code exists in `src/solver/defox/`, `src/solver/global-flatfold.js`, `src/boxpleat/assignment.js`, and analysis/simulation utilities under `src/utils/`.
- Output capability exists in commands (`deliver`, `render`, `fold-webgl`, `fold-crane`, `fold-stl`, `fold-obj`, `bind`, `likeness`, `template`, `dieline`) and support utilities; `src/output/` is missing.
- `src/commands/pipeline.js` directly requires analysis, solver and output functions (evidence: current imports in pipeline.js).

## Decision (Draft)

Define four logical layers and preserve existing external behavior while adding seams incrementally:

1. **Input**: parse/import/edit (SVG/CP/FOLD) into canonical data; no policy semantics.
2. **Interface Adapter**: CLI / REST / MCP / WebSocket protocol adapters; unified internal command semantics, normalized result and error model; protocol envelopes may differ.
3. **Solver**: geometry analysis, assignment/faceOrders/global-flatfold/fold/pipeline gates; pure computation, no protocol-specific formatting.
4. **Output**: deliver/render/export/packaging artifact generation and dependency declarations; no solver semantic changes.

Dependency direction: `InterfaceAdapter -> Input / Solver / Output`; `Input -> Solver`; `Solver -> Output` handoff; no reverse dependency from Solver/Output into InterfaceAdapter.

## Consequences / Boundaries

- A0 does not move files, change CLI behavior, or alter production solver paths.
- A1 must define normalized command result/error semantics; REST/MCP/WS are adapters over it, not required to return identical wire bytes.
- A2/A3 require separate implementation authorization; A4 semantic changes require Track B owner decision.
- Current baseline observations: docs hash/version prose drift (STATUS v2.137.5 vs package 2.181.0), MODULE-MAP stale counts, and known typecheck failure `TS2339` in `src/solver/defox/planarize-pipeline.js:133:25`; these are recorded, not fixed here.

## Non-goals

No production refactor, no M6-59 frozen artifact changes, no BU ledger changes, no new algorithm tests/fixtures, no protocol response equality requirement.
