# Unresolved Version Semantics (A1D-U01)

**Decision status:** OPEN  
**Verification conclusion:** DEFER; evidence gaps remain.

## UV-01 — default version when omitted

- Question: Default to 1.0-draft, infer per adapter, or reject missing version?
- Evidence status: `UNVERIFIED`
- Required evidence: owner/engineering decision + adapter behavior spec + tests
- Owner role: ARCHITECTURE_OWNER + API OWNER

## UV-02 — unknown/unsupported version response

- Question: Error code E_VALIDATION vs E_UNSUPPORTED and supported-version discovery shape
- Evidence status: `UNVERIFIED`
- Required evidence: error mapping + protocol response examples + tests
- Owner role: API/MCP/WS OWNER

## UV-03 — contract version vs wire version

- Question: Is 1.1 internal-only or externally addressable for CLI/REST/MCP/WS?
- Evidence status: `DESIGN_ONLY`
- Required evidence: explicit contract version placement/negotiation design
- Owner role: ARCHITECTURE_OWNER

## UV-04 — wire field/transport

- Question: How is version expressed: JSON field, HTTP header, query/path, MCP arg, CLI flag, WS frame field?
- Evidence status: `UNVERIFIED`
- Required evidence: per-adapter mapping spec + compatibility plan
- Owner role: API/MCP/WS OWNER

## UV-05 — multi-version support lifecycle

- Question: Which versions coexist, routing responsibility, deprecation/retirement policy?
- Evidence status: `UNVERIFIED`
- Required evidence: version lifecycle policy + dual-version adapter design
- Owner role: ARCHITECTURE_OWNER + PLATFORM

## UV-06 — legacy compatibility/lossless mapping

- Question: Which legacy fields cannot map losslessly; dual-version tests and fallback behavior?
- Evidence status: `DESIGN_ONLY`
- Required evidence: legacy mapping test matrix per protocol, known debt handling
- Owner role: API/MCP/WS OWNER + ENGINEERING

## UV-07 — MCP protocolVersion separation

- Question: How to keep MCP protocolVersion (2024-11-05) distinct from Command Contract version?
- Evidence status: `VERIFIED_SURFACE / UNRESOLVED_POLICY`
- Required evidence: explicit separation policy and mapping
- Owner role: MCP OWNER

## UV-08 — REST path /health version separation

- Question: How to handle `/api/v1` route namespace and `/health` package version without confusing contract version?
- Evidence status: `VERIFIED_SURFACE / UNRESOLVED_POLICY`
- Required evidence: REST versioning/compatibility policy
- Owner role: API OWNER

## UV-09 — 1.1 field semantic dependency

- Question: 1.1 includes pending partial/error and artifact delta decisions; can version be approved before them?
- Evidence status: `DESIGN_ONLY`
- Required evidence: dependency approval order and version scope decision
- Owner role: ARCHITECTURE_OWNER + API OWNER

## UV-10 — CLI package version vs contract version

- Question: Should CLI expose contract version separately from `--version` package version?
- Evidence status: `VERIFIED_SURFACE / UNRESOLVED_POLICY`
- Required evidence: CLI compatibility policy
- Owner role: CLI/API OWNER

## Conclusion

No version-negotiation semantics are applied or proven; A1D-U01 remains OPEN and should remain DEFER until evidence gaps close.
