# AtomCraft Studio: build the website on top of the published AtomCraft UI library

You are a senior full-stack engineer, UI/UX designer and AI-integration engineer. Build **AtomCraft Studio**: an interactive website where developers explore every component of my published design system, tune its real props live, compose interfaces, generate layouts with Gemini, and export usable code. The Studio is graded as a React course project: the professor reviews the code, so architecture and clean code matter as much as features.

## 0. Hard rules (read first)

1. **Work only inside `D:\AtomCraft-Studio`.** `D:\AtomCraft-UI` (the library source) is read-only for you: you may read it to understand components, never edit, commit to, or publish from it.
2. **Use only the published npm packages.** Never import from `D:\AtomCraft-UI`, never copy library files, never recreate a component the library already has, never add Bootstrap/Tailwind/MUI/etc. for the library's job.
3. **Do not develop new generic atoms/molecules in the library.** If the Studio itself needs a UI piece the library lacks (a canvas toolbar, a property row, a code panel), build it **inside the Studio** by composing existing library components, with layout-only CSS that uses the library's tokens. If a *library-level* need is missing, list it in `PROGRESS.md` under "Library gaps" instead of faking an API.
4. **Git:** work on a branch (`feat/studio`), small Conventional Commits, **local commits only**. Do not push, do not force anything. No `Co-Authored-By:`, `Claude-Session:` or any Claude/AI trace in commit messages or files. I push myself.
5. Never overwrite uncommitted work. Run `git status` in `D:\AtomCraft-Studio` first; if it is dirty, commit or stash it before anything else.
6. Never commit secrets. `.env` is gitignored; ship `.env.example` only.
7. Keep my laptop comfortable: run one heavy process at a time (no dev server + tests + build in parallel), use limited concurrency (`nice`, `--maxWorkers=2`).

## 1. Verified facts (do not re-discover, but do re-check the first one)

- **Package scope is not what I first wrote.** On npm today:
  - `@atomscraft/{react,css,tokens,core}` (note the extra **s**) are at **0.2.0**, the current version.
  - `@atomcraft/{react,css,tokens,core}` (no extra s) are an older **0.1.0**.
  - Run `npm view` on both scopes and use whichever scope holds the latest version (currently `@atomscraft`). The Studio frontend already depends on `@atomscraft/core`. Generated/exported code and install commands must use that exact scope. If the two scopes confuse the product, report it in `PROGRESS.md`; do not publish or rename anything.
- Package exports: `react` exposes only `"."` (ESM, CJS, `index.d.ts`) with peer deps `react>=18`; `css` exposes `"."` (index.css) and `"./tokens.css"`; `tokens` exposes `"."` and `"./tokens.json"`; `core` exposes `"."`. **There is no component manifest**, so discovery must be derived from the type declarations (section 4).
- Studio frontend today = bare Vite **vanilla TypeScript** starter (`main.ts`, counter). It has **no React, Redux, Router**. Studio backend = fresh NestJS starter (Hello World controller, vitest, oxlint). Both are unmodified templates, so converting the frontend to React is expected and allowed.
- The library's theming works through `--ac-*` CSS variables and `data-ac-*` attributes on a root element (mode, theme, density, shape, contrast). Verify the exact attribute names and allowed values in the installed CSS before building the theme controls.

## 2. Phase 0: inspect, then plan (keep it short)

1. `git status`, branch, remote for `D:\AtomCraft-Studio`. `git fetch` only; report if `origin` has commits you lack.
2. Install the four packages in the frontend, read `dist/index.d.ts` and `dist/index.css` to learn the real components, props, variants, sizes, states and themes.
3. Find the professor's course material (probably under `D:\IIT`; if unsure, ask me once). Extract a checklist (Atomic Design folders, props/callbacks/defaults, Redux Toolkit store/slices, `useDispatch`/`useSelector`, `redux-persist` + whitelist + `PersistGate`, React Router with protected routes + 404, WireMock mappings, naming, code-review criteria) into `docs/PROFESSOR_CHECKLIST.md`.
4. Write a one-page plan and a `PROGRESS.md` (done / doing / next / library gaps). Update it as you go. Do not re-read the whole repo repeatedly.
5. Then implement without waiting for approval, unless you are truly blocked (missing credentials, ambiguous course requirement).

## 3. Architecture (follow the professor's structure)

Frontend: React + TypeScript + Redux Toolkit + React Router + Vite, using the existing project layout.

```
src/
  atoms/ molecules/ organisms/ templates/ pages/   # Studio's own compositions of library components
  features/            # RTK slices: auth, playground, composition, ui/theme
  registry/            # generated component catalog + curated overrides (section 4)
  codegen/             # composition -> React TS / React JS / JSON / starter project
  services/            # API client (auth, compositions, ai)
  hooks/ utils/ types/ router/ store/
```

- Local UI state stays in `useState`; shared state (auth user, current composition, undo/redo history, theme) lives in Redux. Persist only what must survive reloads with `redux-persist` (explicit whitelist, `PersistGate`).
- Routes: landing, explorer, component detail/playground, composition studio, my projects, login/register, **protected routes** for playground-save/projects/AI, and a **404** page.
- Single responsibility, typed props, default values, callbacks passed down, reusable hooks, no `any`.
- Respect the professor's WireMock requirement: keep API base URL configurable and provide WireMock mappings for the endpoints the frontend calls, as the course expects.

Backend: NestJS (existing). Modules `auth`, `users`, `compositions`, `ai`. DTO validation (`class-validator` or zod), global exception filter, config via env, CORS limited to the frontend origin, request logging without secrets.

## 4. Component discovery and registry (no hardcoded component list)

- Write a **build-time script** (`pnpm/npm run generate:registry`) that reads the installed package's `dist/index.d.ts` with the TypeScript compiler API and outputs `registry/components.generated.json`: for each exported React component, its name, props (name, type, required, union literals as enum options, default if discoverable, JSDoc), whether it accepts `children`, `asChild`, `ref`, plus compound parts (e.g. `Tabs` / `TabsTrigger` / `TabsContent`).
- A small hand-written `registry/overrides.ts` adds only what types cannot express: category and Atomic level (atom / molecule / organism / layout / template), friendly description, sensible example props and children, which props get which control, and sub-component composition rules. Anything missing from overrides must still work with automatic generic controls, so a component added in a future package version appears without code changes.
- The explorer renders from the registry. Verify against the real package that every exported component is present and that unknown or unsupported components fail gracefully instead of crashing the page.
- Validate in tests that every prop shown in a control exists in the real type, and that no invented prop is ever rendered or exported.

## 5. Features

**Component Explorer.** Search, filter by category/Atomic level, keyboard-navigable list. For each component: name, description, live preview, props table (type, default, required), variants, sizes, states (disabled, invalid, loading, open, ...), usage examples, generated code, copy/download.

**Playground.** Layout: preview | props panel | code panel. Controls by prop type: select/segmented for unions (variant, tone, size), switch for booleans, text, number, children/slot text. Theme controls (mode, theme, density, shape, contrast) drive the library's `data-ac-*` attributes on the preview root. Preview and generated code must always stay in sync (single source of truth: one composition node in state). Reset to defaults, copy code, export config. Editable code view: edits that parse back into the schema update the preview; unparsable edits show a clear inline error and never break the preview.

**Composition Studio.** Component palette (from the registry), canvas, properties panel, tree/outline, code output. Add, remove, duplicate, reorder (drag and **keyboard** move up/down/in/out), nest where the component accepts children, undo/redo, save/load compositions (to the account), rename, delete. Layout containers must come from the library's layout components; if the library has none for a need, record it as a gap.

**Composition format.** One versioned JSON schema is the contract between the canvas, codegen, the AI and storage:

```json
{ "schema": "atomcraft.composition/1", "package": { "name": "@atomscraft/react", "version": "0.2.0" },
  "theme": { "mode": "light", "theme": "default", "density": "comfortable", "shape": "rounded", "contrast": "normal" },
  "root": { "id": "n1", "component": "Stack", "props": { "gap": "md" },
            "children": [ { "id": "n2", "component": "Button", "props": { "variant": "solid", "tone": "primary" }, "children": ["Save"] } ] } }
```

Validate it in one shared validator (registry-driven: component exists, prop exists, value in enum, type matches, child allowed). Use the same validator for user edits, loading saved projects, import, and Gemini output.

**Export: make it effortless for the user, not just "copy JSON".** Offer all of these from one Export menu:
1. Copy code (React + TypeScript), Copy code (React + JavaScript).
2. Download the `.tsx` / `.jsx` file.
3. Download the AtomCraft composition `.json` and Import it back.
4. Download a **runnable starter** (ZIP: Vite + React + the correct npm install command, imports, CSS import, theme attributes, the generated component), so a developer can run it in one command.
5. A **shareable link** for a composition (compact encoded state, or saved-project link for logged-in users).
6. Show the exact install line (`npm i @atomscraft/react @atomscraft/css ...`) with a copy button.

Exported code imports only from the published packages, uses only real props, and never references private library files. Add unit tests that compile generated code with `tsc` for a sample of compositions.

**Gemini assistant (integrated into the playground, not a standalone chatbot).**
- Backend only: `POST /ai/compose` (JWT-protected, rate-limited with `@nestjs/throttler`, DTO-validated, request size limited). The Gemini key lives in the backend env (`GEMINI_API_KEY`, model name configurable via `GEMINI_MODEL`); check the current official Gemini API docs and use the current official SDK and its structured-output mode (JSON schema / `responseSchema`); do not hardcode a model name from memory.
- Prompt = system instruction + a **compact catalog generated from the registry** (allowed components, their props, enum values, children rules) + the user's description + optionally the currently selected node or composition (so "make this button danger and right-aligned" edits the existing composition).
- Ask for the composition JSON schema above. **Validate server-side with the shared validator before returning**; on failure, retry once with the validation errors fed back, then return a clear error. Never return unvalidated output; strip unknown components/props rather than rendering them.
- Return `{ composition, explanation }`; the frontend loads it into the canvas, and the code and JSON panels update from it. The user can then edit, preview and export like any composition. Also support modes: generate new, modify selection, and "explain this composition".
- Loading, cancel, empty, error and rate-limit (429) states in the UI, announced to screen readers. Never log the key or full prompts with user data. Tests use a mocked Gemini client; real calls need my key, which you must not invent.

**Authentication and accounts.** Register/login with hashed passwords (argon2 or bcrypt), JWT (short access token; httpOnly cookie or refresh flow, your best compatible choice, documented), logout, current-user endpoint, route guards on frontend and backend. Google sign-in only if it fits the existing setup and the course requirements; otherwise leave a documented stub. Compositions are stored per user (CRUD), and every query is scoped to the authenticated user (test that user A cannot read or modify user B's compositions). Pick the simplest persistence compatible with the course/project (state your choice and why in `PROGRESS.md`) and keep it behind a repository layer.

## 6. UI/UX and accessibility (acceptance criteria, not suggestions)

- Visual quality comes from using the library's components, tokens and themes well: strong hierarchy, generous spacing, purposeful motion (respect `prefers-reduced-motion`), responsive from phone to wide desktop, dark and light. Do not invent a competing visual identity or a new design system.
- Apply Nielsen's 10 usability heuristics (visible system status, user control with undo, error prevention, recognition over recall, consistency) and WCAG 2.2 AA.
- **Everything is operable with the keyboard alone**: skip link, logical tab order, visible focus, roving tabindex in the component list/tree/tabs, canvas selection and reordering through keyboard shortcuts plus visible buttons (never drag-and-drop only), focus trap and return in dialogs/menus, Escape closes, shortcuts documented and not conflicting with screen readers.
- Semantic HTML, labelled controls, correct ARIA, `aria-live` announcements for add/remove/move/undo and AI results, contrast checked in both modes, error messages tied to fields.
- Automated checks: axe in tests for each main page; manual keyboard walk-through documented in `PROGRESS.md`.

## 7. Verification (run and fix what you broke)

Lint, typecheck, unit tests (registry generation, validator, codegen, reducers, auth guards, ownership), backend e2e (auth, compositions, AI with mocked Gemini, rate limit), production builds of both apps, axe checks. Manually confirm: all package components discovered, controls change preview and code together, composition save/load/undo/redo, every export format works, generated code compiles, AI output is validated, secrets absent from the diff (`git diff` review before each commit).

## 8. Final report (concise)

Implemented features; exact npm packages and versions used; how discovery works; playground, composition and export formats; Gemini flow and safeguards; auth and data ownership; architecture mapped to the professor's checklist; accessibility results; test/lint/build results; library gaps found; git branch and commits (local, unpushed); what I must do (add `GEMINI_API_KEY`, configure Google OAuth if used, push).
