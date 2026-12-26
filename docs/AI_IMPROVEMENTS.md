# PTE Academy AI improvement register

## 26 December 2026 · What a matching total can hide

**Historical synthetic evidence.** For each Master 1.4.0 run, compare the saved diagnostic with the same 80 unreviewed development references. Split exact totals into mutually exclusive groups. The two rows reuse the same cases.

| Run | Different total | All criteria and total exact | Equal nonzero total with different criteria | Both zero with different criteria | Grammar differs among exact totals |
|---|---:|---:|---:|---:|---:|
| 8c72b11d | 45 | 24 | 10 | 1 | 10 of 35 |
| ce60bd56 | 50 | 16 | 12 | 2 | 12 of 30 |

In `SST-B04-01` both runs give the draft total of 11. Both assign grammar 1 versus draft 2 and compensate with one extra spelling point. A total alone cannot say which exercise would help. Review the sentence, span and proposed correction independently. See `review/criterion_agreement.tsv` and `review/paired_comparison.jsonl` in the package. The historical diagnostics lack a current Master assessment decision.

**Reliability, speed and cost.** All three saved summaries reproduced using the calculation function in isolation. The four source reports contain 167 overlapping observations. The complete runs had 60 and 57 degraded cases, with 87,415 and 89,543 local plus contextual tokens. Historical p95 was 5,422 and 5,180 ms. No inference today. No current latency, standalone GPT outputs, verified labels or provider cost. Compare on frozen inputs with a separate count for withheld results under 1.5.0.

**Learner evidence.** A mock preview ran even when a second read failed and the scored update returned null. Count supported observations only after a confirmed owner and attempt. Test retries against one stable ID. An unavailable history provides no evidence of mastery or weakness. See [LEARN-B02 and LEARN-B03](BUG_REGISTER.md).

## 25 December 2026 · Which corrections repeated

**Historical evidence.** Three stored summaries reproduced from the four local synthetic reports. The two full Master 1.4.0 development runs share 80 cases. The table counts each expected edit once per case, using the same span, original, category and eligible replacement as the metrics function. An edit counts only where the local output marked its correction supported. No teacher has validated these draft references.

| Draft edit type | Both runs | Only 8c72b11d | Only ce60bd56 | Neither | Total |
|---|---:|---:|---:|---:|---:|
| Grammar | 25 | 2 | 0 | 5 | 32 |
| Spelling | 5 | 0 | 10 | 1 | 16 |
| Vocabulary | 0 | 0 | 0 | 8 | 8 |
| All | 30 | 2 | 10 | 14 | 56 |

The mixed grammar **case group** contains 16 grammar and eight spelling edits. This explains why the earlier group analysis reports 32/40 across three groups and 8/8 in spelling-only cases. By **edit type**, the later run matched 25/32 grammar, 15/16 spelling and 0/8 vocabulary. The net gain of eight matches consists of ten additional spelling matches and two lost grammar matches. The earlier run also had one unmatched supported suggestion. The later run had none. Supported F1 rose from 71.91% to 83.33%, while exact diagnostic totals fell from 35 to 30 and exact criterion vectors from 24 to 16. These two runs cannot establish a version improvement.

**Reliability, speed and cost.** Degraded cases numbered 60 and 57. Median and nearest-rank p95 execution times were 2,001.5 / 5,422 and 1,973 / 5,180 ms. Local plus contextual usage was 87,415 and 89,543 tokens. No new inference or monetary estimate. In current isolated controls, a thrown save followed by Submit repeated the ordinary mock once for both marks. A failed preview alone did not repeat scoring. Track requests per unique attempt alongside cost per response.

**Proposed acceptance.** Review the 12 one-run matches and 14 misses before assigning personalised practice. Neither a missed check nor a repeated model suggestion on the same input establishes a learner pattern. Use independently supported evidence across distinct attempts. The package includes `review/edit_agreement.tsv` with zero-based draft edit indices. The paired inputs and diagnostics cover development only. Keep independent GPT output null until approved evaluation. The active 1.5.0 assessment availability, false flags on reviewed answers, live speed and actual cost remain unknown.

## 24 December 2026 · Repeatability and result validity

**Measured against saved synthetic results.** The two full local Master 1.4.0 runs share 80 development IDs. Three stored metrics objects reproduced using the calculation functions in memory. Of 66 unchanged totals, 39 disagreed with the draft total in both runs. In 38 of those 39 even the five criteria were unchanged between runs. Across all 80 pairs, grammar and spelling each changed ten times and content twice. Form and vocabulary did not change between runs. These counts overlap. Stable estimates can still require review. The draft labels have no teacher sign-off.

**Reliability and cost.** The earlier and later runs had 60 and 57 degraded results, respectively. Median elapsed time was 2,001.5 and 1,973 ms, nearest-rank p95 was 5,422 and 5,180 ms, and local plus contextual token counts were 87,415 and 89,543. The later run used 2,128 more tokens despite fewer exact diagnostic totals. The data cannot establish a speed improvement, current Master 1.5.0 assessment coverage, dollar cost or a comparison with GPT.

**AI-05, AI-09 and AI-12.** In 15 isolated ordinary client scenarios the handler requested a scored save and invoked the preview mock for nine challenged success bodies. Among them, both 13/12 and a total of 12 for criteria adding to nine yielded the highest display label. Zero survived. A thrown save left a visible-state value of nine without a submitted flag. Keep validation, persistence confirmation and advice independent. Never infer a weakness from a transport error, count discrepancy or missing check. These are client observations. They measure neither model quality nor deployed behaviour.

**Comparison preparation.** The package pairs the development inputs by ID and digest. Reconcile the 39 repeat disagreements and the 17 changed criterion vectors with independent reviewers. Keep the holdout families separate. Report unavailable, withheld and assessed cases before conditional accuracy, then criterion errors, edit precision and recall, latency, usage and actual cost. No independent GPT predictions or paid execution. See [today’s report](DAILY_DEVELOPMENT_REPORT.md).

## 23 December 2026 · Master 1.5.0 and ordinary results

**Reliability.** 141 test callbacks passed in nine in-memory suites, including 20 spelling, 24 decoder, 24 consistency, 13 recovery and 13 Master cases. The remaining 47 cover rubric, confidence, error validation and syntax detection. External evaluators, syntax, dictionary and contextual services were unavailable to the harness. No blocked call occurred. The service-dependent context suite was excluded. The earlier four context failures remain open. Qwen now requests a schema. The decoder records rejected, recovered and conflicting entries. Mock coverage cannot establish real model compliance.

**AI-02 and AI-05.** The shared counter aligned both SST calculation functions for all 16 fixtures. The two editors counted the extra dash on eight. With 39 words plus a dash both scorers returned zero. Ordinary criteria were cleared while Master retained the underlying diagnostic scores. An injected spelling edit for “swo” inside “sword” still reduced ordinary spelling to 1. The whole-token control also scored 1 and the absent token scored 2. Preserve span evidence before deriving weakness history.

**AI-06, AI-09 and AI-12.** A simulated grammar conflict produced diagnostic 12/12 and `assessment.available=false`. A separate preview mock withheld the estimate while returning a supported spelling edit. Record eligibility and evidence independently. The runner retains diagnostic totals and resolver details but omits the final Master assessment. Report available, withheld and unavailable counts by reason alongside conditional agreement and overall coverage. No 1.5.0 accuracy estimate is justified. See [AI-B02](BUG_REGISTER.md).

**Historical arithmetic only.** The 17 December UTC filenames identify four synthetic reports. All 167 observations matched current development metadata and three stored metric objects reproduced. On the two 80-case Master 1.4.0 runs, exact totals fell from 35 to 30 and full vectors from 24 to 16. Grammar exact matches fell from 38 to 30 and spelling from 55 to 51. Cases with consistency warnings rose from 54 to 60. Supported edit F1 rose from 71.91% to 83.33%. Median/p95 fell from 2,001.5/5,422 to 1,973/5,180 ms. Recorded local tokens including context rose from 87,415 to 89,543. These observations lack a controlled cause, teacher labels and billable cost evidence.

**Comparison readiness.** The archive separates 80 unlabelled development inputs from two labelled historical outputs per ID. Holdouts are excluded from comparison files. Freeze prompts, version, rubric, timeouts, retry rules and spend ceiling before any separately approved evaluation. Preserve raw and processed predictions, ambiguous spans, usage and price basis. No independent GPT outputs or new speed measurements. Earlier dated count findings below predate the shared counter.

## 22 December 2026 · SST evidence for shared learning

**New verification.** Recalculated all three saved metrics objects using only their arithmetic and compared 167 observations across four historical reports with current synthetic metadata. The three-case report has no saved metrics file. All 80 development inputs and reconstructed pairs matched the Technical edition by ID and content. The 20 holdouts were excluded from the pairs. No new model or paid evaluation ran.

**Reliability and accuracy.** Of 80 matching cases, 56 degraded in both full local runs. Seventeen had a changed criterion, including 12 of those 56. Grammar and spelling each changed ten times and content twice, with overlap. Of the 17, 14 changed total. Three kept the same total despite changed criteria (`SST-B02-08`, `SST-B09-08` and `SST-B10-01`). Compare the underlying spans and content points before assigning a weakness. These counts cannot isolate a cause or establish teacher agreement.

**Speed and cost.** Historical median and nearest-rank p95 fell from 2,001.5 and 5,422 ms to 1,973 and 5,180 ms. Local tokens including context rose by 2,128 to 89,543. The later run had better supported-edit F1 but fewer exact draft totals. Neither processing time nor local token counts establish a cloud cost. No independent GPT results, teacher-verified cases or approved budget are available.

**AI-05, AI-09 and AI-12.** The isolated ordinary client treated malformed HTTP success as scored. In a future comparison count missing results separately from valid zeros, withhold unsupported learner evidence and keep the ordinary response distinct from the Master preview. Check against [SST-B08](BUG_REGISTER.md) before interpreting any downstream score history.

**Shared architecture · 21 December 2026** · [Pipeline and integration matrix](technical/05-scoring.md) · [Shared learning](technical/06-learning.md)

Master AI Engine is the intended shared assessment architecture for SST, Essay Writing and Summarise Written Text. The only current Master task is SST through the experimental preview and admin lab. Essay uses the ordinary OpenAI prompt. SWT submits locally. Before expanding, isolate task adapters and rubric versions from evidence validation, reliability, usage and feedback. Test each adapter against independent reviewed examples. No new benchmark, rating or mark was produced in this documentation pass.

**21 December 2026 · Master Engine 1.4.0 · SST development evidence**  
[Architecture](ARCHITECTURE.md) · [Task checklist](TASK_CHECKLIST.md) · [Daily review](DAILY_PROGRESS.md)

**Recommendation** Keep the Master Engine advisory. First identify why Qwen responses are partial, reconcile how the practice and experimental paths calculate marks, and arrange independent teacher review of reference answers. Defer any paid comparison until its scope and spending limit are approved. Preserve every original student mark.

**Milestone updates** — After each completed development milestone, review affected AI items, cite new evidence and preserve historical baselines. If no AI behavior changed, record that outcome in [daily progress](DAILY_PROGRESS.md).
## 21 December · Follow-up on scoring and shared learning

[Bug register](BUG_REGISTER.md) · [Daily results](DAILY_DEVELOPMENT_REPORT.md)

| Area | Fresh evidence | Decision for the next evaluation |
|---|---|---|
| AI-01 and AI-11 · Grammar and availability | 97/97 outside context. Context gave 6/10 twice with 24 unsuccessful local requests per run. The direct syntax function identified three incorrect examples and accepted their three controls. The model was en_core_web_sm 3.8.0. | Separate service reachability from rule precision. Report coverage, uncertain decisions and both local service responses before calibrating. The six examples do not estimate field accuracy. |
| AI-02 and AI-05 · Spelling and score | SST-B01 and SST-B02 reproduce punctuation and substring disagreements. The Master rubric was supplied marks directly. | Record tokenizer version, exact span, correction source and zero-gate reason. Require a reviewed decision for contradictory evidence. Avoid historical rescoring. |
| AI-03 and AI-04 · Context | SST-B04 loses available key points. Content omissions can be indistinguishable from an incomplete reference. | Compare with and without a validated reference. Missing reference evidence must not imply a weakness. Keep style alternatives separate from errors. |
| AI-09 and AI-10 · Practice | The mocked route returned one valid edit, excluded a bad span and counted uncertainty separately. No lasting assignment was produced. | For each category, test a repeated supported error, an isolated uncertain suggestion and a clean response. Track later unseen success and recurrence separately from the original score. |
| AI-06 to AI-08 · Comparison, speed and cost | No new inference timing or GPT outcome. Historical comparison below uses provisional labels. | Freeze inputs, versions and service state. Compare per-criterion agreement, edit precision and recall, unresolved coverage, p50/p95 and tokens. Record actual cost only for separately authorised runs. |

**Proposed learning checks.** Use agreement and tense repairs for grammar, contextual alternatives for vocabulary, exact corrections for spelling, boundary repair for punctuation, clause reconstruction for sentence structure, explicit point matching for content understanding and concise paraphrase for summarisation. Require reviewed acceptable answers and record exercise results separately. A repeated viewing of the same answer is one observation.
## 21 December 2026 · Offline review

**Verified this session.** Isolated the in-memory calculations from the metrics file's write-capable command line. Validated the synthetic dataset and matched all 167 saved development observations (3 + 4 + 80 + 80) on ID, category, topic, split, word count, expected scores, errors and teacher status. All three saved metric summaries reproduced as parsed JSON. The cases overlap. The current 80 input objects also matched yesterday's prepared objects. The raw reports alone do not prove the exact historical prompt or model build.

**New synthetic probes, AI-05.** Sixteen fixed inputs exercised only the practice and Master score functions. Full supplied marks gave identical totals for 39, 40, 49, 50, 70, 71, 100 and 101 plain words. Appending a separate em dash to 39, 49, 70 and 100 words yielded practice/Master totals of 11/0, 12/11, 11/12 and 0/11 respectively. Word counts agreed on all 80 development inputs. No model saw the probes.

- Zero content gave two zero totals with different diagnostic criteria. Two identical misspellings gave 11 versus 12 with full supplied spelling.
- A deliberately invalid whole-word suggestion for “swo” inside “sword” gave 11 versus 12. `server/sstPrompt.js:584–603` accepts a substring match. Review span validity and permitted partial-word edits before attributing a spelling penalty to a model.
- With no edits and supplied spelling 1, practice recomputed 2 while the Master rubric retained 1. This produced totals of 12 and 11. Agree a reporting rule for contradictory evidence.

**Historical pairs, AI-01, AI-02 and AI-11.** Across 80 paired results, 17 criterion vectors differed. Spelling and grammar changed on ten cases each and content on two, with overlaps. Totals changed on 14. Three equal totals conceal different criteria. In `SST-B02-08` and `SST-B10-01`, opposite one-point grammar and spelling changes cancelled. In `SST-B09-08`, zero form held the total at zero despite content and grammar differences. Include these cases in review alongside the 11 switches in exact agreement. No causal explanation follows from the two runs.

**Historical speed and cost, AI-07 and AI-08.** Median and nearest-rank p95 moved from 2,001.5 and 5,422 ms to 1,973 and 5,180 ms. Maximum time rose from 9,261 to 10,487 ms. Local plus contextual token totals rose from 87,415 to 89,543. Neither paid pricing nor hardware cost is established. Workload, warm-up and service state were uncontrolled.

**Comparison readiness, AI-06.** The 21 December package separates 80 input-only JSON lines from paired references, criterion changes, partial flags, timings and token records. Each pair records SHA-256 of its UTF-8 input line without the newline. The 20 holdouts are excluded from these files. Require teacher adjudication, model and prompt identifiers, a rubric decision and explicit spend approval before paid evaluation. No independent GPT output exists here.

## 20 December verification and comparison preparation

[Daily development report](DAILY_DEVELOPMENT_REPORT.md) · [Active scope](TASK_CHECKLIST.md)

The continuing priorities are Master accuracy, reliability, scoring and speed, plus preparation for an independent GPT comparison. The three SST work items remain in the checklist. Prior register ideas are supporting evidence, not additional assignments.

- **AI-05 · Scoring consistency.** Twelve synthetic probes used fixed criteria and the two JavaScript scoring functions. The eight plain word-count boundaries gave identical totals. A standalone em dash after 39 words produced 11/12 for practice and 0/12 for Master. After 49 words it produced 12/12 and 11/12. Two occurrences of one spelling error with a supplied spelling mark of 2 yielded spelling 1 for practice and 2 for the Master rubric. Zero content cleared practice criteria while Master retained diagnostics. All 80 development answers had equal word counts across both functions. These are postprocessing observations, independent of model accuracy.
- **AI-11 · Reliability.** The initial restricted scoring run passed 103/107. Four context assertions saw uncertain instead of supported while all local rule checks failed to connect. The same context suite passed 10/10 with loopback access and 24 successful rule requests. The other eight suites passed 97/97. All 57 degraded cases in the most recent archived 80-case evaluation retained four partial criteria. Decoder causes are not fully captured by the archive.
- **AI-01 and AI-07 · Measurement.** Grammar was below the draft mark on 41 cases and above on 9. For the two 80-case reports, 27 total scores were exact in both, 8 lost exact agreement, 3 gained it and 42 matched neither. Inspect those 11 switches and compare the latency of cases with similar lengths and validation workloads. Historical p95 is 5,180 ms. Current unit-test duration is not an inference-speed measurement.
- **AI-06 · Paired inputs ready.** The daily archive contains `review/development_inputs.jsonl` with exactly 80 synthetic inputs and `review/paired_comparison.jsonl` with separate draft expectations, two local runs, timing and blank GPT results. The three available metrics reports reproduced exactly from saved raw cases. No holdout item appears in the paired files. No independent GPT evaluation, teacher adjudication or spending approval was available. Keep paid execution disabled.

## Evidence and its limits

The following historical baseline was read from archived JSON. No new model evaluation or benchmark was run for it. The latest saved full run covers 80 synthetic development cases across ten categories. **Zero cases are teacher-verified.** The dataset code also defines 20 holdout cases. No holdout or paid comparison report was found in the scanned results folder. These measurements describe agreement with draft expectations, with no basis for a claim about official PTE accuracy.

Under `src/server/ai/scoring/benchmarks/` see `sstBenchmarkDataset.js:430,580–594`, `runSSTBenchmark.js:68–151`, `benchmarkMetrics.js:43–227` and these report pairs. Each raw report is in `results/`, with a companion in `results/metrics/` named by prepending `metrics-`.

| Local run, UTC | Cases | Engine degraded | Supported correction F1 | Total exactly matched | Mean absolute error, points |
|---|---:|---:|---:|---:|---:|
| `sst-development-2026-12-17T21-38-09-735Z-8c72b11d.json` | 80 | 60 | 71.91% | 35/80 (43.75%) | 0.637 |
| `sst-development-2026-12-17T22-21-03-652Z-ce60bd56.json` | 80 | 57 | 83.33% | 30/80 (37.50%) | 0.738 |

The two reports match on case IDs, expected scores and expected corrections in order. Both identify Engine 1.4.0. Supported F1 increased 11.42 percentage points while exact total agreement decreased 6.25 points. The files do not isolate a cause. Keep correction quality and score calibration as separate release criteria. Two earlier development samples of 3 and 4 cases were excluded from this comparison.

### Latest report breakdown

| Signal | Recorded or derived observation | Why it matters |
|---|---|---|
| All proposed corrections | 45 matches among 83 predictions, 38 unmatched, 11 missed. Precision 54.22%, recall 80.36%, F1 64.75% | Showing every suggestion would surface many unmatched edits. |
| Supported corrections only | 40 matches out of 40 shown, 16/56 expected missed. Precision 100%, recall 71.43%, F1 83.33%. 43 uncertain proposals | High precision is specific to this small draft set. Maintain an uncertainty state. |
| Negative controls | 9/40 drew proposals and 0/40 drew unmatched supported edits | Preserve the conservative filter. Include new clean and complex examples. |
| Detection by case group | Agreement 6/8, modal verbs 7/8, mixed grammar 19/24, spelling 8/8, vocabulary 0/8 supported matches | Vocabulary accounts for half the missed supported edits. The denominators here are expected edits, not essays. |
| Criterion score agreement | Content 70/80, grammar 30/80, vocabulary 72/80, spelling 51/80, form 80/80 | Correctly scoring a category and finding the relevant text are different tasks. |
| Consistency | All criteria exact on 16/80. Consistency warnings in 60/80. Accurate paraphrase totals exact on 1/8 and complex English 0/8 | Inspect criterion disagreements before blaming content or paraphrase handling. |
| Engine health | NLP and spaCy completed 80/80 each. Qwen completed 23/80 and was degraded 57/80. No Qwen failures recorded | A partial response may contain usable criteria. Track it separately from an outage. |
| Status and total agreement | Degraded 20/57 exact, provisional 10/23 exact. All 80 report safety checks passed, no paid API use or original-score effect | Improving availability alone may leave substantial scoring error. Safety fields are historical evidence. |

Matching uses one-to-one exact spans, category and an accepted correction. Precision is matched predictions divided by predictions. Recall is matched predictions divided by expected edits. F1 is their harmonic mean. Mean absolute error is the average absolute difference from the expected total on the project’s 12-point scale.

### Speed and usage

Computed from the 80 saved case records in `ce60bd56`. Timings use milliseconds and nearest-rank p95, the 76th sorted observation. Runner duration includes work around the engine. Parallel stage timings and their percentiles cannot be added.

| Measurement | Median | p95 | Maximum |
|---|---:|---:|---:|
| Case `executionTimeMs` | 1,973 | 5,180 | 10,487 |
| Engine `totalExecutionTimeMs` | 1,971 | 5,180 | 10,479 |
| NLP | 87.5 | 125 | 170 |
| spaCy | 33 | 119 | 128 |
| Qwen | 1,716.5 | 3,094 | 10,422 |
| Context validation | 0 | 3,834 | 6,164 |

The 14 cases with contextual AI calls took a median of 4,043.5 ms, compared with 1,812 ms across the other 66. Case difficulty could contribute. There were 22 contextual requests. Summing `actual.usage.local.totalTokens` gives 79,566 tokens and `contextualLocal.totalTokens` adds 9,977, for **89,543 local tokens** (about 1,119 per case). Both local usage-incomplete flags were false throughout. No provider charge or hardware cost is inferred from local token counts.

## Action register

All items remain open. Priorities are recommendations. Acceptance checks apply to a future isolated evaluation using synthetic or expressly approved material. They are not test results. Source paths below are relative to `src/server/ai/scoring/` unless qualified.

| ID and priority | Area and evidence | Proposed change or investigation | Acceptance measure and dependencies |
|---|---|---|---|
| AI-01 · P1 | Grammar detection. Later run matched 25/32 grammar edits across all cases and 32/40 edits of all types across three grammar groups, grammar marks exact on 30/80 | Trace missed spans from `syntaxErrorDetector.js` and Python `grammarRules.py` through `errorValidator`, confidence and contrastive syntax. Add minimal pairs for agreement, modals and ambiguous subjects | Report precision/recall per group, clean-control edits and criterion error separately. Require reviewed grammatical explanations and no new supported false flags on frozen controls. Depends on AI-13 |
| AI-02 · P1 | Spelling detection. Later run matched 15/16 spelling edits overall, including 8/8 in spelling-only cases, with 51/80 exact spelling marks | Compare `spellingVerifier.js` AU/US/GB checks, repeated misspellings, names and casing with `server/sstPrompt.js:541–563` and the resolver. Check the hard-coded service URL | Tests specify one versus repeated unique errors, dialect variants and unavailable service behavior. Explain every scoring-path difference. Depends on AI-05 |
| AI-03 · P1 | Vocabulary analysis. 0/8 supported vocabulary edits despite 72/80 exact criterion marks | Trace candidates through `sst/nlpEvaluator.js`, shared vocabulary/collocation checks, Qwen decoder and context filter. Distinguish word choice from valid synonyms | Classify all eight misses by stage. Measure reviewed recall and precision with legitimate paraphrase controls. No increase in unsupported edits. Depends on AI-13 |
| AI-04 · P1 | Context and meaning. Weak total agreement on paraphrases and complex sentences. SST mapper does not explicitly forward key points | Trace `admin/questionMappers/listeningQuestions.js:123–131` and `questionHelpers.js` into `SummarizeSpokenText.jsx:348–363`. Compare absent, empty and supplied point sets. Check negation and omitted ideas | Document point coverage and contradictions per case, separate content from other criteria and preserve valid paraphrases. Depends on T08, AI-13 |
| AI-05 · P0 | PTE score consistency. Both SST scorers share word counting. Editors differ. Ordinary spelling uses distinct matches and Master resolves model criteria | Create a pure fixture comparison across `server/sstPrompt.js:491–654`, `sst/sstRubric.js` and `scoreResolver.js`. Include 39/40/49/50/70/71/100/101 words, punctuation, hyphens, repeated spelling, zero content and unresolved criteria | Every fixture has a documented expected count, form, criterion vector and total or explicit review state. No automatic averaging or changes to historical marks. Depends on agreed project rubric |
| AI-06 · **Inputs prepared, paid execution awaiting authorization** | GPT versus Master Engine. Only local development evidence found | Use the paired protocol below. Keep raw GPT, normal practice postprocessing, local Master and combined modes identifiable | Report coverage, disagreements, cost and latency against independently reviewed references. Requires AI-05, AI-08, AI-13 and explicit paid-run approval |
| AI-07 · P1 | Processing speed. Runner p95 5,180 ms. Context and Qwen have long tails | Split cold/warm starts and stratify by input length, suggestion count and fallback calls. Profile sequential validation in `contextValidator.js` before changing concurrency | On the same hardware and frozen set, report p50, p95, maximum and timeouts. Accept speed improvements only with maintained correction quality and scoring coverage. Depends on AI-11 |
| AI-08 · P0 | Tokens and cost. Practice reports total tokens, Master tracks provider and context usage. Read Aloud also transcribes audio | Define per-request accounting for input/output, audio duration, retries, model version, chargeable units and incomplete usage. Add a proposed stop limit before any provider trial | Reconcile totals to request records, distinguish unknown from zero, show spend cap and stop behavior with stubs. No estimated invoices from local tokens. Depends on T03 |
| AI-09 · Phase 1 | Personalised learning. Current teacher gives supported answer-specific corrections and exact retries | Propose an opt-in error history by skill, recurring pattern and spaced follow-up. Retain minimal metadata. Support reset, isolation and explanation of suggested practice | Synthetic learners receive different drills for repeated patterns, cannot see each other’s history and retain original scores. Compare delayed retry success. Depends on T07, T19 |
| AI-10 · Phases 1 and 2 | Question generation. `server/ai/controller.js` disables question agent. Teacher bank disabled | Specify a draft-only schema with skill, type, source rights, difficulty, answer, rationale, distractors and media. Check duplicates, ambiguity, answer key and rendering before teacher approval | Review one valid and one invalid synthetic fixture per approved type. Reject incomplete or duplicated drafts. No automatic publication. Depends on T08, T19 |
| AI-11 · P0 | Engine reliability. Qwen degraded on 57/80. Controller readiness omits syntax service | Classify rejected spans, invalid criteria, point conflicts, unclassified points and invalid indexes using `sst/qwenResponseDecoder.js:433–440`. Include unreachable-service and incomplete-output cases | Each degraded case has a known cause or explicit unknown. Simulated outages report the affected service, leave scores provisional or unresolved and never promote uncertain edits. Depends on sanitized fixtures and T15 |
| AI-12 · P0 | Teacher isolation. Student submission calls paid scoring before preview. Lab and preview use different gates | Test preview with injected local results, never through a live paid submission. Cover disabled flag, invalid origin, busy server, unsafe flags, stale answer, Unicode spans and missing service | No cloud request, database write or changed practice result. Only supported, matching spans appear. Verify the existing result remains after errors and retry. Depends on T03 |
| AI-13 · P0 | Evaluation validity. No teacher-verified cases. Current holdout has no saved evaluation here | Have two qualified reviewers independently annotate synthetic cases, reconcile differences, version references and seal a separate holdout. Record acceptable alternative corrections | Report coverage, reviewer agreement, adjudication and exclusions. Keep holdout separate from prompt tuning. Requires reviewer availability and rubric agreement |
| AI-14 · P1 | Speaking evidence. `server/index.js:288–318` evaluates transcript against passage | Separate transcription accuracy and text coverage from acoustic pronunciation, pauses and fluency. Define what feedback can be supported with the available input | Use consented or synthetic recordings including identical text with different delivery. Label unsupported acoustic claims as unavailable. Requires T03 and approved audio handling |

## GPT comparison protocol for a future approved review

1. Freeze a teacher-reviewed set, exact input text, transcript, expected points, score rubric, normalization, model identifiers and prompt versions. Keep student records outside the experiment.
2. Record independent outputs for **local Master** (NLP, spaCy, Qwen) and **GPT evaluator alone**. If approved, compare the ordinary practice postprocessor separately. Cloud mode includes NLP and spaCy plus GPT. Full mode includes both models, so neither is an independent GPT-only baseline.
3. Pair results by case. Report exact total, all criteria exact, per-criterion error, supported correction precision/recall, clean-case flags, disagreements, unresolved fraction, degraded fraction, p50/p95 latency and tokens. Report the denominator per metric and preserve missing results.
4. Require model, case count, maximum charge and stop conditions before any paid request. Use a separate report destination and leave existing marks unchanged. A lab checkbox is not standing authorization for a benchmark.
5. Review differences with teachers. Keep the existing advisory boundary unless a future, separately approved release decision changes it.

**Next AI review** Use the flagged agreement changes and boundary probes to review AI-11 and AI-05. Teacher verification is still pending. Link each new observation to an immutable report or fixture version and record the result in [daily progress](DAILY_PROGRESS.md).
