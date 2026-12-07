# Remote Chorus

An interactive companion to ASTRA by Xiao Liu, Lijun Zhang, Deepak Ganesan and Hui Guan (ICML 2026). It inspects shared token errors in a fixed-attention value-only model, with saved exact comparisons between uniform pooling, independent-receipt prediction, the best single device and covariance-aware oracle pooling.

Open saved case 64 to inspect a budget decision that changes when cross-device covariance is included. Open case 109 for a symmetric case where oracle weighting ties uniform pooling. The census filters all 162 cases; JSON and CSV exports preserve exact fractions.

Website: https://harsh23kashyap.github.io/remote-chorus/

Source paper: https://proceedings.mlr.press/v306/liu26fx.html

## Reproduce the bounded calculations

Use Python 3.12 or later; the study uses only the standard library.

```sh
python3 code/run_study.py
python3 code/check_study.py
python3 build.py
python3 -m http.server 8000 --directory website
```

The runner checks the prospective protocol/input seal before scoring. The checker independently enumerates the complete authored sign population and validates optimal weights using KKT conditions. Scientific outputs contain no timing or environment-dependent fields, so replay is byte-identical. The original local run used Python 3.14.7 on macOS; hosted validation uses Python 3.12.

The browser fetches a 311,649-byte saved data derivative and checks its SHA-256 before parsing. It replays MSE, weights and decisions; only display scaling and filtering happen in the browser. The raw result hash, input hash, protocol hash and derivative hash refer to different files. An exported selected-case JSON file has its own whole-file hash.

Read FINDINGS.md for denominators and limitations, PROTOCOL.md for prospective endpoints, SOURCES.md for coverage and pinned sources, and QUALITY.md for the actual QA scope. No trained model, latency benchmark or real-world performance claim is included.
