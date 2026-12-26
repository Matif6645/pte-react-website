# API endpoints and service register

PTE TEST SCORES · 26 December 2026 · [Index](README.md) · [Communication diagram](02-communication.md) · [Unverified dependencies](08-unverified.md)

**Scope.** Implemented means code exists. No service was started or probed for this documentation update. Experimental paths are gated or advisory. Planned entries have no active contract. Broken means an observed failure or invalid local artifact. Availability is a separate question.

Paths below start at `Pte/src/` unless prefixed with `Pte/` or `AI-Tools/`. A service may have several clients. Local ports are source defaults. HTTPS 443 is the conventional destination for the hosted integrations, not a verified deployment setting. In-process modules do not own a port.

**26 December checks.** All 23 literal method, path, file and line tuples and six RPC names match. No new listener. The homepage uses four existing public practice paths plus login and signup. Only the homepage mounts the footer. The revised `LearningPath` section uses a constant and CSS. No service generates its sample correction. Its links use React Router without a new service. The SST preview returns assessment status and a nullable estimate. This leaves the ordinary missing-score issue [SST-B08](../BUG_REGISTER.md#sst-and-shared-learning) open.

## Service catalogue

| Service and status | Purpose and implementation | Dependencies | Transport, port and endpoints |
|---|---|---|---|
| Web client · Implemented | `main.jsx`, `App.jsx`, `pages/homepage/PTEHomepage.jsx`, `pages/homepage/PTEModuleCarousel.jsx`, `pages/homepage/PTEVisaRequirements.jsx`, `components/Header.jsx`, `components/Footer.jsx`, `student/StudentDashboard.jsx`, `admin/AdminDashboard.jsx`, `Pte/vite.config.js` render public, student and admin areas | React, Router, Vite, Supabase JS, shared analysis, Express | Browser origin. Vite port not pinned. UI routes include `/`, `/signup`, `/login`, `/reset-password`, `/practice/:skill/:view?`, `/student/practice/:skill/:view?`, `/student/dashboard`, `/admin/dashboard`. |
| Browser attempts · Implemented with known faults | `admin/submissonStore.js` reads and updates submissions for SST, Essay, SWT and Read Aloud | Browser localStorage and clock IDs | In process. No network port. Key `pte_sst_submissions`. A failed read returns an empty list, so a later write can replace history. An update exception allows a second scoring request on resubmission. See LEARN-B01–04. |
| API host · Implemented | `server/index.js` registers signup, ordinary scoring, listening, preview and admin routes | Express, CORS, JSON middleware, environment configuration, Multer for uploads | HTTP 3001. See 20 handlers below, including conditional ones. |
| Registration and mail · Implemented | `student/studentAuth.js` and `server/emailOtp.js` handle signup codes and account creation | Nodemailer Gmail transport, server code state, Supabase Auth | Express 3001, POST `/api/signup/send-code` and `/api/signup/verify`. SMTP via Gmail preset. SMTP port not explicit. |
| Auth and roles · Implemented client | `admin/supabaseClient.js`, `admin/AdminLogin.jsx`, `App.jsx`, `server/ai/middleware/requireAdmin.js` identify users and check roles | Supabase Auth SDK, `user_roles`, session | Configured Supabase host, normally HTTPS 443. SDK Auth operations under `/auth/v1`, role lookup via REST. |
| Database and RPC · Implemented clients | `admin/questionStore.js`, `admin/plans/subscriptionStore.js`, `admin/lessonStore.js`, `components/Reading/FillInTheBlanksDropdown.jsx` read or write application records | Supabase JS, PostgREST, Postgres and deployed policies | HTTPS 443 via `/rest/v1/{relation}` and `/rest/v1/rpc/{function}`. No direct Postgres client port found. RPCs below. |
| Storage · Implemented client | `components/listening/SummarizeSpokenText.jsx` and other listening views resolve audio | Supabase Storage SDK, `pte-audio`, signed URL policy | HTTPS 443 via `/storage/v1`. SST uses `createSignedUrl` for non-HTTP references. See SST-B03. |
| Ordinary evaluator · Implemented | `admin/aiScore.js` → `server/index.js` → `server/sstPrompt.js`, `server/essayPrompt.js`, `server/readAloudPrompt.js` | OpenAI SDK, prompt-specific postprocessing, Multer for Read Aloud | Express 3001, POST `/api/score-listening` and `/api/score-read-aloud`. Potentially billable. |
| OpenAI · Implemented integration | `server/index.js` and experimental `server/ai/scoring/sst/gptEvaluator.js` perform text assessment and Read Aloud transcription | SDK chat completions and audio transcriptions, server credentials | Standard SDK HTTPS 443, POST `/v1/chat/completions` and `/v1/audio/transcriptions`. Models `gpt-4o-mini` and `gpt-4o-mini-transcribe`. No new inference. |
| Listening evaluator · Implemented WFD, experimental test route | `server/listeningAI/listeningRoutes.js`, `masterListeningAI.js`, `taskRouter.js`, `evaluators/wfdEvaluator.js` and `evaluators/fibEvaluator.js` under that directory | Supabase Auth, canonical `listening_write_from_dictation` row, local evaluator functions | Express 3001, `/api/listening/*` below. Student endpoint accepts WFD only. FIB evaluator presence does not establish student API support. |
| Audio preparation · Implemented tools | `server/listeningAI/tools/whisper.js`, `wordAlignment.js`, `timestampValidator.js`, `timestampRepair.js` and sibling batch scripts | FFmpeg Whisper filter, local model, audio files, bank/storage for batch operations | Local process, no HTTP port. Listening status reports capability. Tools not run. |
| Admin AI router · Implemented | `admin/ai/aiApi.js`, `server/ai/aiRoutes.js`, `server/ai/controller.js`, `server/ai/middleware/requireAdmin.js` expose administration | Auth session, role lookup, design and scoring agents | API server 3001 under `/api/ai/*`. Browser requires `VITE_AI_API_URL`. Guard covers all eleven handlers. |
| Icon design and publishing · Implemented | `server/ai/agents/designAgent.js`, `server/ai/tools/iconStyleFilter.js`, `server/ai/tools/websiteIcons.js`, `components/icons/IconProvider.jsx` | Ollama, Iconify and `website_icons` | Express 3001 under `/api/ai/icons/` and `/api/ai/website-icons`. Published mapping is separate from scoring. |
| Iconify · Implemented client | `server/ai/tools/iconify.js` finds icons, checks SVG availability and provides status | Iconify API and approved collection prefixes | HTTPS 443 at `api.iconify.design`, GET `/search` and `/{prefix}/{name}.svg`. |
| Master AI Engine · Experimental | `server/ai/agents/scoringAgent.js` and `server/ai/scoring/masterEngine.js` orchestrate SST only in Master 1.5.0. The admin lab separates diagnostics and assessment warnings | NLP, syntax, Qwen or GPT by mode, context validation, recovery and SST rubric | In Express 3001 via `/api/ai/scoring/capabilities`, `/api/ai/scoring/evaluate` and local preview. No independent listener. |
| Local SST preview · Experimental | `server/ai/scoring/sstPreviewRoute.js` supplies independently filtered spans and a nullable estimate to `components/listening/AIEnglishTeacher.jsx` | Master local mode, loopback, feature flag, safety flags | POST `127.0.0.1:3001/api/score-sst-preview`. No production integration. |
| LanguageTool · Experimental integration | `server/ai/scoring/sst/nlpEvaluator.js`, `server/ai/scoring/contrastiveGrammar.js`, `server/ai/scoring/spellingVerifier.js` call `AI-Tools/LanguageTool-6.6/` | Java service, shared `utils/answerAnalysis/answerAnalyzer.js` | HTTP 8081, POST `/v2/check`. `LANGUAGETOOL_URL` overrides some calls. The spelling verifier uses literal loopback. Earlier HTTP checks failed. |
| Syntax API · Experimental | `AI-Tools/syntax-service/syntaxEngine.py` → `grammarRules.py`. `server/ai/scoring/syntaxEvaluator.js` consumes grammar | FastAPI, Pydantic, spaCy and `en_core_web_sm` | Client default HTTP 8082 via `SYNTAX_API_URL`. GET `/health`, POST `/analyze`, POST `/grammar`. Actual bind unverified. Earlier HTTP checks failed. |
| Ollama · Experimental scoring and icon client | `server/ai/models/ollama.js`, `server/ai/scoring/sst/qwenEvaluator.js`, `server/ai/scoring/contextualAI.js` | Structured JSON schema from Qwen evaluator 1.4.0 via Ollama client 1.2.0, local host and configured model, default `qwen2.5:7b` | HTTP 11434 by default via `OLLAMA_BASE_URL`. GET `/api/tags`, POST `/api/generate`. |
| Classes and subscriptions · Implemented clients, broken local booking SQL | `student/classes/OnlineClass.jsx`, `student/classes/one-to-one/TeacherTimetable.jsx`, `OneToOneBooking.jsx`, `admin/plans/subscriptionStore.js` | Subscription period, booking functions, `Pte/supabase/lesson_booking.sql` | Supabase HTTPS 443 via REST and RPC below. No verified video-conference API. |
| Shared assessment and learning · Planned | Proposed extension of `server/ai/scoring/` and `student/practice/`. No shared history or assignment service located | Approved task adapters, canonical reference, authenticated ownership, reviewed observations and exercises | No assigned port, API or verified tables. Master Essay and SWT adapters are planned. Question and tutor agents are disabled. |

## Local HTTP route index

Generated from literal Express and FastAPI decorators in the reviewed source. File references use the registration line. GET and POST counts include conditional registrations. Admin means verified token and admin role in middleware. Access descriptions document code behaviour only.

| Method and path | Port | Source and line | Status and gate | Purpose |
|---|---|---|---|---|
| POST `/analyze` | 8082 | `AI-Tools/syntax-service/syntaxEngine.py:134` | Experimental · Local service client. Bind unverified | Token and sentence analysis |
| GET `/api/ai/agents` | 3001 | `server/ai/aiRoutes.js:122` | Implemented · Admin | List agents and enabled state |
| GET `/api/ai/icons/collections` | 3001 | `server/ai/aiRoutes.js:133` | Implemented · Admin | Approved icon sets |
| POST `/api/ai/icons/recommend` | 3001 | `server/ai/aiRoutes.js:214` | Implemented · Admin | Recommend and filter icons |
| POST `/api/ai/icons/search` | 3001 | `server/ai/aiRoutes.js:150` | Implemented · Admin | Search Iconify |
| POST `/api/ai/icons/verify` | 3001 | `server/ai/aiRoutes.js:183` | Implemented · Admin | Check selected SVG |
| GET `/api/ai/scoring/capabilities` | 3001 | `server/ai/aiRoutes.js:274` | Experimental · Admin | List lab modes |
| POST `/api/ai/scoring/evaluate` | 3001 | `server/ai/aiRoutes.js:292` | Experimental · Admin | SST only. Cloud and full require allowPaidAPI and configuration |
| GET `/api/ai/status` | 3001 | `server/ai/aiRoutes.js:108` | Implemented · Admin | Agent and service readiness |
| GET `/api/ai/website-icons` | 3001 | `server/ai/aiRoutes.js:71` | Implemented · Admin | Read published mappings |
| GET `/api/ai/website-icons/locations` | 3001 | `server/ai/aiRoutes.js:60` | Implemented · Admin | List allowed UI locations |
| POST `/api/ai/website-icons/publish` | 3001 | `server/ai/aiRoutes.js:85` | Implemented · Admin | Publish mappings to Supabase |
| POST `/api/listening/evaluate` | 3001 | `server/listeningAI/listeningRoutes.js:232` | Implemented · Supabase session and question ID | Look up a canonical WFD answer and evaluate dictation |
| GET `/api/listening/question-types` | 3001 | `server/listeningAI/listeningRoutes.js:76` | Implemented · No handler-level bearer check observed | List listening task capabilities |
| GET `/api/listening/status` | 3001 | `server/listeningAI/listeningRoutes.js:48` | Implemented · No handler-level bearer check observed | Listening and audio tool status |
| POST `/api/listening/test-evaluate` | 3001 | `server/listeningAI/listeningRoutes.js:93` | Experimental · Local non-production and ENABLE_LISTENING_TEST_API | Test WFD and fill-in-the-blanks evaluators |
| POST `/api/score-listening` | 3001 | `server/index.js:105` | Implemented · No handler-level bearer check observed | SST or Essay assessment via OpenAI. Generic fallback present |
| POST `/api/score-read-aloud` | 3001 | `server/index.js:225` | Implemented · No handler-level bearer check observed | Multipart recording, OpenAI transcription and assessment |
| POST `/api/score-sst-preview` | 3001 | `server/ai/scoring/sstPreviewRoute.js:46` | Experimental · Loopback, non-production and PTE_ENABLE_SST_PREVIEW | Local experimental feedback. One evaluation at a time |
| POST `/api/signup/send-code` | 3001 | `server/emailOtp.js:39` | Implemented · Signup flow | Validate email, rate-limit resend and send a code |
| POST `/api/signup/verify` | 3001 | `server/emailOtp.js:101` | Implemented · Signup flow | Validate expiry and code, create account |
| POST `/grammar` | 8082 | `AI-Tools/syntax-service/syntaxEngine.py:194` | Experimental · Local service client. Bind unverified | Rule-based agreement checks |
| GET `/health` | 8082 | `AI-Tools/syntax-service/syntaxEngine.py:114` | Experimental · Local service client. Bind unverified | Syntax availability and model information |

## Direct Supabase RPC clients

| Caller | Functions | Implementation evidence |
|---|---|---|
| `admin/questionStore.js`, `components/listening/ListeningPractice.jsx` | `reading_category_statistics`, `listening_category_statistics` | Category counts. Listening also queries directly. |
| `admin/plans/subscriptionStore.js` | `pte_admin_list_students`, `pte_admin_assign_subscription` | Admin plan lookup and assignment. |
| `student/classes/one-to-one/TeacherTimetable.jsx`, `OneToOneBooking.jsx` | `pte_get_reserved_slots`, `pte_book_private_lesson` | Schedule lookup and booking. Supplied SQL declares a differently named `get_booked_slots`. |

All six signatures and deployed grants remain unverified. The [relationship diagram](04-supabase.md) separates logical joins from schema evidence.

## Browser connection settings

`student/studentAuth.js` and ordinary `admin/aiScore.js` requests use localhost port 3001. Preview uses 127.0.0.1 on that port. `components/listening/WriteFromDictation.jsx` uses `VITE_API_URL` with a localhost fallback. `admin/ai/aiApi.js` throws if `VITE_AI_API_URL` is absent. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configure the browser SDK. No secret values are documented.

The optional `/api/analyze-language` default in `utils/answerAnalysis/answerAnalyzer.js` has no matching local Express handler. The SST NLP caller supplies LanguageTool directly. See [unverified dependencies](08-unverified.md).

## In-process assessment dependencies

The ordinary SST and Essay prompts, SWT, lab and SST rubric import `utils/wordCount.js`. Master resolver 1.2.0 checks score consistency. Context validator 2.2.0 uses spelling verifier 1.1.0 for dictionary evidence. Qwen decoder 1.1.0 distinguishes incompatible or absent rules. These modules have no separate endpoints or ports. The preview and admin routes remain experimental. No score history API was found.

**SST response check.** The ordinary client accepts invalid totals on HTTP success. Reconcile expected criteria and zero gates independently of the Master estimate. See [SST-B08](../BUG_REGISTER.md).

**Public information links.** The carousel in `pages/homepage/` uses React state, touch events, browser animation and the parent navigation callback. The visa guide uses an embedded table and ordinary outbound HTTPS links to Home Affairs on the default port 443. It has no data refresh endpoint or role in scoring. See [verification limits](08-unverified.md).
