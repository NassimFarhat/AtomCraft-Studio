# AtomCraft Studio: progress

Branch `feat/studio`. See `CLAUDE.md` for permanent rules and `.claude/skills/` for the workflow and verify skills.

## Architecture
- `AtomCraft-Shared`: registry generator (TypeScript compiler API over the published `@atomscraft/react` types, 298 components), merged registry, the single validator and sanitizer, tree helpers, insertion rules, AI catalog, plans.
- `AtomCraft-Frontend`: Vite, React, TypeScript, Redux Toolkit (`redux-persist` whitelist `auth.user`, `theme`), React Router with protected routes and 404, Atomic Design folders.
- `AtomCraft-Backend`: NestJS 12. Modules: auth, users, plans, usage, compositions, ai. Storage behind abstract repositories: PostgreSQL through Prisma when `DATABASE_URL` is set, SQLite (`node:sqlite`) otherwise.
- `wiremock/`: mappings for every endpoint the frontend calls.
- Package scope is `@atomscraft/*` (with an "s"), version 0.3.0. `@atomcraft/*` is an obsolete line and is not used.

## Completed
1. Shared package, registry generation, validator, 23 tests.
2. Frontend: explorer, playground (preview, props, code both ways, theme), composition studio (palette, canvas, outline, properties, add dialog, undo/redo, keyboard shortcuts, drag and drop), export menu (TSX, JSX, JSON, import, install line), pricing and mock upgrade, auth, projects, AI popup, upsell dialog, deep links with focus, skip links and in-page TOC.
3. Backend: argon2id passwords, JWT access token plus rotating refresh cookie (race grace), global guard, ownership-scoped repositories, plan limits, atomic daily AI quota with refund on failure, Gemini compose with structured output, one retry with validation feedback, sanitizer, throttling, uniform error shape, request logging without bodies.
4. PostgreSQL via Prisma: schema and initial migration in `prisma/`. The same 18 e2e tests pass on both SQLite and PostgreSQL 17 (Docker).
5. WireMock mappings, deployment and auth docs, `.env.example` files, `vercel.json`.
6. UX redesign (audit of the whole frontend): docs-style component pages (sidebar of every component by category, Preview/Code tabs, installation, variants, props); Studio workspace with a Components/Layers sidebar, a canvas with a contextual selection bar, a contextual inspector (page theme and root layout when nothing is selected) and a code dock that opens on demand; neutral Studio chrome (`mono` theme) so library components stand out; props panel shows only real, useful props (curated DOM attributes under "More attributes", text only where it means something); export reduced to React (TSX/JSX) and composition JSON (ZIP starter, share link, `jszip` and `lz-string` removed); header simplified; committed log file removed from git.

7. Design pass 2: the chrome now uses the library's own Header (with NavItem and mobile drawer), Sidebar (SidebarProvider, SidebarGroup, SidebarItem, mobile Sheet) for the component docs, Footer, Logo with a new Studio mark (`atoms/BrandMark.tsx`) and Carousel. New landing page: interactive hero playground (real Button props and code), component marquee, Stat cards, template Carousel, bento features, catalogue by level, call to action; scroll-reveal and entrance motion that switches off with `prefers-reduced-motion`. Templates feature (`features/templates`: sign-in, pricing, analytics, settings; validated by a test) available on the landing page and on the empty canvas. Canvas preview widths (desktop, tablet, mobile). Studio accent: `violet`. Mobile header overflow fixed.

8. Design pass 3: syntax-highlighted code editor (`molecules/CodeEditor`: line numbers, file tab, editable, native textarea underneath for accessibility) used for generated code, JSON, imports and usage; component pages gain Usage (paste-ready example), Anatomy (parts with descriptions) and Related sections; descriptions for every component (26 written, compound parts described from their role); site-wide search with the library CommandPalette (Ctrl+K, mounted once); secondary buttons use the `neutral` tone for readable contrast in light mode; footer copyright centred.

## Commands run (all passing at the last commit)
- Shared: `npm run build`, `npx vitest run` (23 tests).
- Frontend: `npx tsc --noEmit`, `npx oxlint src tests` (1 warning, 1 in a test), `npx vitest run` (24 tests: codegen with a real `tsc` compile of every component example, round trip of every example, reducers, route guards, deep-link focus, code editing errors, axe on `/`, `/explorer`, `/components/Button`, `/studio`, `/pricing`, `/login`, `/register`, 404), `npm run build`.
- Backend: `npx tsc --noEmit`, `npx oxlint --type-aware src test`, prettier check, `npx vitest run` (3), `npm run test:e2e` (18, on SQLite and on PostgreSQL), `npm run build`.
- Live check on real servers (browser): register, redirect to Studio, add two components (siblings), save, reload, session restored from the cookie, project listed with usage. This found and fixed two bugs the tests missed (NestJS Observe wrapping `DatabaseSync`; refresh-token race under React StrictMode).

## Not verified (honest limits)
- A real Gemini call: no key was available. The client is isolated behind `GeminiClient` and tested with a fake. Uses `@google/genai` 3.6.1 `generateContent` with `responseJsonSchema`. Default model `gemini-3.5-flash-lite` came from a docs read and must be checked against your key; set `GEMINI_MODEL`.
- Deployment: nothing is deployed. `docs/DEPLOYMENT.md` lists the steps.
- Axe runs in jsdom without colour contrast; contrast was not measured. A manual keyboard walk-through of every page has not been done.
- Reopening a saved project by clicking "Open" was not clicked in the browser (covered by the e2e API test and the route).

## Remaining
- Google sign-in (documented stub, `docs/AUTH.md`).
- Real contrast audit in both modes; manual screen-reader pass.
- Component descriptions: many are generic one-liners (the library has no component JSDoc).
- Code-split the 1.5 MB frontend bundle (lazy routes).
- Default values in the props table ("not declared": the library has no `@default` JSDoc).
- Copy of the development SQLite data to PostgreSQL is not provided (development data is disposable).

## Exact next action
Provide a `GEMINI_API_KEY`, run the backend with it, and test `POST /ai/compose` from the AI popup; then deploy following `docs/DEPLOYMENT.md`.

## Library gaps
1. No `@default` JSDoc, so defaults are not discoverable.
2. `Select` needs native `<option>` children; the Studio models `option` and `optgroup` itself.
3. No icon prop on `Button`; icons go in as children.
4. Compound parts are not declared in types; inferred from names.
5. Required callbacks (`DataTable.getRowId`, `Carousel.slideLabel`, `OnboardingTour.stepLabel`) need functions, so the Studio supplies fixed implementations.
6. `ListboxContent` and `ListboxItems` need a hook value, so they are code-only.
7. `CommandPalette` renders stale items when commands use many `group` values while filtering; the Studio uses two groups to avoid it.
8. Ghost and outline Buttons with the default `primary` tone are pale in light mode with the `violet` theme; the Studio uses `tone="neutral"` for secondary actions.
9. Redesign check: `@atomscraft/css@0.3.0` tokens are identical to the library repo.