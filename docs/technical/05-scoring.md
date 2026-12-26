# AI scoring pipeline

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](05-scoring.svg) · [API and services](07-services.md)

The Master AI Engine is intended to serve three writing and listening tasks. The current implementation is SST-specific. A task-specific prompt in the ordinary scoring route does not establish a Master integration.

Violet marks key application modules. Teal marks data stores and related modules. Amber indicates experimental use, dashed boxes indicate planned components and red indicates a known failure path. Uncoloured nodes provide context.

```mermaid
flowchart TB
  Student["Student practice"] -->|SST or Essay| Ordinary["POST /api/score-listening"]
  Ordinary --> Prompt["SST or Essay prompt<br/>OpenAI gpt-4o-mini"]
  Prompt --> Result["Ordinary result<br/>Unchecked total · partial local save"]
  Student -->|SWT| Manual["Browser submission<br/>No Master score"]
  Result -->|SST only · local development| Preview["Preview route<br/>Local mode only"]
  Lab["Admin scoring lab<br/>SST only"] --> M
  Preview --> M["Master AI Engine 1.5.0<br/>evaluateMasterSST"]
  Essay["Future Essay adapter"] -.-> M
  SWT["Future SWT adapter"] -.-> M
  M --> Rules["All modes<br/>NLP · LanguageTool · spaCy"]
  M --> Q["Local or full<br/>Ollama + Qwen schema"]
  M --> GPT["Cloud or full<br/>GPT with paid approval"]
  Rules --> Evidence["Validation · confidence · context<br/>Recovery and score resolution"]
  Q --> Evidence
  GPT --> Evidence
  Evidence --> R["SST rubric<br/>Resolved or provisional criteria"]
  R --> D["Diagnostic score if resolved"]
  D --> Gate["Resolver and Master checks<br/>Warnings and service health"]
  Gate -->|Clear| A["Provisional estimate"]
  Gate -->|Review required| W["Assessment withheld"]
  D --> LabOut["Admin lab<br/>Diagnostics and review status"]
  Gate --> LabOut
  Gate --> Safety["Preview filter<br/>Nullable estimate"]
  Evidence -->|Supported spans| Safety
  Safety --> Teacher["AI English Teacher<br/>Advisory practice only"]
  class Ordinary,Prompt core
  class Result,Manual data
  class Preview,Lab,M,Rules,Q,GPT,Evidence,R,D,Gate,A,W,LabOut,Safety,Teacher exp
  class Essay,SWT plan
  classDef core fill:#EDE9FF,stroke:#7044CD,color:#37197A,stroke-width:2px
  classDef data fill:#E3F7F2,stroke:#128575,color:#074F46,stroke-width:1.6px
  classDef exp fill:#FFF3D9,stroke:#BD750B,color:#774410,stroke-width:1.6px
  classDef plan fill:#F4F6FA,stroke:#71819A,color:#344462,stroke-width:1.6px,stroke-dasharray:6 4
  classDef bad fill:#FFF0F0,stroke:#CB4458,color:#8C1A34,stroke-width:1.6px
```

### Integration matrix

| Task | Ordinary student path | Master status | Intended extension |
|---|---|---|---|
| Summarise Spoken Text (SST) | `components/listening/SummarizeSpokenText.jsx` → `admin/aiScore.js` → `server/index.js` → `server/sstPrompt.js`. Maximum 12 in this implementation. | Experimental. Only task accepted in `server/ai/aiRoutes.js`. The local preview uses `server/ai/scoring/sstPreviewRoute.js` after ordinary scoring. | First consumer of shared evidence and targeted practice. |
| Essay Writing | `components/writing/Essay.jsx` calls the ordinary endpoint with `write-essay`. `server/essayPrompt.js` handles assessment. | Planned. No Master Essay adapter or supported lab task. | Separate Essay inputs, rubric, reference checks and acceptance examples. |
| Summarise Written Text (SWT) | `components/writing/SummarizeWrittenText.jsx` calls `admin/submissonStore.js`. No live AI scorer found in that submission path. | Planned. No Master SWT adapter. | Separate SWT constraints and rubric, followed by shared evidence and practice. |

### What can be shared

1. In `server/ai/scoring/`, `masterEngine.js` orchestrates the current SST path. The empty `sst/sstEngine.js` is not the orchestrator. Dependency selection is mode-specific. Cloud and full lab modes require an explicit paid flag and server configuration.
2. `errorValidator.js`, `confidenceEngine.js`, `contextValidator.js` and `engineRecovery.js` provide the starting point for shared checks. Context may involve LanguageTool, the syntax service and optional local inference. The diagram groups related stages and conditional outputs, not an unconditional call sequence.
3. `scoreResolver.js` and `sst/sstRubric.js` are SST-specific. Conflicting criteria can remain unresolved. A single model result can be provisional. Maximum points are 4 content and 2 each for form, grammar, spelling and vocabulary. Zero content or form gates the total. Do not reuse these numbers for Essay or SWT.
4. The preview filters spans and rejects unsafe result flags. It never replaces the ordinary mark. Draft a shared result contract with task identifier, rubric version, supported evidence, uncertainty, timing and usage. Only a separate, approved assessment path should persist marks.

**Availability contract.** `scoreResolver.js:376–458` checks unresolved or partial criteria, consistency warnings and distinct spelling conflicts. `masterEngine.js:298–358` also checks failed or degraded services and recovered context. The lab uses `assessment.score` only when available. Legacy `score` is diagnostic. A supported edit can survive withholding. The benchmark summary cannot establish the final assessment yield. See AI-B02.

**Known issues.** See [SST-B01, SST-B02 and AI-B01](../BUG_REGISTER.md) for punctuation, substring edits and unavailable context checks. The earlier local comparison used synthetic labels with zero teacher-verified cases. No independent GPT benchmark is available.

**Client contract, 24 December.** Synthetic response injection produced an Excellent label for 13/12 and for 12/12 with criteria summing to nine. The check exercised numeric helpers and state transitions only. It makes no claim about model output or the frequency of bad responses.

**25 December paired evidence.** Thirty of 56 draft edits matched supported corrections twice in historical 1.4.0 diagnostics. Twelve matched in just one run. Fourteen matched in neither. A missing correction alone cannot establish mastery. The historical reports do not provide the current assessment decision. See the [AI register](../AI_IMPROVEMENTS.md).

**26 December review.** In 1.4.0 run ce60bd56, only 16 of 30 exact draft totals also matched all criteria. Twelve nonzero totals masked compensating differences and two zero totals masked criterion differences. Keep the rubric breakdown and supporting spans independent from the aggregate. See [analysis](../AI_IMPROVEMENTS.md).
