# Shared token errors and pooling

Across 54 zero-mean authored cases, 36 have larger actual pooled error than the independent-receipt prediction. All 18 two-device cases match that prediction. The shared/independent MSE ratio is exactly N − 1 for this fixed-attention value-only model; it is not a measurement of a trained ASTRA network.

The experiment has 162 cases: 3 device counts, 6 attention profiles, 3 residual-scale patterns and 3 residual-mean patterns. Eight tokens have independent random signs; the same token error is reused across its remote receivers. Uniform pooling, the independent-receipt control, the best single device and an oracle with known population moments use these matched cases. Every expectation is exact; no sampled confidence interval is needed.

The oracle strictly improves uniform MSE in 135/162 cases and the best single-device MSE in 159/162. Uniform pooling is already optimal in 27 cases. These comparisons follow an exact known-moment optimization and do not measure task accuracy or the cost of estimating moments.

At four prospectively fixed MSE budgets, independence accepts 452/648 case/budget contexts; 194 of those acceptances exceed the budget under actual shared uniform pooling. Oracle pooling accepts 398/648 against its own exact MSE criterion. Acceptance counts are fixture decisions, not empirical safety guarantees.

## Concrete saved case

Case 64 uses four devices, rising attention weights, flat residual scale and zero residual mean. The independence prediction is 17/576 (0.0295139), actual shared uniform MSE is 17/192 (0.0885417), the best single device has 91/1296 (0.0702160), and oracle pooling has 12113/225504 (0.0537151). At a budget of 1/16, independence accepts while actual uniform pooling and the best single device exceed the budget. The oracle meets it, with weights [0, 0, 61/174, 113/174].

Case 109 provides a useful negative control: eight devices with uniform attention and flat zero-mean residuals. Its oracle ties uniform pooling at 49/512; independence predicts 7/512. Adding weighting does not improve this symmetric case.

## Interpretation and limits

ASTRA Appendix C equation 34 explicitly assumes independent, identically distributed device errors. Different token errors being independent does not imply that receiver errors built from overlapping sets of those tokens are independent. This model isolates that distinction using the value-error component of equation 25. It does not refute an equality under its stated independent-device assumptions.

The source ViT implementation reuses quantized token representations, but it also has learned queries, key errors, nonlinear attention, multiple layers, normalization and fine-tuning. None of those are reproduced here. The residual distributions and attention profiles are authored, not fitted to released model activations. No network, model, GPU or clinical benchmark ran. Covariance-aware weighting is an oracle sensitivity control; its practical estimation and downstream effect remain untested. No novelty is claimed for covariance accounting or simplex quadratic optimization.

## Validation and failures

The independent checker enumerates all 41,472 sign outcomes, derives means, covariance and pooled MSE without importing the runner, and checks 756 simplex KKT coordinate conditions and 648 budget records. Four planted corruptions are rejected. A same-environment rerun produces byte-identical raw output, SHA-256 `91678e8c2e181f4c4bccd7c99c8da1a0a6dd5fb1f588eb5e3f9f09ffc5b1b27b`.

The initial scientific run completed without a scoring failure. Before the study, paper rendering with an unavailable optional Python module failed; installed pdftoppm succeeded. UI checks found and fixed a nested landmark, a nonfocusable expanded JSON pane and a phone census heading overflow. Their initial observations are retained privately.
