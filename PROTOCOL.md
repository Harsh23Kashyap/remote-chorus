# Shared token errors — prospective protocol v1

This independently authored mathematical study isolates Appendix C equations 25 and 34 of Liu, Zhang, Ganesan and Guan, ASTRA (ICML 2026). It does not execute the upstream implementation, reproduce a complete Transformer, measure learned VQ residuals, or infer model accuracy, latency or clinical performance.

## Frozen cohort and budget

Evaluate all 162 cases: 3 device counts (2, 4, 8), 6 strictly positive attention profiles, 3 positive residual-scale patterns and 3 residual-mean patterns. Eight tokens are divided into equal contiguous ownership blocks. Every case uses the same fixed attention weights for every device; local value errors are zero and key errors are zero. Remote scalar value error for token j is mu_j + sigma_j Z_j, where the eight Z_j are independent equiprobable signs. In the primary shared-code model each token's same error is reused by every receiving device. This is a value-only abstraction inspired by source reuse, not a model of its full nonlinear layers or an empirical distribution of learned codebook errors.

All 256 joint sign outcomes define the exact population for each case. No random seeds, sampling, confidence intervals, training, hardware profiling or external data are required. Stop after one complete sweep and independent validation. A serialization or implementation failure may be fixed with the original code/failure retained; freeze input and endpoint hashes throughout.

## Baselines and extension

Let A_ij = attention_j when device i does not own token j, else zero. Device errors are delta = A(mu + diag(sigma)Z). The shared covariance is C = A diag(sigma^2) A^T and mean b = A mu. Uniform pooling uses weights 1/N. The independent-receipt control preserves each device's marginal mean/variance but sets cross-device covariance to zero. Its uniform-pooling MSE is (mean b)^2 + trace(C)/N^2. The zero-mean cases correspond to the independent-device step in equation 34; nonzero-mean cases are explicit robustness extensions, not covered by that assumption. Also save the naive mean-single-MSE/N quantity and identify its missing bias/covariance terms.

The substantive extension minimizes the known population MSE w^T(C + bb^T)w over nonnegative weights summing to one. Use exact rational active-face enumeration; save the optimum, all weights and support, plus the best single-device control (ties use smallest device index). This is an oracle sensitivity calculation with authored known moments; no claim that covariance is estimated without cost or generalizes to held-out model activations. Lower risk follows its mathematical objective and is not downstream task improvement. Include uniform pooling and best single device as feasible controls.

## Endpoints and decision rules

Primary endpoints: number of zero-mean cases in which independence underestimates uniform MSE; exact shared/independent ratios; exact covariance contribution; and number of cases where oracle pooling strictly improves uniform and best-single MSE. Report all denominators. Secondary endpoints: at each fixed MSE budget 1/32, 1/16, 1/8, 1/4, count independence-based acceptances whose actual shared uniform MSE exceeds the budget, and oracle acceptances checked against their own exact MSE. These are deterministic fixture decisions, not statistical guarantees for learned models. Equality is acceptable; never round before comparing. No tuning cases or dropping cases. Save every case and all four budget decisions, including failures and ties.

## Validation and reproduction

Runner uses exact Fraction matrix algebra for moments and optimization. An independently written checker enumerates all 256 sign outcomes for every case, derives raw device second moments and uniform/optimized/best-single MSE directly, and verifies the reported optimum by simplex KKT conditions rather than reusing the active-face solver. Check normalized positive attention, complete ownership, all rows, all budgets and exact decomposition. Include a balanced zero-mean control at every N: independent prediction versus shared covariance, plus N=2 disjoint remote-error control. Reject planted result corruptions to a covariance entry, optimum weight, result MSE and budget decision. Replay the full run in the same environment and require byte-identical scientific output. Report scope and timings; this is not a fresh environment reproduction.

## Application plan

A companion called Remote Chorus will show one saved case, its token ownership and shared error paths, the independence prediction beside exact shared risk, the oracle weights and best-single control. Users can select saved cases, examine the covariance matrix, compare fixed risk budgets, filter the census and export exact fractions with source references. Any browser interpolation will be labeled exploratory. Publication excludes acquired upstream source because no license was located in the pinned tree. No email will be sent.
