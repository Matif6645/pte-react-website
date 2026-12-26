# PTE Academy architecture

**PTE TEST SCORES · Local review · 26 December 2026**

[Six diagrams and previews](technical/README.md) · [API and service register](technical/07-services.md) · [Unverified dependencies](technical/08-unverified.md)

**26 December 2026 · Sydney · main 81d61e2 plus working changes**

Of 236 source files, only the homepage JSX and CSS changed since 25 December. No service, SQL or exercise implementation changed. The public root now renders `pages/homepage/PTEHomepage.jsx`. Existing login, signup and four skill routes remain. The SST and Essay prompts, SST rubric, SWT editor and lab share `utils/wordCount.js`. The SST and Essay editors retain separate counters. The role checks, dashboards, 16 practice cases, Auth, signed audio, mock placeholder, online classes and disabled teacher bank are unchanged. The 20 local bank tables and six RPC clients do not establish deployed permissions.

**Learning examples and actual history.** `pages/homepage/PTEHomepage.jsx:26–69,131–211` renders the three fixed steps at `#courses`. The sample correction changes “discuss” to “discusses”. `PTEHomepage.css:326–539` styles the cards, small screens and reduced motion. No assessment, history query or adaptive assignment feeds these examples. See [system map](technical/01-system.md).

**History read failures, 26 December.** `admin/submissonStore.js:3–43` returns an empty list after a read or parse exception. On insert this can replace earlier items if the next write succeeds. During an update the empty list instead yields null. The SST page still sets submitted and requests the optional preview. Both paths reproduced with an injected store. An unreadable history cannot safely drive learner selection. Treat confirmed history, an empty history and an unavailable history separately.

**Public practice coverage.** The root delegates `#practice` to `PTEModuleCarousel.jsx` and `#visa` to `PTEVisaRequirements.jsx`. Both import their own CSS. The carousel sends a skill ID to the existing navigation handler. Its 22 informational rows correspond to seven Speaking, two Writing, five Reading and eight Listening descriptions. Only Read Aloud has a dedicated Speaking view. Four other speaking types have bank mappings. Summarize Group Discussion and Respond to a Situation have no corresponding bank type or practice view here. The visa table and mobile cards share local constants. External links are informational. Browser interactions and the accuracy of external content were not checked.

**SST recovery, 25 December.** In isolated calls through the handler and browser store functions, an update exception kept the result in state and enabled another Submit. Taking that action called ordinary scoring again and left the first synthetic item pending. When a pending item disappeared before update, the handler still requested preview and set submitted. Both paths reproduced for zero and nine. A history reader cannot infer a completed, uniquely scored attempt from these UI flags. See [learning flow](technical/06-learning.md).

**Public navigation.** Only the homepage imports the footer. The public footer links four skills, practice and pricing sections, signup and login. Mock Exams and Online Classes point to login. The contact anchor reaches the footer, where Contact Us, Privacy and Terms are disabled text. The component supports compact and role-specific modes. Neither dashboard mounts it. The mock preview branch in the homepage function has no visible trigger after removal of the original navigation. No new service or entitlement follows from these links.

**SST result boundary.** In the ordinary path `admin/aiScore.js:18–24` can return an empty object for invalid JSON on HTTP 200. `components/listening/SummarizeSpokenText.jsx:302–325` hands it to React and requests a scored update before optional Master feedback. A null save and a thrown save lead to different submission states. In isolation the result helpers accepted 13/12 and a 12/12 total with criteria summing to nine. Both yielded “Excellent”. The handler requested a scored update for each. The server calculation at `server/sstPrompt.js:565–577,631–652` defines the sum and zero gates. These inputs were injected at the client. See the [updated flow](technical/06-learning.md) and [isolated evidence](BUG_REGISTER.md). For design review, separate a validated primary result, the outcome of saving it and advisory feedback. A valid zero remains a result. Unsupported or missing evidence cannot justify a learner weakness.

[Task checklist](TASK_CHECKLIST.md) · [AI improvement register](AI_IMPROVEMENTS.md) · [Daily review](DAILY_PROGRESS.md)

This map describes local code. A route, policy or table in this document is evidence of an implementation or expectation in source. Live permissions, data, model availability, deployment and successful requests remain unverified. Paths start at `src/` unless labelled otherwise.

**Milestone updates** — After each completed development milestone, revise affected components, routes, data flows and dependencies using verified evidence. Record the review date and any unchanged areas in [daily progress](DAILY_PROGRESS.md).

## Working tree and dated comparisons

**Earlier source comparison, superseded above.** During the review, `Pte/src/student/practice/PracticeHome.jsx` changed externally at 13:39 Sydney time. The two files match after removing whitespace. Rendered spacing was not tested. The reviewed package includes the latest full file. Of 319 earlier non-document paths, 318 match byte for byte and this one differs. One additional backup was excluded.

[Daily development report](DAILY_DEVELOPMENT_REPORT.md) · [Bug register](BUG_REGISTER.md) · [SST technical handover](SST_DEVELOPMENT_REPORT.md)

### SST and shared student learning

The first two columns describe the working tree. The last column records constraints and proposed changes.

| Boundary | Current path | Constraint for shared learning |
|---|---|---|
| Reference | Admin form → questionStore → Supabase bank → practiceQuestions → listeningQuestions → SummarizeSpokenText | Mapper prefixes IDs. The page filters out audioPath-only rows. Key points can disappear. Preserve original bank identity, reference version and explicit missing-data state. See SST-B03–07. |
| Ordinary attempt | React creates a pending localStorage item → scoreListening → Express /api/score-listening → SST prompt and postprocessing → score, feedback and mistakes in browser | Supabase sign-in alone does not assign this item an owner. The client does not persist the whole result. Equal time IDs collide. Separate pending, evaluated, saved and failed states. |
| Advisory feedback | Optional development preview → injected or local Master evaluator → supported spans → AIEnglishTeacher | Three current route probes verified an estimate, withholding and flag rejection. Help must remain optional. The page still shares a busy state. Keep uncertain edits separate from confirmed evidence. |
| Practice | A correction can be retried from the current answer. Reading dropdown writes to a separate attempt model. | No common assignment, retry or progress ledger found. A retry is practice evidence and cannot replace an assessment mark. |

**Proposed boundaries for review only**

1. Resolve an authenticated owner and canonical question version on the server. Deduplicate using a stable attempt identifier and retain the original five criteria, rubric version and result. Work in memory until ownership and deployed policy evidence are available.
2. Associate each observation with its attempt, category, source, confidence, disposition and supporting answer span or content point. Distinguish missing checks, correct performance and uncertain observations. Retain module-specific references.
3. Select exercises from reviewed evidence. Record assignment, response, outcome and later unseen retry separately. Aggregate by owner, skill and evidence category. Reuse this flow for Essay and SWT only after synthetic SST checks. Preserve the current experimental interface for future cross-module feedback.
4. Verify with strong, mixed and struggling synthetic learners and a guest. Reject duplicate saves, wrong-owner access and stale previews. Test failure recovery before any live rollout.

The [bug register](BUG_REGISTER.md) connects these checks to the store, bank, scoring functions and route. No database object in this proposal was created.

On 21 December all 239 project entries in the 20 December daily ZIP matched the files before that documentation update. The earlier 319-file figure refers to a different, wider scan. The following counts were rechecked on 26 December against the local tree, including untracked files.

| Boundary | Current evidence | Consequence |
|---|---|---|
| React and Express | The literal import graph reaches 101 web and 61 API modules, including 20 shared. The 20 Express paths and three FastAPI paths remain present. | The web and server still need the shared utilities. Service reachability was not tested. |
| Questions and navigation | All 20 question tables in setup SQL appear in the store. The map below retains five Reading, two Writing, eight Listening and one Speaking practice views. | The other four speaking types still lack corresponding practice views. |
| Identity, dashboards and storage | Student and admin role checks, audio signing, browser submissions, class booking and placeholder mock exams remain in the paths below. | The three SQL scripts cannot establish hosted permissions, private SST history or booking RPC behavior. |
| SST-01 | `SummarizeSpokenText.jsx:309–392,471–474,588–605` can show the ordinary result while the page still says “Scoring...”. `admin/aiScore.js:93–96` sets a 180,000 ms preview abort timer. | The component-wide loading flag outlives scoring. Separate teacher status and stale-response checks should cover navigation as well as preview errors. |
| SST-02 | The browser creates a pending submission before the request. An exception in `submissonStore.js` after the score arrives can reach the same error handler as a scoring failure. A missing row returns null. | An explicit retry repeated the mock scoring call. Require recovery of the existing result under one stable attempt ID. Keep save state distinct from the score. |
| SST-03 and Master | The preview checks supported spans and safety flags before the teacher checks offsets against the answer. The current cloze retry has no durable mastery link. | Keep optional advice separate from performance history. No live inference, assignment or mark change was checked. |

**Case-sensitive paths.** Git lists `components/listening/WritefromDictation.jsx`. The working file and lazy import use `WriteFromDictation.jsx`. After matching that variant, 57 reachable modules are untracked. The working path already appeared in yesterday's archive. The separate `SelectMissingWord.css` import still differs from `SelectMissingWord.CSS` on disk.

## What matters for the next decision

1. **Before SST-02, check the database contract.** The supplied scripts grant broad access under policies labelled “Admin”. The booking script has syntax and column errors. Six client RPCs have no matching local definition. Obtain a read-only schema and policy export before treating any SQL file as deployable.
2. **Keep the two SST results separate.** Normal Summarize Spoken Text (SST) uses OpenAI and browser storage. The Master Engine supplies experimental feedback for a development preview and an admin lab. Opening the local student preview through normal submission still calls the paid scoring path first.
3. **Distinguish the working tree from a release.** The app has 16 question views for 20 store types. Fifty-five distinct JS/JSX modules reachable from the app or server were untracked during the scan. A checkout of the last commit cannot reproduce this exact version.

## System map

```mermaid
flowchart TD
  B[BrowserRouter and IconProvider] --> A[App and role checks]
  A --> P[Public practice]
  A --> S[Student dashboard]
  A --> D[Admin dashboard]
  P --> Q[Practice pages and shared controls]
  S --> Q
  S --> L[Subscriptions and classes]
  D --> C[Question editor and lesson management]
  D --> H[AI Management]
  Q --> DS[Supabase tables, RPCs and audio storage]
  L --> DS
  C --> DS
  A --> AU[Supabase Auth and user_roles]
  A --> O[Express signup and email OTP]
  O --> AU
  Q --> LS[Browser submission store]
  D --> LS
  Q --> G[Practice text and speech scoring]
  G --> GPT[OpenAI]
  Q --> W[Authenticated dictation evaluator]
  W --> DS
  Q -. development SST .-> V[Local preview]
  V --> M[Master Engine]
  H --> R[Admin API and role middleware]
  R --> M
  R --> I[Icon design and publishing]
  I --> DS
  I --> X[Iconify and Ollama]
  M --> N[Shared NLP and LanguageTool]
  M --> Y[FastAPI and spaCy]
  M --> Z[Ollama and Qwen]
  M -. approved cloud or full .-> GPT
```

The browser talks directly to Supabase as well as to Express. Express is not a universal gate for database operations. The distinction matters for role enforcement, student privacy and testing.

## Runtime boundaries

| Boundary | Entry and dependencies | Configuration and behavior |
|---|---|---|
| Web | Project `index.html` → `main.jsx` → `App.jsx`. Lockfile versions React 19.3.1, Router 7.18.5, Vite 8.3.5, Supabase JS 2.118.0 | Root scripts dev, build, preview, lint and scoring tests. Vite aliases the Supabase module and has no API proxy in the inspected config. Font Awesome and Urbanist load from external CDNs. |
| API | `server/index.js` on 3001. Separate `server/package.json` and lockfile. Express 5.3.0, Supabase JS 2.119.0, OpenAI SDK 5.23.2, Multer, CORS, dotenv and Nodemailer | Server start script runs Node. Server reads its own environment. Browser clients use different base URLs, detailed below. Express itself was not started or probed in this review. |
| Shared code | `utils/answerAnalysis/` plus `utils/wordCount.js`, 20 modules reachable from both entry points | Frontend dependencies include compromise, diff, fastest-levenshtein, pluralize and stemmer. A backend package containing only `server/` would omit the shared tree. |
| LanguageTool | Sibling `C:\PTE\AI-Tools\LanguageTool-6.6` includes server and command-line JARs | Default HTTP port 8081, `/v2/check`. NLP and contrastive grammar use `LANGUAGETOOL_URL`. Spelling verification uses a literal loopback address. |
| Syntax | `AI-Tools/syntax-service/syntaxEngine.py` → `grammarRules.py`, FastAPI, Pydantic and spaCy. A sibling Python environment exists. | `SYNTAX_API_URL` defaults to loopback 8082. GET `/health`, POST `/analyze` for tokens and relationships, POST `/grammar` for rules. JS syntax evaluation calls grammar. |
| Local generation | `server/ai/models/ollama.js` | `OLLAMA_BASE_URL` defaults to loopback 11434. Model default `qwen2.5:7b`, configurable keep-alive. GET `/api/tags` and POST `/api/generate` belong to Ollama. |
| Audio preparation | `server/listeningAI/tools/whisper.js` and batch scripts | Local FFmpeg with Whisper filter and `ggml-small.en.bin`. Separate from OpenAI transcription used in Read Aloud. Installation and model availability untested. |

Versions are from the two lockfiles. No package install, server launch or build was performed. Environment **names only** are documented. Browser Supabase configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Server-side admin operations depend on privileged Supabase configuration, email settings and optional OpenAI credentials. Keep privileged material server-side.

## Navigation, identity and dashboards

| URL | Component and behavior |
|---|---|
| `/` | `PTEHomepage` with section anchors, preview dialogs and four public practice destinations. It shows static learning examples and delegates to the carousel and visa guide. It imports `components/Header.jsx`, `components/Footer.jsx` and `pages/homepage/assets/atif-homepage.png`. The prior WebP has no remaining CSS reference. Unknown paths redirect here. |
| `/signup` | `StudentSignup` → `studentAuth.sendSignupCode` → `verifySignupCode` → password sign-in and home callback. A separate direct `signupStudent` helper exists. |
| `/login` | `admin/AdminLogin.jsx` handles student and admin password sign-in. `App.handleAdminLoginSuccess` reloads user and role. |
| `/reset-password` | Recovery event routes to `ResetPassword`. It checks a session, updates the password and signs out. Verify the initiating email flow separately. |
| `/admin/dashboard` | `Protected` requires admin. `AdminDashboard` uses section state for home, question editing, essay reviews, plans, availability, bookings and AI. |
| `/student/dashboard` | Student role. `StudentDashboard` coordinates StudentSidebar, StudentHome, PracticeHome, MockExamHome, OnlineClass and plans. Some navigation uses location state. |
| `/practice/:skill/:view?` | Public practice. Bare skill defaults to ReadingHome, ListeningPractice, SummarizeWrittenText or ReadAloud. |
| `/student/practice/:skill/:view?` | Same view resolver inside StudentDashboard, with student role check and breadcrumbs. Invalid skill returns home. Mismatched views normally redirect to the skill. |

**Identity flow.** `App.jsx:133–191,233–256,347–351` resolves the current user and `user_roles.user_id`. A missing role defaults to student on successful lookup. A lookup error leaves the role unset. The app subscribes to recovery and sign-out. Verify navigation immediately after signup because that callback returns home, while the login handler explicitly reloads role state. Client guards control rendering. Supabase policies and server verification control data access.

**Registration.** `server/emailOtp.js:5–174` keeps hashed codes in a process-local Map with a ten-minute lifetime, one-minute resend interval and five-attempt limit. Nodemailer delivers the message. Successful verification uses Supabase admin account creation. A restart or multiple workers can break continuity. No email was sent.

**Student services.** `student/practice/PracticeHome.jsx:53–112,207–222` enables the exam bank and disables the teacher bank. `student/mock/MockExamHome.jsx` shows full and sectional “Coming Soon” cards. No exam runner, timed sequence, resume state or results pipeline was found. Plan upgrades direct students to contact the academy. `student/subscriptions/SubscriptionCard.jsx` has no entry-point import in this snapshot.

**Admin services.** `admin/AdminDashboard.jsx:60–109,197–240,602–608` groups question types and refreshes the complete bank. `DropDownBlanksEditor` edits structured reading blanks. The essay queue reads this browser’s `write-essay` submissions and can replace local feedback and score. Plan, timetable and booking changes go through separate stores. Icon and scoring tools use the protected API.

## Question coverage and data paths

Append the view to the corresponding skill URL above. Component names resolve under `components/Reading`, `components/listening`, `components/writing` or `components/Speaking`. **Store** means `getQuestionsByType`, **merge** means `getMergedQuestions` and **direct** means a component query. “Local” describes browser handling. Question tables are those declared by `admin/questionStore.js:176–302` and `supabase/setup_all_tables.sql`.

| Skill and view | React component | Question table | Read and evaluation path |
|---|---|---|---|
| Reading · `fill-blanks-dropdown` | FillInTheBlanksDropdown | `fill_blanks_dropdown` | Store, local checking, signed-in attempt read/write |
| Reading · `fill-blanks-drag` | FillInTheBlankDragDrop | `fill_blanks_drag_drop` | Merge, local blanks |
| Reading · `reorder-paragraphs` | ReorderParagraphs | `reorder_paragraphs` | Direct, local ordering |
| Reading · `mcq-multiple` | MultipleChoiceMultipleAnswer | `multiple_choice_multiple` | Merge with defaults, local selection |
| Reading · `mcq-single` | MultipleChoiceSingleAnswer | `multiple_choice_single` | Direct, local selection |
| Listening · `listening-sst` | SummarizeSpokenText | `listening_summarize_spoken_text` | Merge, transcript to paid text scoring, conditional teacher preview |
| Listening · `listening-mcq-multiple` | ListeningMcqMultiple | `listening_mcq_multiple` | Merge, database-only policy, local selection |
| Listening · `listening-fib` | ListeningFillBlanks | `listening_fill_blanks` | Direct, local `analyzeAnswers`, timed highlights |
| Listening · `listening-hcs` | HighlightCorrectSummary | `listening_highlight_correct_summary` | Store, local selection and SmartTranscript |
| Listening · `listening-mcq-single` | ListeningMcqSingle | `listening_mcq_single` | Merge, local selection |
| Listening · `listening-smw` | SelectMissingWord | `listening_select_missing_word` | Store, local selection and SmartTranscript |
| Listening · `listening-hiw` | HighlightIncorrectWords | `listening_highlight_incorrect_words` | Store, local word selection and SmartTranscript |
| Listening · `listening-wfd` | WriteFromDictation | `listening_write_from_dictation` | Merge, signed-in server evaluation and optional browser analysis |
| Writing · `summarize-written-text` | SummarizeWrittenText | `writing_summarize_written_text` | Merge with defaults, 5–75 word validation and local submission |
| Writing · `write-essay` | Essay | `writing_write_essay` | Merge with defaults, paid text evaluation, local review queue |
| Speaking · `speaking-read-aloud` | ReadAloud | `speaking_read_aloud` | Store key `read-aloud`. Component reads bundled defaults, records and submits audio |
| Speaking · `repeat-sentence` | No practice view | `speaking_repeat_sentence` | Admin/store and sidebar only |
| Speaking · `describe-image` | No practice view | `speaking_describe_image` | Admin/store and sidebar only |
| Speaking · `retell-lecture` | No practice view | `speaking_retell_lecture` | Admin/store and sidebar only |
| Speaking · `answer-short-question` | No practice view | `speaking_answer_short_question` | Admin/store and sidebar only |

`components/Sidebar.jsx:18–27` advertises all five speaking items. The last four have no `ITEM_VIEWS` mapping. `App.jsx:212–225` falls back to Reading for an unknown item. `ReadAloud.jsx:12–57` selects from `defaultQuestions`. These are static findings, with no browser test.

### Shared practice and persistence

- `PracticeShared.jsx` coordinates timers, filters, categories, actions, reporting state and optional discussions. `shared/PracticeDiscussion` delegates to `Reading/ReadingDiscussion`. Posts use one `reading/shared` key, while attempt lookups use user, type and question ID. Verify the intended audience before reusing the thread across skills.
- `admin/questionStore.js` maps typed columns and JSON payloads, pages in batches of 500 sorted by creation time and ID, and provides CRUD. `practiceQuestions.js` maps reading and writing inline and delegates listening to `questionMappers/listeningQuestions.js`. Merge can mix defaults with rows. Direct queries bypass those rules.
- `components/answerAnalysis/AnswerAnalysis.jsx` displays educational feedback. `utils/answerAnalysis/answerAnalyzer.js` selects analysis by question type and combines spelling, letter, word form, grammar, vocabulary, word order, alignment, homophone, collocation, punctuation, sentence, selection, content, coherence, pronunciation and fluency helpers. Their presence alone does not establish which skill receives each analysis.
- `admin/submissonStore.js` (filename as written) uses browser localStorage for written summaries, essays, SST and Read Aloud. It does not provide cross-device, student-scoped review. The dropdown reading component separately persists attempts in Supabase. Dictation keeps results in React state and calls `analyzeQuestion` with LanguageTool disabled.
- Listening components request signed audio URLs for 3,600 seconds, usually from `pte-audio`. Fill Blanks also accepts payload `audio_bucket`, `audio_path` and `word_timestamps`. Object access policies and bucket provisioning were not found in the local SQL.

## Database, plans and classes

| Contract | Readers and writers | Local SQL coverage |
|---|---|---|
| 20 question tables above | Admin CRUD, practice readers, server WFD lookup | Project `supabase/setup_all_tables.sql` declares 20. `schema.sql` overlaps on 5 speaking and 2 writing tables. Both define timestamp logic. Check installed triggers before consolidating. |
| `user_roles` and Supabase Auth | App, login, AI role middleware, signup and password reset | Auth is external. No local role table definition or assignment policy found. |
| `pte_reading_attempts`, `pte_question_discussions` | Reading dropdown and discussion component | Definitions and ownership policies absent from supplied scripts. |
| `subscription_plans`, `student_subscriptions` | `admin/plans/subscriptionStore.js` and student access checks | Plan and assignment tables absent. Verify period boundaries, active flags and ownership. |
| `teacher_availability`, `lesson_bookings` | `lessonStore`, TeacherTimetable, OneToOneBooking and MyBookings | Partial and inconsistent in `lesson_booking.sql`. Verify the deployed contract separately. |
| `website_icons` | IconProvider reads. Protected publishing tool upserts using server privileges | No local table or publication policy found. |
| `questions` | Source for `server/listeningAI/scripts/importFIBBatch.js` → `listening_fill_blanks` | Import-only source absent from local schema. Script also accesses audio storage. |
| `reading_category_statistics`, `listening_category_statistics` | ReadingHome via questionStore and ListeningPractice via direct RPC | Neither RPC defined locally. |
| `pte_admin_list_students`, `pte_admin_assign_subscription` | Subscription administration | Neither RPC defined locally. |
| `pte_get_reserved_slots`, `pte_book_private_lesson` | Student timetable and booking form | Neither RPC defined locally. SQL instead declares `get_booked_slots(from_ts, to_ts)`. Name and input contract differ. |

**Booking sequence.** Admin defines availability and assigns plans. StudentDashboard reads the current subscription, defaults to free access and locks class access on lookup failure. OnlineClass shows WeeklyClasses, MyBookings and OneToOneBooking. WeeklyClasses uses a static list and a meeting-link placeholder. TeacherTimetable reads weekday/start/end and reserved slots using the Riyadh teacher time zone. OneToOneBooking counts pending, confirmed and completed rows in the half-open subscription period, then calls the booking RPC with a teacher date, time and repeat set to false. Pending bookings go to admin review. MyBookings offers a link for a confirmed booking with a link. Server-side credit checks and concurrent slot protection require evidence from the deployed RPCs.

**Schema findings.** `supabase/lesson_booking.sql:1–30` references undeclared `weekday`, omits `end_time`, stores `is_active` as text, contains `REFFERENCES` and `stendent_email`, and lacks statement terminators. `admin/lessonStore.js:25–50` expects `student_email` and boolean filtering. The intended unique index covers pending and confirmed slots. A script with these errors cannot establish current database behavior.

**Authorization findings.** `setup_all_tables.sql:378–388` and `schema.sql:294–296` allow anonymous and authenticated writes with unconditional checks under admin labels. `lesson_booking.sql:39–40,54–58` similarly describes broad availability management and anonymous booking reads/updates. These files are evidence of risky proposed permissions. Live grants and effective row-level security (RLS) remain unknown. Review an authorized export before any migration. Include object policies, function grants and access to answer keys in the review.

## API catalogue

All paths below are Express routes on the API service. Counts include conditional routes. Browser signup and ordinary scoring hard-code localhost port 3001. WFD uses `VITE_API_URL` with a localhost fallback. Admin `aiApi.js` requires `VITE_AI_API_URL` and throws when it is missing. The teacher preview uses a loopback literal. Reconcile these before a non-local release.

| Method and path | Source | Purpose and visible access check |
|---|---|---|
| POST `/api/signup/send-code` | `server/emailOtp.js:39` | Public signup request, email validation and resend delay |
| POST `/api/signup/verify` | `server/emailOtp.js:101` | Checks code and expiry then creates a user |
| POST `/api/score-listening` | `server/index.js:105` | Essay or SST prompt and a generic fallback. Requires server OpenAI configuration. No bearer guard visible in handler |
| POST `/api/score-read-aloud` | `server/index.js:225` | Multipart recording and passage, 10 MB limit, transcription followed by evaluation. No bearer guard visible in handler |
| GET `/api/listening/status` | `server/listeningAI/listeningRoutes.js:48` | Reports local listening and Whisper status |
| GET `/api/listening/question-types` | `listeningRoutes.js:76` | Lists supported and planned evaluator types |
| POST `/api/listening/test-evaluate` | `listeningRoutes.js:93` | Local-address, non-production, `ENABLE_LISTENING_TEST_API` gated WFD/FIB testing |
| POST `/api/listening/evaluate` | `listeningRoutes.js:232` | Validates a Supabase token and integer ID, loads canonical dictation answer, accepts WFD only |
| POST `/api/score-sst-preview` | `server/ai/scoring/sstPreviewRoute.js:46` | `PTE_ENABLE_SST_PREVIEW=1`, non-production, loopback and local-origin checks, one active preview, local evaluation only |

`server/ai/aiRoutes.js:54` applies `requireAdmin` to **all eleven** routes below. `middleware/requireAdmin.js` checks the bearer token with Supabase and reads `user_roles`. Client requests originate in `admin/ai/aiApi.js`.

| Method and path | Line in aiRoutes.js | Consumer and effect |
|---|---|---|
| GET `/api/ai/status` | 108 | AIManagement service readiness |
| GET `/api/ai/agents` | 122 | Agent catalogue |
| GET `/api/ai/icons/collections` | 133 | Approved Iconify collections |
| POST `/api/ai/icons/search` | 150 | Icon search |
| POST `/api/ai/icons/verify` | 183 | Icon validation |
| POST `/api/ai/icons/recommend` | 214 | Design agent keywords, search and style filtering |
| GET `/api/ai/website-icons/locations` | 60 | Allowed publication locations |
| GET `/api/ai/website-icons` | 71 | Current mappings |
| POST `/api/ai/website-icons/publish` | 85 | IconPublishDialog → protected upsert |
| GET `/api/ai/scoring/capabilities` | 274 | Lab scoring modes and availability |
| POST `/api/ai/scoring/evaluate` | 292 | SST lab only. Cloud and full modes require `allowPaidAPI` and server configuration |

`server/index.js:27` enables CORS globally. Public scoring handlers have no visible per-user spend limit. A deployment gateway could add restrictions, which this scan could not verify. The optional `/api/analyze-language` default in `answerAnalyzer.js:731–734` has no matching Express route. The SST NLP evaluator overrides it with a direct LanguageTool URL.

## Scoring and AI boundaries

| Path | Flow | Result boundary |
|---|---|---|
| Ordinary practice | `admin/aiScore.js` → Express → `gpt-4o-mini` → `sstPrompt.js` or `essayPrompt.js`. Read Aloud first uses `gpt-4o-mini-transcribe` then sends the passage and transcript to the text evaluator | Local practice results with code-defined maxima of 12, 26 and 4 respectively. A transcript alone does not establish acoustic pronunciation or fluency. |
| Listening tools | `listeningRoutes` → `masterListeningAI` → `taskRouter` → `wfdEvaluator` / `fibEvaluator`. Timestamp tools use alignment and validation. Batch scripts import, align or repair data | Two evaluators marked implemented out of eight. Student API exposes WFD. Fill Blanks uses browser analysis. Six other flags describe this router only, not the availability of React activities. |
| Master Engine | AI Management → AIScoringLab → controller → scoringAgent → `scoring/masterEngine.js`. Preview dynamically imports the same engine | SST only, v1.5.0. Provisional or unavailable scores, review flags, corrections, engine health, timing and usage. No automatic penalties or original-score writes in this path. |
| Personalised AI English Teacher | `SummarizeSpokenText.jsx:291–378` saves ordinary score, then on local development hosts requests preview. Preview filters supported, aligned spans. `AIEnglishTeacher.jsx` groups explanations and exact correction practice | Per-question component state. No longitudinal learner profile found. Preview requires the normal request to succeed in this UI. A disabled preview can still be requested by a development client. |
| Design and icons | AIManagement → AIIconStudio → designAgent → Ollama, Iconify and iconStyleFilter → IconPublishDialog → websiteIcons → IconProvider and DynamicIcon | Published mappings affect UI. Controller enables design and scoring. Guide, video, grammar, question and tutor agents are disabled. The teacher preview runs independently of the tutor agent. |

### Master Engine decision sequence

1. `masterEngine.js:33–49,187–219` runs NLP and spaCy plus Qwen in local mode, GPT in cloud mode, or both models in full mode. Evaluators run concurrently. `sst/nlpEvaluator.js` calls shared analysis and LanguageTool. `syntaxErrorDetector.js` uses syntax and contrastive checks. Qwen requests named correction objects through an Ollama schema. Decoder 1.1.0 also handles older arrays, preserves the reported category and flags missing or conflicting rules as partial. GPT reuses the SST prompt.
2. `errorValidator` checks spans and combines evidence. `confidenceEngine` assigns confidence. `contextValidator` handles spelling verification and combined grammar, syntax and optional local contextual inference. `engineRecovery` handles incomplete results. The preview surfaces only supported corrections. Scoring evidence excludes rejected items but can include uncertainty.
3. `scoreResolver.js:165–203,313–362` accepts equal model scores, treats a single valid model as provisional, and leaves conflicting or unavailable criteria unresolved. No automatic averaging. A complete criterion set is required to calculate a total.
4. `sst/sstRubric.js` assigns up to 4 content points and 2 each for grammar, vocabulary, spelling and form. The ideal band in this code is 50–70 words, the outer band 40–100. Zero content or form zeroes the total. These are project rules only. Both use the same Unicode counter. The SST editor count saved with the pending submission may differ. Ordinary spelling still uses distinct text matches. Master resolves model criteria. A form zero clears ordinary criteria while Master retains the diagnostic vector. See [SST-B01–02](BUG_REGISTER.md).
5. `scoreResolver.js:376–458` withholds an assessment for partial, unresolved or inconsistent criteria and conflicting spelling deductions. `masterEngine.js:298–358,409–416` adds service degradation, failure and contextual recovery checks. `score` and `scoringAvailable` describe diagnostic output. The final `assessment` is provisional or withheld and always requires review. Neither state authorizes production marks.
6. `admin/ai/AIScoringResult.jsx` displays the two outcomes separately. `sstPreviewRoute.js:120–195` can return supported spans even with no estimate. `AIEnglishTeacher.jsx:150–170` uses engine status for an analysis notice. It does not display the estimate. The benchmark runner retains the legacy diagnostic field and misses the final assessment. See [AI-B02](BUG_REGISTER.md). Readiness still omits the syntax service.

## Duplication and maintenance risks

| Evidence | Impact | Follow-up |
|---|---|---|
| App view dictionaries, Sidebar labels, AdminDashboard groups, questionStore types, practice mappers and listening router | Labels, IDs and availability can diverge. Four speaking links already fall through | T08, T09 |
| `practiceQuestions.js` and `questionMappers/questionHelpers.js` both define split and option helpers. Direct database readers bypass these helpers | Different defaults, IDs, payloads and audio properties | T08 |
| `sstPrompt.js` vs `sst/sstRubric.js`, client and server word alignment, multiple signed-URL handlers | Divergent score explanations, playback and retry behavior | T10, AI-05 |
| `answerAnalyzer.js` spans 1,207 lines, `AnswerAnalysis.jsx` 1,440, `AdminDashboard.jsx` 1,105 and `WriteFromDictation.jsx` 1,041 | Many changes touch presentation, orchestration and normalization together | T16 |
| `SelectMissingWord.jsx` imports `./SelectMissingWord.css` while disk has `SelectMissingWord.CSS` | Case-sensitive builds may fail even when Windows resolves the file | T04 |
| Empty `AIModelManager.jsx`, `readingQuestions.js`, `sstEngine.js` and `fibTest.js` | Filenames overstate implemented functionality. Master entry is `masterEngine.js` | T04, T15 |
| The root test glob covers ten scoring files. Listening tests sit elsewhere | 141 callbacks passed in nine isolated suites on 23 December. The HTTP-dependent context suite was excluded. The 107-test runs are historical | T15 |

See the [checklist](TASK_CHECKLIST.md) for acceptance checks and the [AI register](AI_IMPROVEMENTS.md) for benchmark evidence and safeguards.

## Module index

This index covers all 167 project JavaScript, JSX and MJS files, including tests, utilities and empty placeholders. It follows literal relative imports, including lazy imports, from the two runtime entries. **Web** reaches 101 code files and **API** reaches 61, with 20 shared. The other 25 are outside those entry graphs, including test runners and configuration. Reachability is static and does not prove a component renders. CSS and asset edges are omitted from the table.

Read each file relative to its section. Dependency names omit directories and extensions for scanning. Names reflect imports, including conditional imports. **U** marks a file untracked in the nested repository at scan time. “Other” includes standalone utilities and build configuration. Zero lines indicate an empty file.

### Project root

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `resetAdminPassword.mjs` | Other | 19 | — |
| `vite.config.js` | Other | 21 | — |

### src

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `App.jsx` | Web | 462 | AdminDashboard, AdminLogin, Essay, FillInTheBlankDragDrop, FillInTheBlanksDropdown, Header, HighlightCorrectSummary, HighlightIncorrectWords, ListeningFillBlanks, ListeningMcqMultiple, ListeningMcqSingle, ListeningPractice, MultipleChoiceMultipleAnswer, MultipleChoiceSingleAnswer, PageLoader, PTEHomepage, ReadAloud, ReadingHome, ReorderParagraphs, ResetPassword, SelectMissingWord, Sidebar, StudentDashboard, StudentSignup, SummarizeSpokenText, SummarizeWrittenText, supabaseClient, WriteFromDictation |
| `main.jsx` | Web | 14 | App, IconProvider |

### src/pages

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `homepage/PTEHomepage.jsx` | Web · U | 312 | Footer, Header, PTEModuleCarousel, PTEVisaRequirements |
| `homepage/PTEModuleCarousel.jsx` | Web · U | 241 | — |
| `homepage/PTEVisaRequirements.jsx` | Web · U | 167 | — |

### src/admin

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `AdminDashboard.jsx` | Web | 1,105 | AIManagement, DropDownBlanksEditor, lessonBooking, questionStore, submissonStore, SubscriptionPlans, teacherAvailability |
| `AdminLogin.jsx` | Web | 126 | supabaseClient |
| `DropDownBlanksEditor.jsx` | Web | 248 | — |
| `ai/AIIconStudio.jsx` | Web · U | 424 | aiApi, IconPublishDialog |
| `ai/AIManagement.jsx` | Web · U | 216 | aiApi, AIIconStudio, AIScoringLab |
| `ai/AIModelManager.jsx` | Other · U | 0 | — |
| `ai/AIScoringLab.jsx` | Web · U | 305 | aiApi, AIScoringResult, wordCount |
| `ai/AIScoringResult.jsx` | Web · U | 278 | — |
| `ai/IconPublishDialog.jsx` | Web · U | 336 | aiApi |
| `ai/aiApi.js` | Web · U | 123 | supabaseClient |
| `aiScore.js` | Web | 141 | — |
| `lessonBooking.jsx` | Web | 623 | lessonStore |
| `lessonStore.js` | Web | 164 | supabaseClient |
| `plans/SubscriptionPlans.jsx` | Web | 911 | subscriptionStore |
| `plans/subscriptionStore.js` | Web | 304 | supabaseClient |
| `practiceQuestions.js` | Web | 570 | listeningQuestions, questionStore |
| `questionMappers/listeningQuestions.js` | Web | 626 | questionHelpers |
| `questionMappers/questionHelpers.js` | Web | 182 | — |
| `questionMappers/readingQuestions.js` | Other | 0 | — |
| `questionStore.js` | Web | 664 | supabaseClient |
| `submissonStore.js` | Web | 53 | — |
| `supabaseClient.js` | Web | 15 | — |
| `teacherAvailability.jsx` | Web | 346 | lessonStore |

### src/student

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `ResetPassword.jsx` | Web | 113 | supabaseClient |
| `StudentDashboard.jsx` | Web | 353 | Header, MockExamHome, OnlineClass, PracticeHome, StudentHome, StudentSidebar, subscriptionStore, supabaseClient |
| `StudentSignup.jsx` | Web | 285 | studentAuth |
| `classes/MyBookings.jsx` | Web | 234 | supabaseClient |
| `classes/OnlineClass.jsx` | Web | 190 | MyBookings, OneToOneBooking, WeeklyClasses |
| `classes/WeeklyClasses.jsx` | Web | 112 | — |
| `classes/one-to-one/BookingDetails.jsx` | Web | 136 | — |
| `classes/one-to-one/LessonCredits.jsx` | Web | 48 | — |
| `classes/one-to-one/OneToOneBooking.jsx` | Web | 219 | BookingDetails, LessonCredits, subscriptionStore, supabaseClient, TeacherTimetable |
| `classes/one-to-one/TeacherTimetable.jsx` | Web | 398 | supabaseClient |
| `home/StudentHome.jsx` | Web | 48 | — |
| `layout/StudentSidebar.jsx` | Web | 58 | — |
| `mock/MockExamHome.jsx` | Web | 31 | — |
| `practice/PracticeHome.jsx` | Web · U | 275 | DynamicIcon |
| `studentAuth.js` | Web | 107 | supabaseClient |
| `subscriptions/SubscriptionCard.jsx` | Other | 134 | — |

### src/components

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `Footer.jsx` | Web · U | 331 | — |
| `Header.jsx` | Web | 64 | — |
| `PracticeShared.jsx` | Web | 710 | CategorySelect, PracticeActions, PracticeDiscussion, QuestionFilter, SubcategoryFilter |
| `Reading/FillInTheBlankDragDrop.jsx` | Web | 342 | practiceQuestions, PracticeShared |
| `Reading/FillInTheBlanksDropdown.jsx` | Web | 720 | PracticeShared, questionStore, supabaseClient |
| `Reading/MultipleChoiceMultipleAnswer.jsx` | Web | 311 | practiceQuestions, PracticeShared |
| `Reading/MultipleChoiceSingleAnswer.jsx` | Web | 289 | PracticeShared, supabaseClient |
| `Reading/ReadingDiscussion.jsx` | Web | 530 | supabaseClient |
| `Reading/ReadingHome.jsx` | Web | 416 | CategorySelect, questionStore |
| `Reading/ReorderParagraphs.jsx` | Web | 643 | PracticeShared, supabaseClient |
| `Sidebar.jsx` | Web | 126 | — |
| `Speaking/AiEvaluationResultReadAloud.jsx` | Web | 269 | — |
| `Speaking/ReadAloud.jsx` | Web | 525 | AiEvaluationResultReadAloud, aiScore, PracticeShared, submissonStore |
| `answerAnalysis/AnswerAnalysis.jsx` | Web | 1,440 | — |
| `answerAnalysis/EvaluationAnimation.jsx` | Web | 66 | — |
| `icons/DynamicIcon.jsx` | Web · U | 27 | IconProvider |
| `icons/IconProvider.jsx` | Web · U | 104 | supabaseClient |
| `listening/AIEnglishTeacher.jsx` | Web · U | 276 | — |
| `listening/AiEvaluationResultSST.jsx` | Web | 417 | — |
| `listening/HighlightCorrectSummary.jsx` | Web | 476 | PracticeShared, questionStore, SmartTranscript, supabaseClient |
| `listening/HighlightIncorrectWords.jsx` | Web | 563 | PracticeShared, questionStore, SmartTranscript, supabaseClient |
| `listening/ListeningFillBlanks.jsx` | Web | 527 | AnswerAnalysis, answerAnalyzer, EvaluationAnimation, PracticeShared, supabaseClient |
| `listening/ListeningMcqMultiple.jsx` | Web | 735 | practiceQuestions, PracticeShared, supabaseClient |
| `listening/ListeningMcqSingle.jsx` | Web | 494 | practiceQuestions, PracticeShared, supabaseClient |
| `listening/ListeningPractice.jsx` | Web | 405 | CategorySelect, supabaseClient |
| `listening/SelectMissingWord.jsx` | Web | 511 | PracticeShared, questionStore, SmartTranscript, supabaseClient |
| `listening/SummarizeSpokenText.jsx` | Web | 613 | AIEnglishTeacher, AiEvaluationResultSST, aiScore, practiceQuestions, PracticeShared, submissonStore, supabaseClient |
| `listening/WriteFromDictation.jsx` | Web | 1,041 | AnswerAnalysis, answerAnalyzer, practiceQuestions, PracticeShared, questionStore, supabaseClient |
| `shared/CategorySelect.jsx` | Web | 339 | categoryOptions |
| `shared/PageLoader.jsx` | Web · U | 26 | — |
| `shared/PracticeActions.jsx` | Web | 92 | — |
| `shared/PracticeDiscussion.jsx` | Web | 44 | ReadingDiscussion |
| `shared/QuestionFilter.jsx` | Web | 272 | — |
| `shared/SmartTranscript/SmartTranscript.jsx` | Web · U | 177 | — |
| `shared/SubcategoryFilter.jsx` | Web | 83 | subcategoryConfig |
| `shared/categoryOptions.js` | Web | 179 | — |
| `shared/subcategoryConfig.js` | Web | 199 | — |
| `writing/AiEvaluationResultEssay.jsx` | Web | 288 | — |
| `writing/Essay.jsx` | Web | 786 | AiEvaluationResultEssay, aiScore, practiceQuestions, PracticeShared, submissonStore |
| `writing/SummarizeWrittenText.jsx` | Web | 454 | practiceQuestions, PracticeShared, submissonStore, wordCount |

### src/utils

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `answerAnalysis/analysisConfig.js` | Both · U | 278 | — |
| `answerAnalysis/answerAnalyzer.js` | Both | 1,207 | analysisConfig, coherenceChecker, collocationChecker, contentAnalyzer, fluencyChecker, grammarChecker, homophoneChecker, languageToolChecker, letterComparison, pronunciationChecker, punctuationChecker, selectionAnalyzer, sentenceAnalyzer, spellingChecker, vocabularyChecker, wordAlignment, wordFormChecker, wordOrderChecker |
| `answerAnalysis/coherenceChecker.js` | Both · U | 551 | contentAnalyzer |
| `answerAnalysis/collocationChecker.js` | Both · U | 377 | — |
| `answerAnalysis/contentAnalyzer.js` | Both · U | 529 | — |
| `answerAnalysis/fluencyChecker.js` | Both · U | 707 | wordAlignment |
| `answerAnalysis/grammarChecker.js` | Both | 803 | — |
| `answerAnalysis/homophoneChecker.js` | Both | 122 | — |
| `answerAnalysis/languageToolChecker.js` | Both · U | 580 | — |
| `answerAnalysis/letterComparison.js` | Both | 21 | — |
| `answerAnalysis/pronunciationChecker.js` | Both · U | 605 | wordAlignment |
| `answerAnalysis/punctuationChecker.js` | Both · U | 411 | wordAlignment |
| `answerAnalysis/selectionAnalyzer.js` | Both · U | 387 | — |
| `answerAnalysis/sentenceAnalyzer.js` | Both · U | 435 | answerAnalyzer, wordAlignment |
| `answerAnalysis/spellingChecker.js` | Both | 108 | letterComparison |
| `answerAnalysis/vocabularyChecker.js` | Both | 170 | — |
| `answerAnalysis/wordAlignment.js` | Both · U | 238 | — |
| `answerAnalysis/wordFormChecker.js` | Both | 98 | — |
| `answerAnalysis/wordOrderChecker.js` | Both · U | 255 | wordAlignment |
| `wordCount.js` | Both · U | 16 | — |

### src/server

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `emailOtp.js` | API | 180 | — |
| `essayPrompt.js` | API | 345 | wordCount |
| `index.js` | API | 371 | aiRoutes, emailOtp, essayPrompt, listeningRoutes, readAloudPrompt, sstPreviewRoute, sstPrompt |
| `readAloudPrompt.js` | API | 362 | — |
| `sstPrompt.js` | API | 674 | wordCount |

### src/server/ai

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `agents/designAgent.js` | API · U | 309 | iconify, iconStyleFilter, ollama |
| `agents/scoringAgent.js` | API · U | 256 | masterEngine |
| `aiRoutes.js` | API · U | 405 | controller, requireAdmin, websiteIcons |
| `controller.js` | API · U | 315 | designAgent, iconify, ollama, scoringAgent |
| `middleware/requireAdmin.js` | API · U | 96 | — |
| `models/ollama.js` | API · U | 376 | — |
| `tools/iconStyleFilter.js` | API · U | 50 | — |
| `tools/iconify.js` | API · U | 344 | — |
| `tools/websiteIcons.js` | API · U | 204 | iconify |

### src/server/ai/scoring

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `benchmarks/benchmarkMetrics.js` | Other · U | 478 | — |
| `benchmarks/runSSTBenchmark.js` | Other · U | 258 | masterEngine, sstBenchmarkDataset |
| `benchmarks/sstBenchmarkDataset.js` | Other · U | 597 | — |
| `combinedContext.js` | API · U | 235 | contextualAI, contrastiveGrammar, contrastiveSyntax |
| `confidenceEngine.js` | API · U | 267 | — |
| `contextValidator.js` | API · U | 454 | combinedContext, spellingVerifier |
| `contextualAI.js` | API · U | 173 | ollama |
| `contrastiveGrammar.js` | API · U | 372 | — |
| `contrastiveSyntax.js` | API · U | 686 | syntaxEvaluator |
| `engineRecovery.js` | API · U | 272 | — |
| `errorValidator.js` | API · U | 513 | — |
| `masterEngine.js` | API · U | 564 | confidenceEngine, contextValidator, engineRecovery, errorValidator, gptEvaluator, nlpEvaluator, qwenEvaluator, scoreResolver, syntaxErrorDetector |
| `scoreResolver.js` | API · U | 516 | sstRubric |
| `spellingVerifier.js` | API · U | 504 | — |
| `sst/gptEvaluator.js` | API · U | 241 | sstPrompt, sstRubric |
| `sst/nlpEvaluator.js` | API · U | 158 | answerAnalyzer, sstRubric |
| `sst/qwenEvaluator.js` | API · U | 409 | ollama, qwenResponseDecoder |
| `sst/qwenResponseDecoder.js` | API · U | 562 | sstRubric |
| `sst/sstEngine.js` | Other · U | 0 | — |
| `sst/sstRubric.js` | API · U | 178 | wordCount |
| `sstPreviewRoute.js` | API · U | 209 | masterEngine |
| `syntaxErrorDetector.js` | API · U | 391 | contrastiveSyntax, syntaxEvaluator |
| `syntaxEvaluator.js` | API · U | 117 | — |
| `tests/confidenceEngine.test.js` | Other · U | 266 | confidenceEngine |
| `tests/contextValidator.test.js` | Other · U | 242 | contextValidator |
| `tests/engineRecovery.test.js` | Other · U | 558 | masterEngine |
| `tests/errorValidator.test.js` | Other · U | 372 | errorValidator |
| `tests/masterEngine.test.js` | Other · U | 495 | masterEngine |
| `tests/qwenResponseDecoder.test.js` | Other · U | 478 | qwenResponseDecoder |
| `tests/scoreConsistency.test.js` | Other · U | 505 | scoreResolver |
| `tests/spellingVerifier.test.js` | Other · U | 346 | contextValidator, spellingVerifier |
| `tests/sst.test.js` | Other · U | 211 | scoreResolver, sstRubric |
| `tests/syntaxErrorDetector.test.js` | Other · U | 391 | syntaxErrorDetector |

### src/server/listeningAI

| File | Entry | Lines | Direct local code dependencies |
|---|---|---:|---|
| `evaluators/fibEvaluator.js` | API | 146 | — |
| `evaluators/wfdEvaluator.js` | API | 146 | wordAlignment |
| `listeningRoutes.js` | API | 403 | masterListeningAI, taskRouter |
| `masterListeningAI.js` | API | 244 | taskRouter, timestampValidator, whisper, wordAlignment |
| `scripts/alignFIBBatch.js` | Other | 346 | masterListeningAI |
| `scripts/importFIBBatch.js` | Other | 520 | — |
| `scripts/repairFIBBatch.js` | Other | 210 | timestampRepair |
| `taskRouter.js` | API | 224 | fibEvaluator, wfdEvaluator |
| `tests/fibTest.js` | Other | 0 | — |
| `tests/wfdTest.js` | Other | 148 | wfdEvaluator |
| `tools/timestampRepair.js` | Other | 231 | timestampValidator |
| `tools/timestampValidator.js` | API | 99 | — |
| `tools/whisper.js` | API | 153 | — |
| `tools/wordAlignment.js` | API | 139 | — |

### Supporting files

- **Python service** under the sibling AI-Tools folder contains syntaxEngine.py (214 lines) and grammarRules.py (627 lines). LanguageTool, the Python environment and the LanguageTool archive are supporting dependencies.
- **Presentation** includes 63 stylesheet files, a homepage PNG and WebP and 14 image assets under src/assets and public. Six stylesheets have no direct JS/JSX import in the scanned graph, including Essay.css, reading.css, MyBookings.css, LessonCredits.css, BookingDetails.css and SubscriptionCard.css. Check actual styles before cleanup.
- **Database** scripts at the project root are supabase/setup_all_tables.sql, supabase/schema.sql and supabase/lesson_booking.sql. They are reference files with the limitations described above.
- **Operations** include the root reset helper, import and audio maintenance scripts, two package manifests and lockfiles, Vite and lint configuration, environment files and a build-error artifact. The reset helper and batch jobs were not run. Historical output cannot establish current build health.
- **Excluded from runtime inference** are 66 backup files across the app and syntax service, disabled auth code, dependency internals, generated builds and cached bytecode. Keep an archive separate from executable modules when a cleanup is authorized.
