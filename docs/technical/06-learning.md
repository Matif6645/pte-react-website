# Student submissions and shared learning

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](06-learning.svg) · [API and services](07-services.md)

An ordinary SST attempt currently stays in browser storage. The planned shared learning workflow would associate reviewed evidence with the authenticated learner. The two paths below have different ownership guarantees.

Violet marks key application modules. Teal marks data stores and related modules. Amber indicates experimental use, dashed boxes indicate planned components and red indicates a known failure path. Uncoloured nodes provide context.

```mermaid
flowchart TB
  Bank["Supabase bank<br/>Transcript and recording"] --> Map["Question mapper"]
  Map --> Form["Student writes SST answer"]
  Map -->|Path-only audio or lost key points| Gap["Question dropped or<br/>reference evidence missing"]
  Form --> Read["Read shared browser history"]
  Read -->|List| Pending["Create pending local item"]
  Read -->|Read or parse failure| Empty["Empty fallback<br/>Next write can replace history"]
  Empty --> Pending
  Pending --> Scoring["Ordinary Express evaluation"]
  Scoring --> UI["React result<br/>Score and feedback"]
  Scoring -->|Missing or invalid score on HTTP 200| Invalid["Scored update requested<br/>even for 13 out of 12"]
  UI --> Update[("Browser storage<br/>Score · feedback · mistakes")]
  Update -->|Local development| Help["Optional teacher feedback<br/>Supported span retry"]
  Help --> Advisory["Estimate may be withheld<br/>No mark update"]
  UI -->|Update throws| Fail["Pending item remains<br/>Second Submit scores again"]
  UI -->|Update returns null| Lost["Submitted without confirmed save<br/>Missing or pending item"]
  Lost --> Help
  Form -.->|Proposed authenticated request| Owner["Verify owner and question<br/>Deduplicate attempts"]
  Owner -.-> History[("Supabase attempt history<br/>Original score and criteria")]
  History -.-> Check["Review evidence<br/>Ignore uncertain observations"]
  Check -.-> Select["Select a targeted exercise"]
  Select -.-> Response["Record independent response"]
  Response -.-> Progress["Track later progress"]
  Progress -.->|Next exercise| Select
  class Form,Scoring,UI core
  class Bank,Update data
  class Help,Advisory exp
  class Empty,Fail,Gap,Invalid,Lost bad
  class Owner,History,Check,Select,Response,Progress plan
  classDef core fill:#EDE9FF,stroke:#7044CD,color:#37197A,stroke-width:2px
  classDef data fill:#E3F7F2,stroke:#128575,color:#074F46,stroke-width:1.6px
  classDef exp fill:#FFF3D9,stroke:#BD750B,color:#774410,stroke-width:1.6px
  classDef plan fill:#F4F6FA,stroke:#71819A,color:#344462,stroke-width:1.6px,stroke-dasharray:6 4
  classDef bad fill:#FFF0F0,stroke:#CB4458,color:#8C1A34,stroke-width:1.6px
```

On 22 December an isolated mock of the current submit handler reached the red invalid-response branch with both a failed JSON parse and an empty object. The storage update was requested with status `ai-scored` in each case. A valid zero took the ordinary branch. See SST-B08 in the [bug register](../BUG_REGISTER.md). No real HTTP exchange was observed.

### State and ownership

| Data | Where it exists today | Consequence |
|---|---|---|
| Identity | Supabase session and `user_roles` in `App.jsx` | An authenticated session does not make the local submission key user-specific. |
| Answer and mark | `admin/submissonStore.js` uses `pte_sst_submissions` for several tasks. SST creates a pending item and later stores status, score, feedback and mistakes. | No verified cross-device SST record. Equal timestamps can collide. Failed saves and a missing row need distinct handling. |
| Feedback | `AiEvaluationResultSST.jsx` receives the ordinary result. `AIEnglishTeacher.jsx` can mask a supported correction for a retry. | Advisory state is per question. No durable personalised question generator was found. |
| Other assessment | Reading dropdown uses `pte_reading_attempts`. Essay, SWT and Read Aloud share the local submission helper. | These flows cannot be treated as a single learner profile. |

### Acceptance checks for the proposed path

- Start with synthetic learners and a guest. Resolve owner, canonical bank ID, attempt ID and reference version independently of display IDs. A save retry must neither duplicate the attempt nor rescore it. A legitimate zero must survive.
- Retain source, confidence and supporting spans or content points. Check grammar, vocabulary, spelling, punctuation, sentence structure, content understanding and summarisation. Missing checks and uncertain suggestions should not create a weakness.
- Confirm that two different histories produce appropriate exercises. Test correct, incorrect and delayed responses, assignment deduplication and cross-learner isolation. Never overwrite the assessment with a retry.
- Extend the verified shared flow to Essay and then SWT. The dedicated cross-module teacher interface is deferred. See the [development checklist](../TASK_CHECKLIST.md) and [bug register](../BUG_REGISTER.md).

**23 December check.** In the injected route test the same supported spelling span appeared with an estimate and with a null assessment. A single retry or a diagnostic total provides insufficient evidence of a repeated learner weakness.

**24 December check.** All nine challenged HTTP 200 cases reached the scored update and local preview in isolation. Treat score validity, save acknowledgement and advice as separate acceptance checks. Verify the five criteria and rubric gates before admitting a mark into history. An unsupported result must not create an exercise.

**25 December recovery evidence.** With marks of zero and nine the isolated handler retried the ordinary request after an update exception on the next click. Both histories ended with a pending item and a scored item. A simulated loss before update led to submitted state and preview without a saved item. In the control, the five injected criteria were absent from storage. Treat an incomplete attempt as unresolved for practice selection.

**26 December review.** The handler and store were exercised with an in-memory string and both zero and nine. When only the first read threw, a subsequent successful write replaced both synthetic seed items. When only the second read threw, both seeds survived but the new item remained pending despite submitted state. In both variants the mock preview ran. The new homepage example is fixed copy. No learning assignment or real record changed.
