# PTE Academy daily progress

[Architecture](ARCHITECTURE.md) · [Task checklist](TASK_CHECKLIST.md) · [AI improvement register](AI_IMPROVEMENTS.md)

## 19 December 2026 · Read-only project review

**Session outcome**  
Prepared the four Markdown documents specified by `AGENTS.md` in a separate `docs/` deliverable. The application checkout remains the source of evidence. The initial review kept the documentation outside the checkout to preserve the requested read-only boundary.

### Baseline

| Item | Observation |
|---|---|
| Scope | `C:\PTE` including the nested app `Pte` and sibling `AI-Tools`. Local session offset UTC+11. |
| Source revision | Nested project `main`, HEAD `81d61e2` dated 30 November 2026. The map includes subsequent local changes. |
| Existing state | 27 modified, one deleted and 142 untracked file entries in the nested repository with all untracked files expanded. The deleted tracked file was `src/admin/auth.js`. This state preceded the review. |
| Scope by file class | 322 files outside Git internals, dependency, build and cache groups. These include two environment files and the LanguageTool archive. Separate inventory counted 14,631 node_modules files, 8,468 Python environment files, 1,789 LanguageTool distribution files, 79 build files and two bytecode cache files. |
| Method | Read project instructions, history, manifests, active source, SQL and archived results. Traced literal imports and route definitions. Counted vendor/build contents without auditing their internals. Excluded environment contents and the archive from fingerprinting. |
| Evidence limits | No deployed schema, RLS policy export, infrastructure or production logs inspected. No build, lint, application tests, browser session, model request, benchmark run, email, reset, import, publication, database operation or student-mark change performed. |

### Work recorded today

| Item | Verified result | Remaining uncertainty |
|---|---|---|
| D01 · Architecture | Indexed 161 JS/JSX/MJS files, two first-party Python modules, three SQL files, 20 Express routes and three FastAPI endpoints. Mapped 20 question types and 16 React question views. | Which working-tree changes are deployed and which services are running |
| D02 · Checklist | Recorded four documentation tasks and 19 proposed follow-ups. All development tasks remain open. | Owner priorities and acceptance of proposed scope |
| D03 · AI register | Documented 14 review items. Compared the two stored 80-case reports by case ID and expected values. Calculated latency and token summaries from archived cases. | Teacher-verified accuracy, holdout performance, live speed and paid comparison |
| D04 · Daily record | Recorded scope, decisions, verification limits and next review sequence. | Future work awaits development instructions |

### Findings that affect the next decision

- **P0 · T01–T03.** Inspect effective database access and API spending controls. The local policy text is permissive. The supplied booking script cannot establish a reliable deployment contract. No claim is made about actual access on the hosted system.
- **P0 · T04.** Confirm the intended release manifest. Fifty-three distinct reachable JS/JSX modules were untracked. One CSS import differs in case. The web and API packages share analysis code.
- **P0 · T12, AI-05, AI-11, AI-13.** Keep experimental results separate. Latest archived local SST report `ce60bd56` recorded 57/80 degraded cases, 30/80 exact totals, 40/56 expected corrections supported, and no teacher-verified cases. These are historical measurements.
- **P1 · T07–T11.** Confirm who owns submission history, which speaking links should be active, and whether discussions should be shared. The browser stores several scoring results locally.
- **P2 · T17–T19.** Mock exams, weekly meeting integration and the teacher bank require product decisions. No features were implemented.

### Verification and handover

The four files are cross-linked. Documentation checks cover file presence, Markdown table structure, relative links, route and question coverage, task IDs and archived report arithmetic. The read-only comparison covers 319 non-environment, non-archive files using SHA-256 plus the nested repository status. These checks concern the review and its outputs. No application test is recorded as passed.

**Recommended next action**  
Start with an authorized read-only schema, function and policy export for T01, then reconcile the booking contract and confirm the release file set. AI work can start with the archived partial-response evidence and scoring fixtures. Wait for development instructions before changing the app. Seek explicit approval before a paid benchmark or a change to marks.

## 20 December 2026 · Project documentation established

The owner authorized documentation-only writes. The four Markdown files in `C:\PTE\Pte\docs` are now the working copies for future sessions. The 19 December review remains the technical baseline. No application milestone or new AI measurement is claimed for today.

- **Architecture** — Retained the original source map and added guidance for keeping it current.
- **Tasks** — Added recurring owner instruction D05. The 19 suggested development tasks remain open.
- **AI improvements** — Preserved the original measurements and added the milestone review rule. No benchmark was run.
- **Daily progress** — Recorded the new location, documentation-only scope and handover procedure.

## 20 December 2026 · SST development handover

**Request and scope**  
The owner requested a source package and technical report for ChatGPT. The session reviewed AGENTS.md and all four project documents, traced the working tree at HEAD 81d61e2 plus existing local changes, and prepared [SST_DEVELOPMENT_REPORT.md](SST_DEVELOPMENT_REPORT.md) and SST_DEVELOPMENT_PACKAGE.zip in the project docs folder. No external upload was requested or performed.

**Owner-defined priorities for the next development sessions**

1. **SST-01** — Redesign the result page and AI English Teacher CSS, with independent loading, failure and feedback states.
2. **SST-02** — Save authenticated student scores and learning performance in Supabase, with ownership checks, stable question IDs and repeat-safe submissions.
3. **SST-03** — Automatically assign personalised questions from recurring validated mistakes and weaknesses, then track learning outcomes separately from SST marks.

**Findings and verification**  
The ordinary score is calculated through the OpenAI practice route and stored in part in browser localStorage. The complete result and experimental teacher feedback remain in React state. The teacher shares the result stylesheet and offers a current-answer retry. There is no connected history-based question generator in the inspected code. The admin reference response uses a different local key. Verify the editor’s transcript and key-point mapping before implementing persistence.

The package review covered relative imports, the three local SQL scripts, authentication and scoring boundaries, source exclusions and file integrity. The archive retains original source paths, with media and credential values excluded. A pre-existing SelectMissingWord stylesheet case mismatch is documented. No source change, database access, paid request, build, application test, benchmark or student-mark update was performed. Architecture and AI baselines remain unchanged. All three development objectives remain open. The next recommended step is SST-01 using synthetic response fixtures.

## 20 December 2026 · Daily review after the SST handover

[Daily development report](DAILY_DEVELOPMENT_REPORT.md) · [Task checklist](TASK_CHECKLIST.md)

**Scope and change check.** Compared the 12:12 local handover with the current working tree at 81d61e2. All 319 non-document hashes matched. The four working documents and SST report matched the previous ZIP before this update. No application, database or student-mark changes occurred. The owner and ChatGPT retain implementation.

**Documentation and package.** Reviewed AGENTS.md, updated the architecture, checklist, AI register and this log, and added the daily report. The external PTE_DAILY_DEVELOPMENT_2026-12-20.zip includes complete relevant sources, SQL, Python services, test sources, four historical raw runs, three metric reports, synthetic comparison inputs, inventory and SHA-256 checksums. The earlier SST handover remains separate.

**Evidence.** Nine scoring suites registered 107 tests. The first run had four context failures when local services were unreachable from the sandbox. The context suite then passed 10/10 against the two local rule services. The other suites passed 97/97. All three saved metric reports reproduced exactly. Twelve controlled scoring probes showed punctuation, spelling and zero-score differences. No browser test, paid request, database operation or new model benchmark ran.

**Open work.** SST-01 is recommended first using fixture-based UI review. SST-02 explicitly includes mistakes alongside scores and performance. SST-03 depends on trusted individual history. Master Engine improvement and GPT comparison preparation continue within the existing scope. The paired comparison files cover 80 synthetic development cases. Actual GPT evaluation awaits separate approval and reviewed references. No development priority was marked complete.

## After every completed development milestone

1. Update the architecture map with verified changes to components, dependencies, interfaces and data flow.
2. Update owner-defined tasks with their evidence, acceptance results and remaining work. Keep proposals separate.
3. Review AI improvements, risks, measurement quality and costs. Preserve the date and provenance of earlier results.
4. Append a dated entry for the milestone here. Include the revision, scope, verification, unresolved items and next priorities. Explicitly identify areas that did not change.
5. Check links and task IDs across all four documents before reporting the milestone complete.

## Next working session

1. Read `AGENTS.md` and compare the working tree with this snapshot. Review the architecture map and any changed contracts.
2. Revisit verified and open checklist items. Carry forward any unverified work.
3. Review AI issues and evidence, keeping historical and new results separate.
4. Recommend the next priorities and wait for development instructions.

### Reusable entry

Copy this section under the next local date only when a session occurs.

- **Scope and revision** — Record branch, commit, affected modules and pre-existing changes.
- **Requested work and approvals** — State the task IDs, permitted actions and any spend or data boundaries.
- **Work performed** — Link updated documents or approved changes.
- **Verification** — Record environment, command or evidence, expected result, observed result and limits.
- **AI review** — Record dataset, model, split, review status, cost, safety flags and comparable metrics where relevant.
- **Open items and next priorities** — Identify dependencies, required decisions and the next recommended action.

## 21 December 2026 · Earlier scheduled review

**Scope.** Reviewed the project instructions, four working documents and [priorities in the daily report](DAILY_DEVELOPMENT_REPORT.md) on main at 81d61e2. All 239 comparable project files matched the 20 December ZIP before writing. The prior scan's broader 319-file hash list was unavailable. The tracked deletion of `src/admin/auth.js` was already recorded. Git's case variant for WriteFromDictation explains the corrected count of 52 reachable untracked modules.

**Completed.** Updated [architecture](ARCHITECTURE.md), [checklist](TASK_CHECKLIST.md), [AI evidence](AI_IMPROVEMENTS.md), this log and the daily report. Rechecked imports, route paths, SQL table coverage and the two Python modules. Traced the shared preview loading flag and the possible save-error path. Prepared an expanded source inventory, synthetic UI checks and paired material for the external daily package.

**Evidence.** Reproduced three saved metric reports from four available raw runs, one of which lacks a metrics file. Rechecked 80 synthetic development inputs and ran 16 pure scoring probes. Historical totals differed on 14 of 80 pairs and three additional pairs had different criteria at equal totals. The 107-test result belongs to 20 December. No live services, application tests, benchmark runs, source edits, student data, paid requests or mark changes in this earlier pass.

**Concurrent edit and scope.** AGENTS.md temporarily described parallel practice design and a deferred teacher interface. It then returned byte-for-byte to the original instructions. One new backup was excluded. The five scheduled priorities remain the reference for this snapshot. No application or AI service source differences were detected.

**Open.** Start SST-01 with synthetic result and teacher states. SST-02 needs verified storage and ownership. SST-03 requires trusted history. Continue Master scoring review. GPT results remain unavailable. Development awaits owner instructions.

## 21 December 2026 · Project-wide follow-up

**Final source comparison.** During the review, `Pte/src/student/practice/PracticeHome.jsx` changed externally at 13:39 Sydney time. The two files match after removing whitespace. Rendered spacing was not tested. The reviewed package includes the latest full file. Of 319 earlier non-document paths, 318 match byte for byte and this one differs. One additional backup was excluded.

[Daily development report](DAILY_DEVELOPMENT_REPORT.md) · [Bug register](BUG_REGISTER.md) · [Revised checklist](TASK_CHECKLIST.md)

- **Scope.** The owner prioritised SST and shared learning together. The current AGENTS.md has the original general rules. Retain the revised sequence in the checklist and defer the dedicated teacher redesign. The earlier entry records the initial pass.
- **Comparison.** Recovered the wider 20 December hash baseline. All 319 previous non-document paths matched at the start of follow-up, including both Python sources and the restored instructions. The only additional path in that scan was an excluded backup. The earlier same-day ZIP remains separate.
- **Verified.** Ran 107 scoring tests with 103 passes, plus 9/9 WFD. Four context failures repeated on the focused retry. Direct grammar examples gave 6/6 expected classifications. Seven mocked preview checks passed. Reproduced missing SST references and browser-store faults with synthetic data. Reviewed 63 warnings and zero lint errors across 161 files.
- **Documentation.** Updated the architecture, checklist, AI evidence, report and progress. Created the bug register. Added source, schema, test, comparison and reproducibility evidence to the reviewed handover. No development task closed.
- **Constraints.** No app edits, hosted database access, student records, mark changes, paid API requests or new model benchmarks. Browser, production permissions and full learning paths remain unverified.
- **Next.** Use an isolated SST result with a delayed preview, failed save and two synthetic learners. Confirm the trusted evidence boundary before enabling shared history or exercises.

## 21 December 2026 · Technical documentation edition

- Published the [technical atlas](technical/README.md), six Mermaid sources and six local SVG previews. Matched 20 Express and three FastAPI registrations, six RPC names and 344 import references. Updated the service catalogue, [dependency limits](technical/08-unverified.md), [bug register](BUG_REGISTER.md) and checklist.
- Corrected the admin AI base URL description. Recorded the separate ordinary and Master scoring flows, the planned shared adapters and the absence of verified SST history. No new AI evaluation or live database query.
- Compared the reviewed edition with current files. Only the student practice JSX and CSS changed among 226 source paths. These edits were external. The teacher bank is displayed first but remains disabled. Existing open findings remain open.
- Updated the active local daily package instructions and preserved the schedule. The next scheduled execution remains unverified. The Technical edition preserves the previous same-day ZIPs.

## 22 December 2026 · Sydney daily review

- **Scope.** Main 81d61e2 plus local changes. The 21 December Technical ZIP passed CRC and manifest checks. All 269 project paths matched before documentation updates, including 226 source files. The wider session comparison matched 322 non-document hashes. No additions, removals or renames since that edition. The older Git deletion of `src/admin/auth.js` remains. No implementation milestone closed.
- **Completed review.** Updated the [architecture](ARCHITECTURE.md), [checklist](TASK_CHECKLIST.md), [AI evidence](AI_IMPROVEMENTS.md), [report](DAILY_DEVELOPMENT_REPORT.md), [bug register](BUG_REGISTER.md) and [technical atlas](technical/README.md). Rebuilt 344 import references, checked 23 local routes and six RPC names and regenerated six SVGs offline. The package includes a fresh inventory and synthetic review material.
- **Evidence.** Eight synthetic submit cases showed missing scores can be marked scored, a valid zero survives and missing or failed saves diverge. SST-B08 opened. SST-B06 and LEARN-B02 remain open. Three saved metric summaries reproduced. Of 80 historical pairs, 17 changed criteria and 14 changed totals. No GPT results or teacher-reviewed references.
- **Pending.** Review malformed responses, score retention and independent save and preview recovery together with authenticated ownership and synthetic learner selection. Hosted schema and policies, local service reachability, rendered behaviour and full learner progression remain unverified. No application or service edits, live requests, records, marks or paid evaluations. Development awaits owner instruction.

## 23 December 2026 · Sydney daily review

- Compared the 22 December daily ZIP and session notes with the working tree. All 269 previous project paths remain. Twenty source files changed and four sources plus one WebP were added before review. The 230 sources include 82 untracked. Git still shows the older auth deletion. No development milestone accepted.
- Updated the [architecture](ARCHITECTURE.md), [owner checklist](TASK_CHECKLIST.md), [AI register](AI_IMPROVEMENTS.md), [bug register](BUG_REGISTER.md), [report](DAILY_DEVELOPMENT_REPORT.md) and [technical atlas](technical/README.md). Rebuilt six SVGs offline and matched 354 references, 23 HTTP registrations, six RPC names and 20 local bank names.
- Observed 141 passing isolated callbacks across nine scoring files. No service-dependent context run. Sixteen SST fixtures aligned both server totals. The two editors still included standalone dashes. Spelling substring deduction reproduced. Master withheld an assessment despite a diagnostic 12, and a separate preview mock retained a supported edit when the estimate was withheld. SST-B01 narrowed. AI-B02 added.
- Reproduced three historical metrics objects and prepared 80 synthetic pairs. No 1.5.0 benchmark, independent GPT output, teacher labels or deployment verification. No code, database, student data or marks changed by this review.
- Next, verify count and score validity, independent save and preview recovery, ownership and relevant exercises on the same synthetic histories. Hosted schema and policies, guest and retention decisions, service checks and browser acceptance remain outstanding. Development awaits owner instruction.

## 24 December 2026 · Sydney daily review

- The 23 December archive passed its saved SHA-256, CRC and 284 manifest checks. All 274 project paths remain. The homepage JSX and CSS changed, and Footer JSX and CSS were added. No eligible deletion or rename. The new large portrait and backups are excluded. The 232 sources include 84 untracked.
- Updated [architecture](ARCHITECTURE.md), [priorities](TASK_CHECKLIST.md), [AI evidence](AI_IMPROVEMENTS.md), [findings](BUG_REGISTER.md), [report](DAILY_DEVELOPMENT_REPORT.md) and [technical atlas](technical/README.md). Regenerated all six diagrams offline and checked 358 references, 23 HTTP registrations, six RPC clients and 20 local bank tables.
- In 15 isolated submission scenarios nine challenged success payloads reached scored save and preview requests. Both an above-maximum total and a total inconsistent with the criteria produced “Excellent”. A valid zero survived. Four of six fresh editor and shared count comparisons differed. No application code or record was written.
- Recomputed three historical metrics objects. Prepared 80 paired development cases. Thirty-nine had the same total in both runs but differed from the draft reference. No teacher labels or independent GPT results. Service-dependent cases, browser behaviour and deployed schema remain unverified.
- Keep SST-01 with SST-02 and SST-03. Verify ordinary score consistency, independent save recovery and learner-specific evidence using synthetic histories. The dedicated redesign remains deferred. No implementation accepted.

## 25 December 2026 · Sydney daily review

- Verified the 24 December baseline against its run note, CRC and all 286 manifest hashes. Of 276 project files, 275 matched before documentation changes. The homepage JSX changed and the carousel and visa guide each added JSX and CSS. No eligible removals or renames. The 236 sources include 88 untracked. No app, service or database changes by this review.
- Updated [architecture](ARCHITECTURE.md), [tasks](TASK_CHECKLIST.md), [AI evidence](AI_IMPROVEMENTS.md), [bug register](BUG_REGISTER.md), [report](DAILY_DEVELOPMENT_REPORT.md) and [technical atlas](technical/README.md). Matched 362 references, 23 HTTP registrations, six RPC clients and 20 bank names. Rebuilt six SVGs offline and checked their source hashes.
- Twelve synthetic recovery scenarios confirmed that an update exception followed by Submit repeated scoring for marks of zero and nine. Both left a pending and a scored item. A missing item allowed preview with no saved history. The controls omitted injected criteria from the stored summary. LEARN-B02 and LEARN-B04 remain open.
- Reproduced three historical metrics summaries. Of 56 draft edits, 30 matched both times, 12 once and 14 neither time. The prepared comparison covers 80 development inputs. No independent GPT output, teacher labels, live data, provider traffic or mark changes.
- Keep SST-01, SST-02 and SST-03 together. Validate one result, recover one save and admit supported evidence only once. Browser acceptance, hosted policies, service health and learner progression remain open. No development milestone accepted. Dedicated teacher redesign remains deferred.

## 26 December 2026 · Sydney daily review

- Verified the 25 December SHA-256 against session notes, CRC and all 291 manifest hashes. Of 280 project files, 278 matched initially. The homepage JSX and CSS changed. No eligible additions, removals or renames. The 236 sources include 88 untracked.
- Reviewed [architecture](ARCHITECTURE.md), [checklist](TASK_CHECKLIST.md), [AI evidence](AI_IMPROVEMENTS.md), [open findings](BUG_REGISTER.md) and [technical documents](technical/README.md). Rebuilt the 362-reference inventory and six previews offline. Checked 23 route registrations, six RPC names and 20 bank definitions. The public learning examples are static.
- In 12 in-memory cases a failed insert read followed by a successful write replaced an Essay and an SST seed. Failure on the update read left the new item pending while submitted state and preview continued. Both reproduced for zero and nine. No real data accessed.
- Three archived metric summaries reproduced. Of the later 30 exact draft totals, 12 had compensating criterion differences and two were gated zeros with different criteria. Prepared 80 pairs. No new inference or GPT results.
- Keep SST-01, SST-02 and SST-03 together. Require safe read recovery and a confirmed attempt before durable learning. Hosted policies, ownership, browser and local service checks remain open. No development accepted or code changed by the review. See [daily report](DAILY_DEVELOPMENT_REPORT.md).
