# A1D-U07 Counterexamples and Gaps

**Status:** read-only source/design audit; no tests/runtime executed. Recommendation: DEFER.

## Key counterexamples / unresolved cases

1. **PROP-01 / PC-02 — pipeline loses deliver.videoError**
   - Source: `pipeline.js:136-147` passes video to deliver; `deliver.js:693-705` captures `videoError`; `pipeline.js:194-196` `deliverOk` ignores video; `pipeline.js:216-229` pipeline report omits deliver object/videoError; exitCode only from verdict at `286`. If other gates pass, video failure can be silent PASS/exit0. Runtime case not executed.

2. **PC-03 / PROP-02 — pipeline FAIL with artifacts**
   - Source: `pipeline.js:136-147` calls deliver before gates; `pipeline.js:216-229` returns `artifacts: deliver ? deliver.artifacts : null` even for verdict FAIL; `286` exit1.
   - Status: `UNRESOLVED_SEMANTIC_CONFLICT`, not automatically a violation: artifacts may be primary, intermediate, or diagnostic; U07 has no approved artifact-role contract.

3. **PC-01 — deliver --video failure retains non-video artifacts**
   - Source: artifacts written `deliver.js:670-731`; video error captured `693-705`; report `videoError` at `766-767`; CLI warning at `922-923`, exitCode=1 at `928`.
   - Gap: no per-command declaration whether video is optional/secondary or primary; no structured error/diagnostics; source-visible partial candidate but not verified partial business path.

4. **PC-04/PC-05 — warnings/informational failures with exit0**
   - deliver validation explicitly informational-not-gate (`deliver.js:661,743-751`); generate criteria warnings print ⚠️ (`generate.js:514-530`) without criteria-based exitCode. Warning cannot be promoted to error/partial automatically.

5. **PC-06/PC-07 — diagnostic artifacts on failed operations**
   - remote-verify screenshots saved even when ok=false (`remote-verify.js:81-99`); batch-analyze JUnit XML written before exit1 (`fold-batch.js:319-326`). These are diagnostic/report artifacts, not partial business success.

6. **Business contract absence**
   - No per-command required/optional/primary artifact registry; no test covering FAIL-with-artifacts or videoError propagation in U07; no normalized partial/error implementation.

## Gaps to close before U07 freeze

- Artifact roles per command (primary/supporting/intermediate/diagnostic) with explicit success criteria.
- Per-command partial paths and primary sub-operation definitions.
- Pipeline propagation contract for child warning/error/artifact classification.
- Dependency closure: A1D-U05 and A1D-U06 remain OPEN/DEFER; A1E-U01/U02 remain OPEN.
