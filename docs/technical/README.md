# PTE TEST SCORES · Technical atlas

26 December 2026 · Local source review · [Daily report](../DAILY_DEVELOPMENT_REPORT.md) · [Architecture](../ARCHITECTURE.md)

The browser communicates with both Supabase and Express. Ordinary SST and Essay evaluation uses OpenAI. The Master AI Engine supports experimental SST evaluation today. Essay Writing and Summarise Written Text are intended future consumers of shared scoring infrastructure.

| Diagram | Editable Mermaid | Vector preview |
|---|---|---|
| System architecture | [Markdown](01-system.md) | [SVG](01-system.svg) |
| Service communication | [Markdown](02-communication.md) | [SVG](02-communication.svg) |
| File and module dependencies | [Markdown](03-dependencies.md) | [SVG](03-dependencies.svg) |
| Supabase relationships | [Markdown](04-supabase.md) | [SVG](04-supabase.svg) |
| AI scoring pipeline | [Markdown](05-scoring.md) | [SVG](05-scoring.svg) |
| Student submissions and shared learning | [Markdown](06-learning.md) | [SVG](06-learning.svg) |

**26 December review.** Six previews rebuilt offline from the fenced Mermaid source. See the package technical checks for diagram and SVG hashes. The public homepage uses the shared header, the footer, three static learning examples, a four-skill carousel and a static visa guide. Four public skill destinations remain. The scoring and learning diagrams distinguish Master diagnostics, withheld assessments and advisory edits from saved browser results. The learning flow distinguishes read failures, thrown saves and unconfirmed updates. The shared counter crosses both entry graphs. The SST and Essay editors still count by whitespace.

## Supporting registers

- [API and service register](07-services.md) covers 20 Express handlers, three Python endpoints, outgoing calls and six Supabase RPC clients.
- [Unverified dependencies](08-unverified.md) separates missing operational evidence from broken artifacts.
- [Import inventory](imports.tsv) lists 361 relative JavaScript references and one Python dependency, including omitted media and a case mismatch.
- [Bug register](../BUG_REGISTER.md) and [task checklist](../TASK_CHECKLIST.md) track defects and development separately. See [daily progress](../DAILY_PROGRESS.md) and [AI evidence](../AI_IMPROVEMENTS.md).

## Status conventions

| Status | Meaning |
|---|---|
| Implemented | The reviewed source contains the path. Runtime availability is separate. |
| Experimental | Restricted, optional or advisory use. A preview does not replace a mark. |
| Planned | Proposed design without an active integration. |
| Broken | A reproducible failure or invalid supplied artifact. See the specific evidence in the bug register. |
| Unverified | Relevant runtime, policy or dependency evidence is missing. This can apply to any implemented path. |

## Maintenance

After each verified milestone, compare source and route registrations, update the affected Mermaid blocks and regenerate previews locally. Reconcile service status, database evidence, open bugs and checklist entries. Check the source paths, original filename case, graph syntax, SVG readability, internal links, inventory and archive hashes. Keep prior evidence dated. Do not upload source to a renderer. These previews were rendered locally with Mermaid 11.12.2. The Markdown is the editable source.
