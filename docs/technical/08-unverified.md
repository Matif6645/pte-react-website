# Unverified dependencies and known failures

PTE TEST SCORES · 26 December 2026 · [Index](README.md) · [Service register](07-services.md) · [Bug register](../BUG_REGISTER.md)

**25 December checks.** A second Submit repeated scoring after a synthetic save exception. The test did not measure actual billing. On 24 December, the ordinary client accepted out-of-range synthetic scores. On 23 December the Master scoring gates passed isolated synthetic checks with injected dependencies. The local model's support for the requested schema, dictionary availability and runtime response quality remain unknown. The older four context failures have no new HTTP result. The 22 December [ordinary response and storage issues](../BUG_REGISTER.md) remain open.

**26 December checks.** A simulated read failure followed by a successful write replaced two seeded items. Whether a particular browser permits that sequence is unverified. The 760 px layout, reduced-motion rules and example correction in the public learning section have source evidence only. The copy about comparing attempts does not establish saved comparisons.

## Dependencies still unverified

| Dependency | What is known | Evidence needed to confirm |
|---|---|---|
| Supabase deployment | Three supplied SQL files. Twenty bank table definitions. Multiple direct browser queries. | Authorised schema-only export for roles, policies, object storage, ownership, attempts, comments, subscriptions, bookings, icons and function grants. No private rows. |
| RPCs | Six client names lack matching local definitions. See the [RPC list](07-services.md#direct-supabase-rpc-clients). | Deployed signatures, return types, grants and synthetic integration tests. |
| Auth, classes and messaging | Auth and sign-in clients, a Gmail transport and booking clients exist. | Role assignment, session lifecycle, mail transport port and delivery, scheduling time zone and conflict handling. No messages sent. |
| Browser and API routing | Express listens on 3001 in code. No Vite port or reverse proxy defined in the inspected config. The admin client requires an explicit API URL. | Deployment origins, API base URLs, TLS termination and browser requests with isolated test data. No environment values were read. |
| Language services | Java LanguageTool 6.6 directory and two local Python modules exist. Prior direct Python checks passed six examples. HTTP context checks failed. | Confirm runtime processes and responses on the configured hosts. Verify package compatibility and pin Python dependencies. No Python lockfile supplied. |
| Model and provider availability | Qwen client configured for Ollama. GPT and Iconify integrations exist. | Local model tag and version, model availability, external service configuration and approval for any future cost. No paid test. |
| Audio and visual assets | Whisper tool references FFmpeg and a local model. Seven imported images are absent from the review ZIP by design. External font and icon assets are not bundled. | Verify model files, filter support, original media and browser asset delivery before using a standalone build. See [imports](imports.tsv). |
| Master evaluation | Scoring evidence covers SST development examples. Labels lack teacher verification. | Independent labels and matched, approved GPT and Master runs. Report withheld cases separately. The runner stores the legacy diagnostic and omits the final Master assessment. No hosted results or accuracy guarantee. |

## Broken or incomplete in the inspected snapshot

- **Broken local SQL.** `supabase/lesson_booking.sql` includes an invalid reference keyword and incompatible column definitions. This finding applies to that script. The deployed schema remains unknown.
- **Broken synthetic cases.** The register records editor versus scorer count differences, lost key points, path-only audio filtering, same-time submission collisions, save errors and scoring disagreements. No real learner impact was measured.
- **Failed integration checks.** The earlier run had four context failures on both attempts. The 24 local HTTP checks per attempt were unsuccessful. Cause remains open. The direct grammar function and the HTTP service are distinct verification targets.
- **Missing optional route.** `/api/analyze-language` is referenced by the shared analyser without a matching local Express route. The SST NLP client overrides it.
- **Portability risks.** `SelectMissingWord.CSS` differs from its import by case. Git and the working tree disagree on the capitalisation of `WriteFromDictation.jsx`. No clean case-sensitive build was run.
- **Coverage gaps.** `server/listeningAI/tests/fibTest.js` and `server/ai/scoring/sst/sstEngine.js` are empty. The active orchestrator is `masterEngine.js`.

Planned learning history and future adapters remain roadmap items. Their absence is not a failed test. Verify closure through the [checklist](../TASK_CHECKLIST.md) and retain dated evidence.

**New UI dependencies.** The homepage imports a large PNG. It is excluded along with the shared logo and five practice images. The previous WebP remains on disk and in the ZIP without a current CSS reference. Footer contact and legal destinations are null. Its compact dashboard mode has no caller. The four skill paths and account destinations are present. Responsive rendering, dialog focus, authentication transitions and external links were not exercised.

**25 December UI and recovery limits.** Neither the carousel transitions, touch controls, reduced motion and focus nor the visa table’s mobile layout and external content were tested in a browser. Check the four skill actions against the actual activity list. The seven Speaking descriptions exceed the one implemented view. Verify real retry handling only with isolated identities, a fake evaluator and approved storage fixtures. No evidence of duplicate provider charges or real data loss.
