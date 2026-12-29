# M6-41 memory audit

- root cause: run-perf-regression read latest/memory.json but nothing wrote it (only old memory-rule4-{0,1}.json)
- fix: scripts/perf-memory-worker.js + scripts/perf-memory.js -> latest/memory.json, wired into run-perf-regression when !noRun
- observed: miura-ori 93 MB, reschTri 150 MB (baseline 91.5 / 154.5)
- after: no UNKNOWN memory issues
