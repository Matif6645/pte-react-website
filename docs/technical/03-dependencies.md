# File and module dependencies

PTE TEST SCORES · 26 December 2026 · [Technical index](README.md) · [SVG preview](03-dependencies.svg) · [API and services](07-services.md)

Selected import chains. Solid arrows indicate static imports. Dotted arrows identify HTTP calls, a runtime import or shared context rather than static imports.

Violet marks key application modules. Teal marks data stores and related modules. Amber indicates experimental use, dashed boxes indicate planned components and red indicates a known failure path. Uncoloured nodes provide context.

```mermaid
flowchart TB
  Root["main.jsx"] --> App["App.jsx"]
  App --> Home["PTEHomepage.jsx + CSS<br/>Static learning examples"]
  Home --> Carousel["PTEModuleCarousel.jsx + CSS"]
  Home --> Visa["PTEVisaRequirements.jsx + CSS"]
  Home --> Header["Header.jsx + logo"]
  Home --> Footer["Footer.jsx + CSS + logo"]
  Home --> Portrait["atif-homepage.png<br/>Excluded large image"]
  App -.-> Page["SummarizeSpokenText.jsx"]
  App -.-> Essay["Essay.jsx"]
  App -.-> SWT["SummarizeWrittenText.jsx"]
  Page --> Q["practiceQuestions.js"]
  Q --> QS["questionStore.js"]
  Q --> Mapper["listeningQuestions.js"]
  Mapper --> H["questionHelpers.js"]
  Page --> Score["aiScore.js"]
  Essay --> Score
  Page --> Store["submissonStore.js"]
  Essay --> Store
  SWT --> Store
  Page --> Results["AiEvaluationResultSST.jsx"]
  Page --> Teacher["AIEnglishTeacher.jsx"]
  Score -.->|HTTP| Server["server/index.js"]
  Server --> P["sstPrompt.js · essayPrompt.js"]
  Server --> RA["readAloudPrompt.js"]
  P --> Count["utils/wordCount.js"]
  SWT --> Count
  Lab["AIScoringLab.jsx"] --> Count
  Server --> Preview["sstPreviewRoute.js"]
  Preview -.->|Runtime import| Engine["masterEngine.js"]
  Server --> AR["aiRoutes.js"]
  AR --> Controller["controller.js"]
  Controller --> Agent["scoringAgent.js"]
  Agent --> Engine
  Engine --> Logic["errorValidator.js · confidenceEngine.js<br/>contextValidator.js · engineRecovery.js"]
  Engine --> Evaluation["nlpEvaluator.js · qwenEvaluator.js<br/>gptEvaluator.js · syntaxErrorDetector.js"]
  Engine --> Resolver["scoreResolver.js"]
  Resolver --> Rubric["sstRubric.js"]
  Rubric --> Count
  class Page,Server,Count core
  class Engine,Preview,Teacher exp
  class Store,QS data
  classDef core fill:#EDE9FF,stroke:#7044CD,color:#37197A,stroke-width:2px
  classDef data fill:#E3F7F2,stroke:#128575,color:#074F46,stroke-width:1.6px
  classDef exp fill:#FFF3D9,stroke:#BD750B,color:#774410,stroke-width:1.6px
  classDef plan fill:#F4F6FA,stroke:#71819A,color:#344462,stroke-width:1.6px,stroke-dasharray:6 4
  classDef bad fill:#FFF0F0,stroke:#CB4458,color:#8C1A34,stroke-width:1.6px
```

### How to follow the code

Paths start in `Pte/src/`. See the [complete relative import index](imports.tsv) for original case, paths and evidence. Grouped boxes represent multiple targets. The spelling `admin/submissonStore.js` is intentional.

| Boundary | Files and dependency |
|---|---|
| UI | `components/PracticeShared.jsx`, `components/listening/SummarizeSpokenText.jsx`, `AiEvaluationResultSST.jsx`, `AiEvaluationResultSST.css` and `AIEnglishTeacher.jsx`. Shared styles and component-local styles both affect feedback. |
| Bank and identity | `admin/questionStore.js` uses `admin/supabaseClient.js`. `admin/questionMappers/listeningQuestions.js` uses `questionHelpers.js`. `student/studentAuth.js` bridges email signup and Auth. |
| Admin and shared code | `admin/ai/AIScoringLab.jsx` uses the admin API client. `server/ai/scoring/sst/nlpEvaluator.js` and browser code depend on `utils/answerAnalysis/answerAnalyzer.js` outside the server subtree. |
| Local models | `server/ai/scoring/sst/qwenEvaluator.js` imports `server/ai/models/ollama.js` and `qwenResponseDecoder.js`. `syntaxErrorDetector.js` uses `syntaxEvaluator.js`. HTTP crosses to `AI-Tools/syntax-service/syntaxEngine.py`, which imports `grammarRules.py`. |
| Listening | `server/listeningAI/listeningRoutes.js` uses `masterListeningAI.js`, which imports `taskRouter.js`. This router is distinct from `server/ai/scoring/masterEngine.js`. |
| Packaging | `Pte/package.json` and `Pte/src/server/package.json` have separate lockfiles. See [unverified dependencies](08-unverified.md) for assets, path case and Python runtime limits. |

The index covers literal relative JavaScript imports including CSS and media targets, the local Python import and both homepage component and CSS pairs. The carousel and visa guide have no service imports. There are 362 references including one Python import. The compact footer has no current dashboard caller. Seven linked media files are outside this export. It excludes computed paths, package internals, network lookups and database calls. An import does not establish that a route is enabled.

The five counter imports are the two prompts, the Master rubric, SWT and the scoring lab. The SST and Essay editors still use their own counters. See [SST-B01](../BUG_REGISTER.md).

**26 December review.** `pages/homepage/PTEHomepage.jsx:26–69,131–211` defines and renders `LEARNING_STEPS`. Its stylesheet adds the `pte-lp` selectors. The previous import graph is unchanged. The example does not import the shared submission store or scoring services.
