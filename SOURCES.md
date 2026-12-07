# Sources and coverage

Accessed 8 December 2026, Asia/Kolkata (7 December UTC during this work).

- [Official Deepak Ganesan profile](https://www.cics.umass.edu/about/directory/deepak-ganesan): current professor identity and research areas.
- [Professor homepage](https://people.cs.umass.edu/~dganesan/) and [publication list](https://people.cs.umass.edu/~dganesan/publications.html): paper discovery and research context. No current MS opening or funding was established.
- [ASTRA proceedings record](https://proceedings.mlr.press/v306/liu26fx.html), PMLR 306:79740–79764, 2026, Xiao Liu, Lijun Zhang, Deepak Ganesan and Hui Guan. The complete 25-page proceedings PDF was read through EOF, including references and appendices A–H, all 11 figures and 15 tables. Equations were checked against rendered pages. The paper is linked, not redistributed here.
- [Author implementation, pinned revision](https://github.com/xl1990/Astra/tree/c959791453fb5627027825b019ab20ca9384e6ad): README identifies the official implementation under the earlier title. The recursive tree has 76 files and is untruncated. Fully read root README, environment.yml, vit/edgevqvit.py, latency/evaluate_latency.py, latency/bert_vq.py, and complete computation/transmission/speedup CSVs for the four-device, 1,024-token setting. The larger vit/results.csv was acquired privately but not fully read or used for this study. No claim of complete repository reading or execution is made.

## Selected relationship to the paper

Appendix C equation 25 gives the value-error contribution to attention. Equation 34 assumes independent, identically distributed device errors to justify 1/N error reduction. This study implements a bounded mathematical abstraction and a matched independent-receipt control, then explicitly adds shared-token covariance and nonzero-mean robustness cases. It does not run the original model or replace the authors’ measured accuracy and speed results.

The pinned ViT layer quantizes all normalized tokens once, combines full and quantized representations under a local/remote mask, replicates class tokens and averages their final normalized outputs. Its training noise uses a zero-mean scalar residual standard deviation; it does not directly implement a full fitted Gaussian covariance. The latency code uses random tensors and simulated remote representations for computation profiling. None of that code was executed locally.

## Licensing and data

No LICENSE or COPYING file was found in the pinned 76-file tree; GitHub license metadata was null. This does not establish a redistribution license. No acquired upstream source, training dataset, model, checkpoint or paper PDF is part of this public release. The code here is independently authored from the described mathematical model. All inputs are authored rational profiles, not extracted participant records or learned activations.
