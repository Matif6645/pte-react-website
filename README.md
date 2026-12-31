# PTE Academy project guide

Start with the page you want to change. A React component in a `.jsx` file defines the content and behaviour. The matching `.css` file controls its appearance.

## Where to edit

| Task | Open this location |
|---|---|
| Start React and the browser router | [src/main.jsx](src/main.jsx) |
| Change routes or student and admin access | [src/App.jsx](src/App.jsx) |
| Edit the homepage and its hero video | [src/pages/homepage/](src/pages/homepage/) |
| Find the video, poster and portrait | [src/pages/homepage/assets/](src/pages/homepage/assets/) |
| Edit shared navigation and footer | [src/components/layout/](src/components/layout/) |
| Update reusable controls, filters and loaders | [src/components/shared/](src/components/shared/) |
| Change the student dashboard or class bookings | [src/student/](src/student/) |
| Edit the student practice menu | [src/student/practice/PracticeHome.jsx](src/student/practice/PracticeHome.jsx) |
| Change exercise screens | [Reading](src/practice/reading/) · [Writing](src/practice/writing/) · [Speaking](src/practice/speaking/) · [Listening](src/practice/listening/) |
| Change the common practice layout | [src/practice/shared/PracticeShared.jsx](src/practice/shared/PracticeShared.jsx) |
| Edit admin tools and question management | [src/admin/](src/admin/) |
| Find browser requests for AI scoring | [src/admin/aiScore.js](src/admin/aiScore.js) |
| Find the Express server and AI logic | [src/server/index.js](src/server/index.js) and [src/server/ai/](src/server/ai/) |
| Find database scripts | [supabase/](supabase/) |

## Follow one example

For a reading exercise, begin with the student practice menu. In `src/App.jsx`, look for `PracticeRoute` and `renderPractice` to see which exercise loads. Open the corresponding file in `src/practice/reading/`. Follow its import of `PracticeShared` to learn which controls are common to multiple exercises.

## Run locally

From the project root, run `npm.cmd run dev -- --port 5177` in Windows PowerShell. Run `npm.cmd run build` to check the production frontend. The separate server needs its own dependencies and configuration. Keep credentials out of Git.

## What moved on 1 January 2027

- The four exercise folders now live in `src/practice/` with lowercase names. The exercise wrapper lives in `src/practice/shared/`.
- Header, Footer and Sidebar moved to `src/components/layout/`. The dashboard-specific sidebar remains in `src/student/layout/`.
- The 61 existing tracked snapshots are stored under `archive/backups/` with original relative paths. The previous build log and disabled auth source are under `archive/logs/` and `archive/disabled/`. These are historical copies. Edit active files under `src/`.
- Earlier technical reports are historical snapshots and may reference previous paths. Leave build output in `dist/` and installed packages in `node_modules/` alone.

## Verification

The goal was to group related source files without changing the website. The builds before and after the move produced 79 identical files. The same 120 of 127 tests passed in both runs. Five existing scoring assertions failed and two test files could not load the OpenAI dependency in the test environment.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
