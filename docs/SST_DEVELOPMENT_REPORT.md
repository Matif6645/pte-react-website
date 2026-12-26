# SST development report

**PTE Academy · Summarize Spoken Text · 20 December 2026**  
Prepared for ChatGPT code review from the local working tree of `C:\PTE\Pte` and its sibling syntax service. Git HEAD was `81d61e2`. The working tree includes newer, uncommitted code. This is a source review and engineering plan. No application code, database object or mark was changed. No provider call, application test or benchmark was run.

[Architecture](ARCHITECTURE.md) · [Owner priorities](TASK_CHECKLIST.md) · [AI evidence](AI_IMPROVEMENTS.md) · [Progress](DAILY_PROGRESS.md) · [Project instructions](../AGENTS.md)

## The three decisions

| Owner priority | What exists | What the next milestone should deliver |
|---|---|---|
| SST-01 · Redesign results and teacher CSS | Two panels share selectors. The teacher adds inline styling and runs only through a local development preview. | A clear primary practice score, accessible feedback and a distinct optional teacher panel with independent loading and error states. Preserve scoring behavior. |
| SST-02 · Save scores and performance in Supabase | Supabase supplies questions, audio and login. The SST answer and a score summary stay in this browser. The complete analysis exists only in component state. | A verified student identity, a server-owned attempt record, durable results and a student-only history. Capture the evidence needed for learning without changing past marks. |
| SST-03 · Generate personalised practice | The teacher turns an existing supported correction into a blank for the current answer. No historical weakness model, generation route or persisted exercise loop was found. | Automatically assign a new exercise from repeated, validated evidence. Record the response and adapt the next selection separately from SST marks. |

**Recommendation.** Start the interface work with synthetic fixtures. Establish a stable question ID and authenticated, repeat-safe storage before personalisation. Keep the saved practice score independent of the experimental Master Engine and any later practice exercises.

### How to navigate the ZIP

The archive preserves `Pte/` and `AI-Tools/syntax-service/` as siblings. Paths in this report start at `Pte/` unless stated otherwise. The files under `Pte/src/` include the browser and Express import trees, shared utilities, CSS, scoring tests and synthetic benchmark definitions. The root inventory gives exact paths and file hashes. The export intentionally omits media, installed dependencies, runtime configuration, database contents and build output. It is for source review. It will not build unmodified without the omitted assets.

## 1. From question to feedback

```mermaid
flowchart TD
    A[Public or student SST route] --> B[Question store and listening mapper]
    B --> C[Audio and typed answer]
    C --> D[Browser pending submission]
    D --> E[POST /api/score-listening]
    E --> F[OpenAI JSON and JavaScript rubric]
    F --> G[Full result in React state]
    G --> H[Browser score summary]
    G --> I[AiEvaluationResultSST]
    H -. local development only .-> J[POST /api/score-sst-preview]
    J --> K[Local Master Engine]
    K --> L[Supported corrections in teacher state]
    L --> M[AIEnglishTeacher and correction retry]
```

### Question delivery

1. `src/App.jsx:270–321,354–398` resolves `/practice/listening/listening-sst` and `/student/practice/listening/listening-sst`. Only the second path requires the student role. Both render `SummarizeSpokenText` through the shared practice interface.
2. `src/components/listening/SummarizeSpokenText.jsx:73–101` requests `getMergedQuestions("listening-sst", [])`. `src/admin/questionStore.js:253–256,390–493` reads `public.listening_summarize_spoken_text`, folds JSON payload fields into the mapped question and overlays typed columns. `src/admin/practiceQuestions.js` delegates to `questionMappers/listeningQuestions.js:109–131`.
3. `questionMappers/questionHelpers.js:10–25,151–181` constructs a display ID of the form `admin-<id>` and supplies audio and transcript properties. The database key is a bigint. Retain a separate raw ID for persistence. The component hides rows lacking either a usable audio URL or transcript. HTTP(S) audio plays directly. Other values are treated as object paths in `pte-audio` with a 3,600-second signed URL.
4. `PracticeShared.jsx` supplies navigation, reset and submission controls. The client tracks typed text, submitted flags, results, errors and teacher state by question ID. The word counter splits trimmed text on whitespace. An answer outside the target band can still be submitted. Empty, already-submitted or busy attempts are blocked.

### Ordinary scoring

5. `SummarizeSpokenText.jsx:272–325` calls `addSubmission` first. `src/admin/aiScore.js:1–25` posts JSON to `http://localhost:3001/api/score-listening`. It sends `type`, `question`, `correctAnswer` containing the lecture transcript, and the trimmed `studentAnswer`. It sends no Supabase bearer token, user ID, database question ID or idempotency key.
6. `src/server/index.js:105–215` validates the answer and SST transcript, chooses `SST_PROMPT`, requests JSON from `gpt-4o-mini` at temperature zero, parses the response and calls `getSstResult`. The server appends `tokenUsage`. Essay shares this route. Ordinary SST does not call the Master Engine. This endpoint can incur a charge when configured.
7. `src/server/sstPrompt.js:489–675` validates integer criterion ranges and calculates form and the final total. Content is worth 4 points. Grammar, vocabulary, spelling and form are worth 2 each. Form earns 2 for 50–70 words, 1 for 40–49 or 71–100, and 0 otherwise. Zero content or form clears all displayed criteria and the total. The project labels the result an unofficial practice score out of 12.
8. The client sets `results[q.id]`, updates the pending browser entry and marks the question submitted. `AiEvaluationResultSST.jsx:242–417` displays overall score, word count, criterion bars, feedback, mistakes, covered and missing points, suggestions and language analysis. `scoreNote` is shown. The display has no durable result fetch after reload.

### Optional teacher analysis

9. After the ordinary score is stored, `SummarizeSpokenText.jsx:329–394` checks the Vite development flag and loopback hostname. It calls `scoreSSTPreview` with the same trimmed answer, transcript and up to 30 key points. The preview call has a 180-second client timeout. Its loading and error states are separate, but the parent `aiLoading` flag remains set until both calls finish. This can leave an “evaluating” message and disabled controls alongside an already-rendered score.
10. `src/server/ai/scoring/sstPreviewRoute.js:33–194` registers `POST /api/score-sst-preview` only when `PTE_ENABLE_SST_PREVIEW=1` and the server is outside production. It checks the connection and any supplied origin, rejects invalid or concurrent requests and invokes `evaluateMasterSST` in local mode. The route checks safety flags before returning a subset of the analysis. The client independently checks the response flags. A missing or busy preview leaves the primary result in place.
11. `AIEnglishTeacher.jsx:87–275` rechecks the exact spans against the answer snapshot and groups supported edits under grammar, spelling, vocabulary and punctuation. It reports uncertainty counts separately. `CorrectionPractice` masks the selected span, displays up to 70 surrounding characters on either side and compares the trimmed retry with the exact correction. Its retry state is temporary.

**Cost boundary.** The preview endpoint uses local engines. Clicking Submit in the normal SST screen still reaches the paid practice path first. For interface work, use synthetic fixtures and stub both endpoints. Avoid live submissions, model calls and real student responses.

## 2. What survives a refresh

| Data | Current location | Consequence |
|---|---|---|
| Question, audio path and transcript | Supabase question bank plus audio objects or URL | Shared content is separate from learner history. |
| Pending submission | `src/admin/submissonStore.js:3–29`, localStorage key `pte_sst_submissions` | One list for the browser origin, shared by multiple activity types. New entries use `Date.now()`, an ISO creation time, `pending` status, blank score and feedback. No verified owner. |
| Submitted SST response | Same local list | Includes type, display question ID, title, difficulty, category, prompt, answer text and word count. Success adds `ai-scored`, total score, feedback, mistakes and update time. |
| Complete feedback | `results[q.id]` in React | Criteria, maximum, score note, covered/missing ideas, structured corrections, suggestions and token usage are not saved by the SST update. The component does not reconstruct previous results from localStorage. |
| Teacher response and retries | `teacherResults[q.id]` and child component state | Reset clears visible state. Neither teacher results nor exercise progress are saved to Supabase. Reset does not remove earlier local entries. |
| Admin reference response | `AdminDashboard.jsx:166–169,348–353,946–959` uses a second local key, `pte_sst_ai_<questionId>` | The admin’s ideal summary is browser-specific. The scoring call receives the transcript, not this locally stored ideal summary. |
| Reading attempts | `src/components/Reading/FillInTheBlanksDropdown.jsx:455–481` writes user, question and score fields to `pte_reading_attempts` | Useful precedent for user-scoped history. No matching SST writer or local definition for this reading table was found. |

**Failure modes.** A scoring error after the local insert can leave a pending entry. A retry can create another entry. A storage exception can prevent submission or leave a rendered result without a saved update. A shared device can hold entries from more than one learner. Do not attach this browser list to whichever account signs in next. Preserve existing marks and require a separate, verifiable ownership process for any historical import.

## 3. Identity and data authority

- `src/admin/supabaseClient.js` reads public client configuration through environment variables. No environment values are supplied. `src/student/StudentSignup.jsx` calls `studentAuth.js` and the email code routes. `src/server/emailOtp.js:154–159` creates the user with `full_name` metadata. The client then signs in with Supabase Auth.
- `src/admin/AdminLogin.jsx` and `src/App.jsx:132–190,232–255,346–350` resolve the current user and `user_roles.user_id`. A successful query with no role defaults to student. Failure to verify a role does not grant the protected page. `StudentDashboard.jsx` coordinates practice, subscriptions and classes. A display name or the sidebar’s “Student” label is not an identity key.
- The current SST endpoint accepts client-supplied reference material. A protected React page alone cannot establish ownership or prevent a caller from supplying different content. `src/server/listeningAI/listeningRoutes.js:232–320` illustrates verification of a Supabase session and database lookup for Write From Dictation only. `src/server/ai/middleware/requireAdmin.js` checks the admin role for `/api/ai/*`. Neither check currently protects ordinary SST scoring.
- For saved attempts, derive ownership from a server-verified Supabase user ID. Accept the stable question ID and answer, fetch the canonical question and version server-side and compute the score there. Never accept an authoritative score, owner ID or trusted transcript from the browser. Decide whether guests get a limited unsaved mode or a sign-in prompt before any charge.

## 4. Error and score contracts

### Ordinary practice feedback

The prompt requires `languageAnalysis.grammar`, `.vocabulary` and `.spelling`. Each section contains `errors` and `suggestions`. The following is a synthetic fragment for the phrase “The results shows progres.” It illustrates structure only.

```json
{
  "languageAnalysis": {
    "grammar": {
      "errors": [{"original": "shows", "correction": "show"}],
      "suggestions": ["Use a plural verb with results."]
    },
    "vocabulary": {"errors": [], "suggestions": []},
    "spelling": {
      "errors": [{"original": "progres", "correction": "progress"}],
      "suggestions": ["Check the final double s."]
    }
  }
}
```

`getLanguageErrors` keeps nonempty string pairs whose original appears in the answer. Suggestions are strings. The prompt does not require locations, confidence or rule IDs. The substring check alone cannot identify which occurrence was wrong. The free-text `mistakes` list is separate. Do not count the same correction twice by combining these lists.

`getSpellingScore` requires the spelling error array and derives the mark from distinct lowercased originals after filtering unchanged and case-only pairs. Zero distinct errors yields 2, one yields 1 and two or more yield 0. This can differ from the model’s proposed mark. Grammar comes from the validated criterion. Keep a versioned snapshot of the actual returned criteria.

### Teacher preview

The preview exposes `supportedCorrections` with a different shape. A synthetic item for the same trimmed phrase follows.

```json
{
  "original": "shows",
  "correction": "show",
  "offset": 12,
  "endOffset": 17,
  "category": "grammar",
  "explanation": "The plural subject results takes show.",
  "confidence": "high"
}
```

Offsets are JavaScript string indices with an exclusive end. Preserve the exact trimmed answer version and check `answer.slice(offset, endOffset) === original`. Repeated words and non-BMP characters need explicit fixtures. The preview includes a review status, version, engine health, uncertain count, optional experimental score and flags asserting no paid request, no original-score effect and no production eligibility. An unavailable correction is not proof of error-free English.

**Recommended evidence model.** Keep each feedback source, engine and rubric version, category, validated rule or skill, confidence, review status and attempt identifier. Store span and text only when allowed by the retention design. Deduplicate by attempt, span and correction. Do not infer persistent weaknesses from uncertain edits, absent spans, one low score or missing engine output.

## 5. Master Engine and question generation

The admin scoring lab and optional teacher preview share `src/server/ai/scoring/masterEngine.js` v1.4.0. The lab calls `/api/ai/scoring/evaluate` through `aiRoutes.js`, `controller.js` and `agents/scoringAgent.js`. The preview imports the engine directly. The lab’s cloud and full modes require explicit paid-use permission. No such mode was run.

| Stage | Code under `src/server/ai/` | Role and constraint |
|---|---|---|
| Local mode | `scoring/sst/nlpEvaluator.js`, `syntaxErrorDetector.js`, `sst/qwenEvaluator.js` and `sst/qwenResponseDecoder.js` | Shared NLP and LanguageTool, spaCy syntax service and Ollama/Qwen. Local service availability was not tested. |
| Cloud and full modes | `scoring/sst/gptEvaluator.js` and `models/ollama.js` | Cloud combines NLP, spaCy and GPT. Full adds Qwen. GPT uses the SST prompt. Neither is an independent GPT-only comparison. |
| Normalize | `scoring/errorValidator.js` and `confidenceEngine.js` | Merge evidence, compare spans, flag category and correction conflicts and assess agreement. Some syntax evidence can include a grammar subtype and rules. |
| Validate | `contextValidator.js`, `combinedContext.js`, `contrastiveGrammar.js`, `contrastiveSyntax.js`, `spellingVerifier.js` and `contextualAI.js` in scoring | Classify supported, uncertain and rejected edits. `engineRecovery.js` handles unavailable or incomplete analysis. Only supported, aligned, non-penalising edits reach the teacher. |
| Resolve | `scoring/scoreResolver.js` and `scoring/sst/sstRubric.js` | Agreement yields a criterion, a single valid model is provisional and disagreements require review. The Master word counter differs from the practice counter. Never substitute its experimental total for the practice score. |
| Review | `scoring/tests/` and `scoring/benchmarks/` | Unit test sources and synthetic benchmark definitions are included. Existing report files and their response payloads are excluded. |

The sibling Python service uses FastAPI, spaCy and `en_core_web_sm`. The JS defaults point to LanguageTool on 8081, the syntax service on 8082 and Ollama on 11434. External services, model weights and virtual environments are excluded. The student scoring client hard-codes localhost port 3001. Move service selection to deployment configuration during approved implementation.

**Prior evidence.** The [AI register](AI_IMPROVEMENTS.md) describes a saved 80-case synthetic SST run with 57 degraded cases, 30 exact totals and zero teacher-verified references. Supported vocabulary edits matched 0 of 8 expected edits. This is a warning against treating the absence of suggestions as mastery. These historical measurements do not establish real student scoring accuracy.

**Generation status.** `src/server/ai/controller.js:61–72` declares disabled question and tutor agents. `src/student/practice/PracticeHome.jsx:207–222` disables the teacher bank. CorrectionPractice renders a deterministic retry from one supported span. General answer analysis also produces recommendations, but no active SST service was found that aggregates a learner’s history, generates a fresh question, schedules it and records the outcome. The synthetic benchmark generator creates test cases, not student assignments.

## 6. Supabase contract and gaps

### Evidence in the checkout

| Object | What the supplied files establish |
|---|---|
| `supabase/setup_all_tables.sql:198–212` | `listening_summarize_spoken_text` holds bigint ID, type, title, difficulty, category, time, question text, audio URL, transcript, correct answer, JSON payload and timestamps. It is a question bank. The file covers 20 question types. |
| `supabase/schema.sql` and `supabase/lesson_booking.sql` | Other question definitions and booking-related DDL. These are the only additional SQL files found. No separate migrations directory or complete deployed schema export was present. |
| `user_roles`, `pte_reading_attempts`, `pte_question_discussions`, `listening_category_statistics` and `pte-audio` | Used in source. The three SQL scripts do not supply all required tables, functions or storage policies. No dedicated student profile definition was found. Supabase Auth metadata is the visible profile source. |
| SST history and exercises | No local definition or connected writer/reader found for per-user SST attempts, criteria history, correction events, mastery, assignments or exercise responses. No live database was queried. |

**Verify permissions before migration.** `setup_all_tables.sql:378–388` and `schema.sql:294–296` describe broad reads and unconditional writes for anonymous and authenticated roles under admin labels. These definitions need review. They do not establish effective hosted permissions. Verify grants, row-level security (RLS), user-role management, function execution rights, transcript exposure and bucket access from an authorized schema-only export. Do not apply the supplied setup scripts as a migration plan.

**Verify the reference path before enabling durable scoring.** The admin save object in `src/admin/AdminDashboard.jsx:304–353` has a passage but no explicit transcript or key points. It clears the SST correct answer. `questionStore.js:500–529,639–651` builds a replacement payload and maps missing typed strings to empty values. The listening helpers can fall back to a passage. The SST mapper does not explicitly carry `keyPoints` or `key_points` through to the preview. An admin edit could lose the intended transcript or point set. Test a full create, edit, reload and score cycle with synthetic rows before depending on the field. Do not reconstruct an official reference from a browser-only ideal answer.

### Proposed data design for SST-02 and SST-03

Names below are candidates for review against the deployed schema. No SQL has been applied. Reuse compatible existing objects if present.

| Proposed object | Minimum data and constraints | Ownership and exposure |
|---|---|---|
| `sst_attempts` | UUID, authenticated user, bank ID and revision, client request ID, answer or retention-safe reference, status, timestamps, word count, five criteria, total/max, feedback snapshot, prompt/rubric/model versions. Unique user + request ID. Allow a null score while pending. | Trusted server creates and finalises. Owner reads own safe results. No browser writes to verified marks. Preserve completed scores and separately version any future review. |
| `sst_error_events` | Attempt FK, evidence source, category, optional rule, offset pair, confidence, decision and deduplication key. Keep original/corrected text only when policy allows. | Inherit owner through attempt. Separate provisional from supported evidence. No double counting between provider and teacher. |
| `student_skill_progress` | Start with an owner-filtered view over distinct attempts, errors and exercise results. Show opportunities, repeated issues, successful retries, recency and sample size. | Rebuildable from events. Enforce base-table ownership through the view or service. No client-supplied mastery totals. |
| `personalised_questions` | Owner, skill, source evidence IDs, difficulty, prompt, template/generator version, assignment status, due time, content fingerprint and validation status. Keep answer key in restricted storage. | Only the assigned learner sees published prompts. Server validates drafts and checks answers. Keep private exercises separate from shared exam questions. |
| `personalised_question_attempts` | Assignment FK, request ID, response, correctness, hint use and timestamp. Unique assignment + request ID. | Verify assignment ownership. Recompute skill progress after a checked response. Preserve original SST score. |

Use `auth.users.id` as the stable owner identity. Deny anonymous access to personal history. For student reads, enforce direct ownership or an ownership check through the parent record. Prevent cross-student access through joins, views and functions as well as direct reads. Allow staff access only under an explicit policy. Privileged server clients require their own ownership checks. Keep answer keys out of student-selectable columns and responses. Define consent, retention, deletion and logging rules before retaining full text.

### Proposed API sequence

1. **Submit** through a proposed `POST /api/sst/attempts` with the signed-in session, a client-generated request ID, stable bank ID and answer. Validate identity, length, access and reference revision before any provider call. Reserve the attempt once. Reject reuse of a request ID with different content.
2. **Score and finalise** using the existing practice rubric behind a shared service. Persist the server-derived result and validated evidence atomically after scoring. Handle failures with pending, failed and completed states. On a timeout, check the existing attempt before retrying. If a provider may already have charged, reconcile instead of blindly reissuing. Keep Essay compatibility on the shared legacy route.
3. **Fetch history** through scoped reads such as `GET /api/sst/attempts`, `GET /api/sst/attempts/:id` and `GET /api/sst/progress`. Restore results after refresh. Show criteria trends, sample size and recurring categories on the student dashboard. Distinguish a failed save from a failed score. Use the verified account at request time and clear stale learner state on sign-out.
4. **Assign automatically** after a completed attempt or checked exercise. A private worker selects a recurring weakness and produces one validated assignment. Give each event an idempotent assignment key. Use a reliable server-side evidence source. The current teacher preview is development-only, so production generation must not depend on it.
5. **Practise and adapt** through candidate endpoints `GET /api/sst/practice/next` and `POST /api/sst/practice/:id/attempts`. Validate ownership and evaluate against a private answer key. Update skill evidence and choose a follow-up without changing the SST mark.

**Example learning loop, proposed.** Two distinct recent attempts show verified subject–verb agreement issues. Select an approved template and generate “The two charts ___ a steady increase” with choices “show” and “shows”. Check the answer server-side and explain agreement with the plural subject. Schedule a fresh sentence later and distinguish first-try accuracy from a hinted retry. This threshold is a starting hypothesis. Avoid counting repeated edits in one answer as independent evidence. Use a neutral review activity for sparse or uncertain history. Start with vetted templates, then consider model-generated drafts under separate cost and quality approval. Never silently send raw student answers to a generation provider.

## 7. Recommended implementation and acceptance checks

### SST-01 · Result and teacher redesign

- Start in `src/components/listening/SummarizeSpokenText.jsx`, `AiEvaluationResultSST.jsx`, `AiEvaluationResultSST.css` and `AIEnglishTeacher.jsx`. Both panels import the same stylesheet. The result uses `.pte-ai-result` and embeds `.pte-sst-language`. The teacher reuses the language grid, cards, tables and suggestions. Its inputs, explanation, container and status include inline styles. The punctuation card reuses the grammar modifier.
- Preserve one primary practice score and criterion breakdown. Group covered and missing ideas beside actionable feedback. Keep the teacher visually separate and label it experimental. Avoid showing the same edit twice as two mistakes. Retain original feedback when teacher analysis is unavailable. Use a teacher-specific class scope, shared tokens and independent loading state.
- Inspect `PracticeShared.jsx` and its CSS, `shared/PracticeTheme.css`, dashboard layout, imported Reading multiple-choice CSS and `ListeningMcqMultiple.css`. The SST form uses `sst_label`, `sst_textarea`, `sst_word_count`, `sst_submit_ok` and `sst_error` without matching explicit class rules found in the inspected stylesheets. Existing result breakpoints are 900/580 px and language grid breakpoints are 1,000/700 px.
- **Acceptance** — Use mocked zero, partial and full scores, missing lists, repeated edits, long strings, empty corrections, degraded/disabled teacher and slow responses. Verify mobile and desktop widths, keyboard and focus order, visible non-colour status, progress labels and reduced motion. Switching questions or resetting must not display another attempt’s feedback. Compare score payloads before and after the visual change.

### SST-02 · Verified history and performance

- Confirm hosted schema and policy evidence, guest rules, transcript/version mapping, retention and staff access. Add the smallest reviewed migration set in an isolated environment. Implement verified submission and durable result retrieval before dashboard aggregates.
- **Acceptance** — Use synthetic students A and B, a guest and authorized staff. A refresh and a second device restore only the correct learner’s history. A cannot read or write B’s data. Direct score tampering fails. Repeated requests do not duplicate attempts, charges or evidence. A failed provider call stays distinguishable from a legitimate zero. Past browser scores remain untouched.

### SST-03 · Personalised questions

- Define the skill taxonomy and what qualifies as supported evidence. Add a deterministic selector and reviewed template bank before enabling optional generation. Validate answerability, uniqueness, explanation and difficulty. Keep answer keys private and support reporting a bad question.
- **Acceptance** — Synthetic learners with different histories receive different, relevant activities. Duplicate requests do not issue repeated assignments. Uncertain edits do not become weaknesses. Retrying records an outcome, changes the next selection when justified and leaves original SST marks untouched. Reject malformed or ambiguous drafts.

## 8. Handover for the next ChatGPT session

Read `Pte/AGENTS.md` and the four project documents first. Start with SST-01 using fixture data and review the proposed UI before implementation. Preserve the current practice result contract, the non-penalising preview boundary and the separate owner priorities. Treat API names and database designs in this report as proposals. A schema-only export, live policy verification, visual testing and teacher-reviewed evaluation are still outstanding. Do not infer implementation approval from this package.
