# Supabase relationships

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](04-supabase.svg) · [API and services](07-services.md)

Logical relationships inferred from client reads and writes. The supplied SQL does not prove these foreign keys or cardinalities. The booking script is broken. The proposed learning entities are listed separately.

```mermaid
erDiagram
  direction LR
  AUTH_USERS ||..o{ USER_ROLES : "user_id"
  AUTH_USERS ||..o{ PTE_READING_ATTEMPTS : "user_id"
  AUTH_USERS ||..o{ PTE_QUESTION_DISCUSSIONS : "user_id"
  AUTH_USERS ||..o{ STUDENT_SUBSCRIPTIONS : "student_id"
  SUBSCRIPTION_PLANS ||..o{ STUDENT_SUBSCRIPTIONS : "plan_id"
  AUTH_USERS ||..o{ LESSON_BOOKINGS : "student_id intended, DDL broken"
  FILL_BLANKS_DROPDOWN ||..o{ PTE_READING_ATTEMPTS : "inferred question reference"
  FILL_BLANKS_DROPDOWN {
    bigint id PK
    text type
  }
  AUTH_USERS {
    uuid id
  }
  PTE_READING_ATTEMPTS {
    field user_id
    field question_type
    field question_id
    field score_right
    field score_total
  }
  PTE_QUESTION_DISCUSSIONS {
    field user_id
    field question_type
    field question_id
  }
  STUDENT_SUBSCRIPTIONS {
    field student_id
    field plan_id
    field status
  }
  LISTENING_SUMMARIZE_SPOKEN_TEXT {
    bigint id PK
    text question_text
    text audio_url
    text transcript
    jsonb payload
  }
  TEACHER_AVAILABILITY {
    uuid id
    text start_time
  }
```

### What the database evidence supports

Dashed ER links are logical joins. `field` means the client names a column but its database type is unverified. `AUTH_USERS` denotes Supabase `auth.users`. Other names correspond to lowercase relation names. The isolated SST bank has no verified join to an SST attempt table. Availability and bookings are related by scheduling logic without a proven foreign key.

| Evidence | Schema and consumers | Status |
|---|---|---|
| Local DDL | `Pte/supabase/setup_all_tables.sql` declares 20 independent bank tables. `schema.sql` overlaps on the five speaking and two writing tables. `admin/questionStore.js` selects a table by task type. | Implemented locally. Hosted schema unverified. |
| Auth and roles | `App.jsx` and `server/ai/middleware/requireAdmin.js` query `user_roles`. Session identity and role lookup are separate. | Implemented clients. Local role DDL absent. |
| Reading and comments | `components/Reading/FillInTheBlanksDropdown.jsx` writes `pte_reading_attempts`. `ReadingDiscussion.jsx` reads attempts by learner/type/question and uses a shared Reading discussion key. | Client contract only. No assumption that a discussion maps to one bank row. |
| Plans and classes | `admin/plans/subscriptionStore.js` selects subscriptions with plans. `student/classes/one-to-one/` uses booking RPCs. `admin/lessonStore.js` expects student_email. | Client code implemented. `lesson_booking.sql` has an invalid reference keyword, missing columns and terminators. See CLASS-B01. |
| Objects and icons | `pte-audio` stores recordings. `website_icons` maps UI locations to published icons. | Storage and icon policies unverified. Objects are not Postgres foreign keys. |

### Proposed shared learning model

These names are conceptual. No migration or deployed table is implied.

| Proposed entity | Relationship and invariant |
|---|---|
| Attempt | One authenticated owner, module, canonical question ID and reference version per attempt. A stable retry ID prevents duplicate scoring. |
| Criterion result | Multiple rubric-versioned criteria per attempt. Keep the original assessment immutable. |
| Learning observation | Zero or more reviewed observations per attempt, with category, evidence and disposition. |
| Assignment and response | Each assignment belongs to one learner. Multiple responses may refer to it. A later practice outcome cannot replace the assessment. |

Check [outstanding verification](08-unverified.md) before relying on any permission, relation or RPC. No live records were accessed.

## Bank tables in supplied DDL

- **Reading** — `fill_blanks_dropdown`, `fill_blanks_drag_drop`, `reorder_paragraphs`, `multiple_choice_multiple`, `multiple_choice_single`.
- **Speaking** — `speaking_read_aloud`, `speaking_repeat_sentence`, `speaking_describe_image`, `speaking_retell_lecture`, `speaking_answer_short_question`.
- **Writing** — `writing_summarize_written_text`, `writing_write_essay`.
- **Listening** — `listening_summarize_spoken_text`, `listening_mcq_multiple`, `listening_fill_blanks`, `listening_highlight_correct_summary`, `listening_mcq_single`, `listening_select_missing_word`, `listening_highlight_incorrect_words`, `listening_write_from_dictation`.

**25 December check.** All 20 store table names match the setup script. No supplied migration verifies a shared attempt ledger. Keep the original score separate from Master diagnostics, nullable assessments and practice outcomes.

**Recovery invariant for review.** A browser key and a millisecond timestamp cannot establish an authenticated attempt. In the synthetic retry, the second insert allocated a different ID. Verify a single owner-scoped attempt and recovery of its original result before computing trends. No remote policy evidence was collected.

**26 December review.** An unreadable local list can look empty to the browser. Neither an empty list nor a pending row establishes absence of a previous attempt. Before enabling history, check authoritative ownership, retention and retry semantics against authorised schema and policy evidence.
