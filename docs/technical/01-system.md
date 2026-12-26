# System architecture

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](01-system.svg) · [API and services](07-services.md)

React connects directly to Supabase for sign-in and data. Express handles signup, scoring and AI tools. The two paths have different access checks.

Violet marks key application modules. Teal marks data stores and related modules. Amber indicates experimental use, dashed boxes indicate planned components and red indicates a known failure path. Uncoloured nodes provide context.

```mermaid
flowchart TB
  Public["Homepage at /<br/>Skill carousel · learning examples<br/>Visa guide · footer"] --> App
  Student["Student dashboard<br/>Practice · plans · classes"] --> App
  Admin["Admin dashboard<br/>Bank · reviews · bookings · AI"] --> App
  App["React + Vite<br/>Router and role checks"]
  App --> Practice["16 practice views<br/>Reading · Writing · Listening · Speaking"]
  App -->|Auth and direct queries| SB[("Supabase<br/>Auth · Postgres · Storage")]
  Practice -->|Questions and audio| SB
  Practice -->|SST · Essay · SWT · Read Aloud| Local[("Browser storage<br/>Local attempts")]
  Practice -->|Scoring and dictation| API["Node.js + Express<br/>Port 3001"]
  App -->|Signup and admin tools| API
  API -->|Roles and bank lookup| SB
  API --> Mail["Gmail via Nodemailer<br/>Signup codes"]
  API --> GPT["OpenAI<br/>Practice scores and transcription"]
  API --> WFD["Listening evaluator<br/>Write From Dictation"]
  API -->|Lab or local preview| Master["Master AI Engine<br/>SST only today"]
  Master --> Rules["LanguageTool · spaCy<br/>Ollama / Qwen"]
  Master -.->|Cloud or full lab| GPT
  API -.-> Learn["Shared learning<br/>History and targeted exercises"]
  Learn -.-> SB
  class App,API core
  class SB,Local data
  class Master,Rules exp
  class Learn plan
  classDef core fill:#EDE9FF,stroke:#7044CD,color:#37197A,stroke-width:2px
  classDef data fill:#E3F7F2,stroke:#128575,color:#074F46,stroke-width:1.6px
  classDef exp fill:#FFF3D9,stroke:#BD750B,color:#774410,stroke-width:1.6px
  classDef plan fill:#F4F6FA,stroke:#71819A,color:#344462,stroke-width:1.6px,stroke-dasharray:6 4
  classDef bad fill:#FFF0F0,stroke:#CB4458,color:#8C1A34,stroke-width:1.6px
```

### Access and module coverage

| Entry | Current implementation | Boundary |
|---|---|---|
| Homepage | `pages/homepage/PTEHomepage.jsx` mounts `PTEModuleCarousel.jsx` and `PTEVisaRequirements.jsx`. Skill actions use the existing route map. The visa table uses local constants and external links. | The portrait is a JSX import. The footer provides four skill links. Contact, Privacy and Terms are placeholders. Plan previews do not establish purchase or entitlement. |
| Public and student practice | `App.jsx` resolves the same views under `/practice` and `/student/practice`. The student dashboard adds role checks. | Five Reading, two Writing, eight Listening and one Speaking view. Four additional speaking bank types have no dedicated practice view. |
| Student dashboard | `student/StudentDashboard.jsx` coordinates practice, plans and online classes. | Mock exams and the teacher question bank are placeholders. Classes depend on subscription and booking contracts. |
| Administration | `admin/AdminDashboard.jsx` handles questions, essay review, plans, availability, bookings and AI tools. | Admin AI requests use the Express role guard. Direct table access depends on hosted policies. |
| Storage | Browser submissions and reading attempts follow separate paths. | The Supabase reading dropdown path does not establish durable SST history. |
| AI | Ordinary score, listening evaluator and Master lab are distinct. | Icon design and publishing are admin utilities. They do not score answers. |

See the [full architecture map](../ARCHITECTURE.md) for all 20 bank types and the module index. The diagram groups the icon subsystem under admin tools. The dashed cloud route is experimental and requires approval. The dashed learning route is proposed.

**25 December coverage.** The carousel describes 22 question types. Seven are listed under Speaking, where only Read Aloud has a dedicated practice view. Four further speaking types have bank mappings and two appear in the guide alone. The button navigates at skill level. These counts describe local content and routing, without validating external timings.

**26 December review.** The public `#courses` section now illustrates practice, correction and another summary using fixed text. Only the practice routes lead into interactive work. The example has no connection to a learner profile.
