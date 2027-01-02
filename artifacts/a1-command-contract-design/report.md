# A1 Command Contract Design Report

**Status:** DESIGN_ONLY_PROPOSED (not implemented).

- Commands inventoried: 49 (CLI).
- REST exposed commands: 12; MCP tools: 10; WS stream: fold (ack/frame/done/error).
- 26 `--json` option declarations observed across command modules; legacy output/exit code compatibility is a hard constraint.
- Draft schemas: `a1-command-request-contract.schema.json`, `a1-command-result-contract.schema.json`.
- Adapter mapping: `a1-protocol-adapter-mapping.json`; ADR: `a1-command-contract-adr.md`.
- Risks: 7; open questions: 9.
- No source/docs/M6-59/BU changes; no directories created; no implementation started.
