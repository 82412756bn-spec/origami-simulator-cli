# A0 Dependency Direction Supplement

**Status:** PROPOSED / NOT IMPLEMENTED. This document separates current observed dependencies from the proposed boundary model.

## 1. Current dependency direction (observed)

```mermaid
flowchart TD
  CLI["src/index.js CLI"] --> CMD["commands/* (30 command modules)"]
  CMD --> PIPE["src/commands/pipeline.js"]
  CLI --> SERVE["src/commands/serve.js"] --> API["src/api/server.js REST"]
  CLI --> MCPCMD["src/commands/mcp.js"] --> MCP["src/mcp/server.js MCP"]
  API --> WS["src/api/ws-fold.js WebSocket"]
  API -. "spawn node src/index.js" .-> CLI
  MCP -. "spawn node src/index.js" .-> CLI
  WS --> SIM["src/utils/fold-simulator.js"]
  WS --> SPRING["src/utils/spring-mass-solver.js"]
  PIPE --> INPUT["src/utils/crease-import.js"] --> GEO["src/utils/crease-pattern-2d.js"]
  PIPE --> ANALYZE["src/utils/fold-analyzer.js"]
  PIPE --> OVERLAP["src/utils/face-overlap.js"]
  PIPE --> FO["src/utils/face-orders.js"]
  PIPE --> ASSIGN["src/boxpleat/assignment.js"]
  PIPE --> DEFOX["src/solver/defox/index.js"]
  PIPE --> GLOBAL["src/solver/global-flatfold.js"]
  PIPE --> GEN["src/commands/generate.js"]
  PIPE --> DELIVER["src/commands/deliver.js"]
  PIPE --> WEBGL["src/commands/fold-webgl.js"]
  DELIVER --> ANALYZE
  DELIVER --> SIM
  DELIVER --> SPRING
  CMD --> OUTPUT["output commands: render/deliver/webgl/stl/obj/bind/likeness/template/dieline"]
  OUTPUT --> OUTILS["utils renderer/commercial-renderer/likeness/fold-stl/obj"]
```

Current coupling notes:

- CLI command modules double as business orchestrators; `pipeline.js` directly composes Input, Solver, and Output.
- REST and MCP spawn the CLI subprocess (`src/api/server.js:395-406`, `src/mcp/server.js:271-274`) instead of sharing a normalized internal command result contract.
- WebSocket directly requires `FoldSimulator` and `SpringMassSolver` (`src/api/ws-fold.js:26-27`).
- Input helpers (`crease-import`, `cp-editor`) import shared 2D geometry utils; Output commands (`deliver`, `likeness`) import analyzer/simulators. Directory names alone do not define layer ownership.

## 2. Proposed responsibility boundary (draft, not implemented)

```mermaid
flowchart LR
  ADAPTER["Interface Adapter (CLI / REST / MCP / WebSocket protocol adapters)"] --> ORCH["Command/Application orchestration (normalized result + error model)"]
  ORCH --> INPUT["Input (import / edit / normalize)"]
  ORCH --> SOLVER["Solver (analysis / assignment / faceOrders / global-flatfold / fold / gates)"]
  ORCH --> OUTPUT["Output (deliver / render / export / packaging)"]
  INPUT --> SHARED["Shared geometry / data primitives"]
  SOLVER --> SHARED
  OUTPUT --> ARTIFACT["Canonical artifact/data contracts"]
```

Boundary rules (proposed):

- Protocol adapters own wire envelopes; they share normalized internal command semantics/result/error model, not necessarily identical response bytes.
- Input/Output may use shared geometry/data primitives but must not own solver semantic policy.
- Solver/Output must not import protocol adapter modules.
- `pipeline` orchestration should move behind an explicit command/application seam in later design; A0 does not create directories or move files.

## 3. Gap summary

1. no unified normalized command result/error contract; REST/MCP currently inherit CLI stdout/stderr and exit codes
2. src/adapters exists but is empty; protocol adapters live in src/index.js, src/api, src/mcp, src/commands
3. WebSocket path directly couples protocol adapter to solver/simulator modules
4. pipeline orchestration is embedded in a command module; no explicit application/service seam
