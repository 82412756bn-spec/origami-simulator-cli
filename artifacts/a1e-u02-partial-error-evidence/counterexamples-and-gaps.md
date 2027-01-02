# A1E-U02 Counterexamples and Gaps

**Status:** read-only source/design audit; no runtime code/tests modified. Recommendation: DEFER.

## Counterexamples to candidate rules

1. **SB-03 — pipeline FAIL with artifacts generated (CONFLICT)**
   - Source: `src/commands/pipeline.js:136-147` calls `deliverFold` unconditionally; `gates` can fail; `verdict` FAIL; return `artifacts: deliver ? deliver.artifacts : null` (lines 216-229); CLI `process.exitCode=1` (line 286).
   - Conflict: A1-E result-artifact invariants define `failed` as primary operation not completed and no usable primary result/artifact. Pipeline may return FAIL with non-null artifacts; unless artifacts are declared non-primary/diagnostic, the invariant needs refinement. This is not a request to change pipeline; it is an unconfirmed semantic gap.

2. **SB-02 — pipeline video failure diagnostics lost**
   - Source: pipeline passes `video:true` to deliver (lines 139-144); deliver catches video error into `report.videoError` (`src/commands/deliver.js:693-705`); pipeline `deliverOk` checks only animation/steps/stepsMd/preview (`src/commands/pipeline.js:194-196`) and does not copy `videoError` into pipeline report; exitCode only follows verdict. If other gates PASS, video failure can be silently PASS/exit0 without a diagnostic.
   - Gap: revised `partial` rule needs a localized diagnostic; current pipeline path may lose it. Runtime case not executed, but source path is explicit.

3. **SB-01 — deliver --video failure: partial-like behavior with non-structured error**
   - Source: artifacts written at `deliver.js:670-731`; video error captured at 695-704; report `videoError` at 766-767; CLI prints warning at 922-923 and sets exitCode=1 at 928.
   - Gap: artifacts retained + exitCode=1 + string `videoError` does not say whether video is optional warning or primary sub-operation failure; no structured error/diagnostics; A1-E revised rule needs command-level classification to decide top-level error vs localized diagnostic.

4. **SB-04/SB-05 — informational warnings and exit0**
   - deliver validation report explicitly informational (comment `deliver.js:661`, report `743-751`); generate criteria A-F prints ⚠️ warnings (`generate.js:514-530`) without setting exitCode from criteria. These show warnings/informational failures cannot automatically be promoted to top-level error or failure.

5. **SB-07/SB-08/SB-09 — protocol signals conflate/lack status**
   - REST 200+`ok:true` + exitCode nonzero/-1; MCP `isError` only from exitCode; WS `done` = frame loop end, abort has no terminal event. None can losslessly express `partial` + localized diagnostics without adapter mapping/versioned change.

## Remaining gaps

- No per-command declaration of primary vs optional/localized sub-operations (A1D-U07 OPEN).
- No exact operation_status enum/placement decision (A1E-U01 OPEN).
- No structured diagnostics schema with severity/code/scope/related operation; current fields are ad hoc strings/numbers.
- No tests/evidence for a normalized partial/error rule against real command behavior; runtime reproduction not run.
- A1-C blanket rule conflicts with A1-E revised rule (CF-01); A1-E rule is candidate only.
