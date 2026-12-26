# PTE TEST SCORES daily development report

**26 December 2026 · Australia/Sydney · main 81d61e2 plus local changes**

[Architecture](ARCHITECTURE.md) · [Checklist](TASK_CHECKLIST.md) · [Open findings](BUG_REGISTER.md) · [AI evidence](AI_IMPROVEMENTS.md) · [Progress](DAILY_PROGRESS.md) · [Technical atlas](technical/README.md) · [SST handover](SST_DEVELOPMENT_REPORT.md) · [Instructions](../AGENTS.md)

## Recommended next task

**Review one SST submission across results, history and practice.** Start with an existing Essay and SST attempt. Simulate a failed history read, then a valid score and an interrupted update. Preserve the earlier attempts and the ordinary result, including zero. Confirm the same attempt once before assigning any exercise. No feature work was undertaken.

## Verified locally on 26 December

Yesterday’s checks found repeated scoring after a thrown update and submitted state after a missing item. Today’s review tested what happens if the shared list cannot be read. The store at `Pte/src/admin/submissonStore.js:3–43` catches read and JSON errors and returns an empty list. The SST handler at `Pte/src/components/listening/SummarizeSpokenText.jsx:272–394` does not inspect the update return value.

The twelve checks used extracted functions in a permission-restricted Node process, in-memory state, a string in place of browser storage, fake scoring and a local preview stub. Each row ran with zero and nine. The two seeded items were Essay 7 and SST 0. The scoring stub returned only the mark. These probes concern persistence, not rubric validity.

| Starting condition or failure | Observed history after one Submit | Ordinary request and preview |
|---|---|---|
| Two seeds, normal reads | Both retained, new mark saved | Both called once, submitted |
| First read throws, writes allowed | Both replaced by the new scored item | Both called once, submitted |
| Second read throws | Both retained, new item pending, result in state | Both called once, submitted |
| Truncated JSON | Replaced by the new scored item | Both called once, submitted |
| JSON object | Original string retained, insert failed | Neither called |
| JSON null | Original string retained, insert failed | Neither called |

**Interpretation.** The first read can turn a recoverable error into replacement of prior history if a later write succeeds. The second failure leaves the score in component state without confirming a saved result. No real browser failure, lost data or charge is established. See `review/isolated_checks.json` in the package. [LEARN-B02 and LEARN-B03](BUG_REGISTER.md) were extended. All 22 issues remain open, including invalid result handling, inconsistent counts, audio and key point loss, duplicate attempt IDs and incomplete assessment reporting.

## Working files since 25 December

The 25 December daily ZIP is later than the Technical and Reviewed editions. Its SHA-256 matches the run note. CRC and all 291 digests passed. Of 280 project paths, 278 matched before documentation updates. No eligible additions, removals or renames. Excluded items lack prior individual digests. The nested repository has 30 modified, one earlier deletion (`src/admin/auth.js`) and 182 untracked paths including exclusions. Both first-party Python files are untracked in the outer repository.

| Changed file under `Pte/src/pages/homepage/` | Verified source change |
|---|---|
| `PTEHomepage.jsx` | Untracked. Grew from 214 to 312 lines. The `#courses` section now uses three detailed steps and a fixed subject–verb correction. The existing four practice routes remain. |
| `PTEHomepage.css` | Untracked. Grew from 322 to 539 lines. Adds card styles, a 760 px breakpoint and reduced motion rules. Browser layout untested. |

The public example does not retrieve attempts, score a sentence or select an exercise. There is no change to assessment, SQL or AI service implementations. The four skills still have 16 practice views. Seven Speaking descriptions lead to one implemented Speaking view. Mock exams and the teacher bank remain unavailable. Reading dropdown attempts use a separate path. Booking SQL remains invalid locally. See [dependency limits](technical/08-unverified.md) for seven omitted imported images at 13 sites, filename case differences, the missing optional language analysis route and deployment gaps.

**Completed documentation review.** Refreshed six main documents and the [technical atlas](technical/README.md), including all six offline previews. Reconstructed 362 imports, unchanged. Web and API entries reach 101 and 61 code files with 20 shared. Checked the [service register](technical/07-services.md) against 20 Express and three FastAPI handlers and six RPC names. All 20 bank names match the [SQL map](technical/04-supabase.md). The package contains 280 project files, including 236 sources of which 88 are untracked. No development milestone accepted.

## Active owner work and acceptance

Estimates are planning ranges for one developer and exclude approvals. Paths start at `Pte/src/` unless qualified.

### SST-01 · Results and shared feedback styles · Phase 1 · Open · 2–4 days

Review `components/listening/SummarizeSpokenText.jsx`, `AiEvaluationResultSST.jsx`, `AiEvaluationResultSST.css`, `AIEnglishTeacher.jsx` in that folder and `admin/aiScore.js`. Agree on counting, five bounded criteria, maximum, total and rubric zero gates. Accept when invalid results stay unresolved, zero survives, and save and preview recovery preserve the ordinary result without another evaluation. Verify the disclaimer, focus, keyboard, mobile layout, long feedback, stale responses and the disabled, delayed and failed preview states. Separate read, save and scoring errors. Today’s mocks cover state and call counts only. Browser acceptance remains open.

### SST-02 · Supabase attempt history · Phase 1 · Persistence blocked · 4–8 days

Trace `admin/submissonStore.js`, `admin/questionMappers/listeningQuestions.js`, `admin/questionStore.js`, `admin/AdminDashboard.jsx`, `server/index.js:105–215` and `Pte/supabase/`. Resolve authenticated ownership, canonical question ID, transcript and key-point version, guest handling and retention. Obtain authorised schema-only evidence of grants, RLS, storage and RPCs. The ordinary route uses client input and lacks a visible bearer check. Accept one server-owned result per stable attempt, with count, original criteria, score, rubric, supported errors and trends restored across devices. Verify rejected cross-user changes, interrupted and simultaneous saves, and no duplicate scoring. With valid seed items, fail either read and require the original history to survive. Distinguish empty from unreadable. Keep unowned history separate and existing marks unchanged.

### SST-03 · Shared practice design · Phases 1–2 · Design open · 5–10 days

Use `components/listening/AIEnglishTeacher.jsx`, `student/practice/PracticeHome.jsx` and `server/ai/controller.js`. The preview masks a correction. Generation and the teacher bank remain disabled. Start with isolated histories, reviewed templates and private answer keys. Durable assignments depend on SST-02. Treat pending, missing and unreadable history as unavailable. Require relevant, distinct exercises for different supported histories, neutral treatment of sparse evidence, accepted alternatives, deduplication and independent retry outcomes. Cover grammar, vocabulary, spelling, punctuation, sentence structure, content understanding and summarisation. See the proposed cases in `review/practice_checks.md`. No exercise was assigned.

### Master reliability, accuracy and speed · Continuing · Evaluation open · 2–4 days

Review `server/ai/scoring/masterEngine.js`, `scoreResolver.js`, `contextValidator.js`, `spellingVerifier.js`, `sst/qwenEvaluator.js` and `sst/qwenResponseDecoder.js`. Verify LanguageTool, Ollama and `AI-Tools/syntax-service/syntaxEngine.py` independently. Four earlier context assertions remain unresolved. The 23 December isolated 141/141 callbacks did not cover that service-dependent suite. Require agreed thresholds and reviewed labels. Separate assessment availability and withheld reasons from diagnostic scores. Check supported edits, criterion errors, exact totals, degraded behaviour, timeouts, p50/p95 and immutable marks.

### GPT versus Master · Continuing · Inputs ready, evaluation blocked · 4–8 hours

Under `server/ai/scoring/` review `benchmarks/sstBenchmarkDataset.js`, `benchmarks/runSSTBenchmark.js`, `benchmarks/benchmarkMetrics.js` and `sst/gptEvaluator.js`. Freeze identical inputs, rubric, models, prompts, retry policy and approved budget. Capture independent raw and processed results, availability, errors, latency, token usage and actual cost. The current runner saves legacy diagnostics without the final Master assessment. Teacher-reviewed references, standalone GPT outputs and spending approval are absent. No paid run.

## Owner sequence after shared design

Phase 3 requires isolated strong, mixed and struggling learners with correct and incorrect responses, stable assignments, progress after delays, retries and issue logs. Phase 4 follows with Essay in `components/writing/Essay.jsx` and `server/essayPrompt.js`. Phase 5 covers `components/writing/SummarizeWrittenText.jsx` and the shared store. Require separate rubrics, results, error analysis and a complete practice cycle for each. Master is shared by design. Only SST has a current experimental lab and preview path. Essay uses ordinary scoring and SWT saves locally. The dedicated teacher redesign remains deferred until approved.

## Historical evidence and limits

Four synthetic local reports contain 167 overlapping observations. The three saved metrics objects reproduced. The three-case sample has no saved metrics. Both full runs used Master 1.4.0 on the same 80 development IDs with unverified draft references.

| Local run | Degraded | Supported edit F1 | Exact total / all criteria | Median / p95 ms | Local and context tokens |
|---|---:|---:|---:|---:|---:|
| 8c72b11d | 60 | 71.91% | 35 / 24 | 2,001.5 / 5,422 | 87,415 |
| ce60bd56 | 57 | 83.33% | 30 / 16 | 1,973 / 5,180 | 89,543 |

Of the later 30 exact totals, 12 conceal offsetting criterion differences and two are zero-gated with different criteria. In `SST-B04-01`, both runs assign one less grammar point and one more spelling point than the draft, giving the same 11. See `review/criterion_agreement.tsv`. Of 56 draft edits, 30 matched supported corrections twice, 12 once and 14 neither time. The later run gained ten spelling matches and lost two grammar matches. Neither run matched any of the eight vocabulary edits. Treat these as review leads. The [AI register](AI_IMPROVEMENTS.md) distinguishes case groups from edit categories. The archive pairs development inputs by ID and digest. The old reports lack original input hashes. No holdouts enter the comparison. These numbers do not establish Master 1.5.0 accuracy, current speed or provider cost.

**Limits.** No application tests, live services, external link requests, builds, benchmark execution, private data, SQL execution, real storage writes or changes to source or marks. No current end-to-end learner or deployment evidence.

**Sydney package** · `C:/PTE/Daily-Packages/PTE_DAILY_DEVELOPMENT_2026-12-26.zip`
