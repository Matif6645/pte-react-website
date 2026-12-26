# Service communication

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](02-communication.svg) · [API and services](07-services.md)

Selected calls for sign-in, content retrieval and SST review. The sequence describes code paths. It does not assert availability or require every call in a single visit.

```mermaid
sequenceDiagram
  autonumber
  participant Web as React browser
  participant DB as Supabase
  participant API as Express 3001
  participant AI as OpenAI
  participant Local as Local AI services
  opt New account
    Web->>API: POST /api/signup/send-code
    Note over API: Nodemailer sends a code via Gmail
    Web->>API: POST /api/signup/verify
    API->>DB: Create account after verification
  end
  Web->>DB: Sign in and read user_roles
  DB-->>Web: Session and role
  Web->>DB: Fetch SST question and request audio if needed
  DB-->>Web: Question, transcript and audio reference
  Web->>Web: Read browser list and insert pending attempt
  Note over Web: A read error becomes an empty list. A write can replace history.
  Web->>API: POST /api/score-listening
  API->>AI: SST prompt and answer
  AI-->>API: Model response
  API-->>Web: Practice result after postprocessing
  Web->>Web: Request scored update without validating total
  Note over Web: A thrown save leaves Submit enabled. A retry repeats scoring.
  opt Experimental local preview after a non-throwing update
    Web->>API: POST /api/score-sst-preview
    API->>Local: Master uses rules, syntax and Qwen
    Local-->>API: Evidence or degraded state
    API-->>Web: Supported edits and nullable estimate, or error
  end
  opt Separate admin lab
    Web->>API: POST /api/ai/scoring/evaluate
    API->>DB: Check session and admin role
    Note over API,Local: SST only. Local, cloud or full evaluation
    API-->>Web: Diagnostic result and assessment status
  end
```

### Communication rules

- Solid arrows indicate requests or local actions. Dashed arrows are responses. The optional blocks identify conditional paths. Preview is local-only. The ordinary practice request may incur cost before preview starts.
- The login form uses Supabase Auth directly. Email code delivery for registration is separate. Sign-in, profile/role lookup and a question read are logically distinct operations. Public access may skip sign-in.
- A signed audio URL is requested when the SST reference is a storage path. The component requests 3,600 seconds. This is not proof that the bucket policy allows the operation.
- Other traffic includes authenticated WFD bank lookup, plan and booking RPCs, and admin icon operations through Iconify, Ollama and Supabase. See the [service register](07-services.md).
- The browser uses multiple base URL conventions. The admin AI client requires VITE_AI_API_URL. Reverse proxy configuration, production hostnames, SMTP transport and service availability require verification.

A supported edit may be present when the assessment is withheld. The preview gate also rejects unsafe flags. A 23 December mock with a paid-request flag returned HTTP 503. No model ran. The ordinary route still needs a separate client check for missing marks.

On 24 December the isolated client requested a scored update for all nine challenged success bodies. A failed save could leave the ordinary value in state. The sequence shows the successful path. See [submission branches](06-learning.md).

**25 December recovery check.** After a thrown update the next explicit Submit started the ordinary path again for both synthetic marks. A missing item returned null and allowed preview. An exception during the first insert stopped the request before scoring. Counts refer to injected calls only.

**26 December review.** In the isolated submission check, failure to read the list before inserting was treated like an empty list. The mock request still ran. Failure on the update read produced a null update, submitted state and an advisory request. See [recovery evidence](06-learning.md).
