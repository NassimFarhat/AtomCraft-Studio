# AtomCraft Studio: progress

Branch `feat/studio`. Local commits only; nothing is pushed.

## Plan (one page)

**Users and goals.**
- *Developer exploring the library:* find a component, tune real props, copy code. Fewest steps: land on the explorer, type in search, tweak a control, copy.
- *Developer composing a screen:* drag or add components, edit properties, undo, export a runnable project.
- *Developer in a hurry:* describe a layout to Gemini, apply it, edit it, export it.

**Architecture.**
- `AtomCraft-Shared`: composition schema, registry generator and merged registry, the single validator, tree helpers, AI catalog, plan definitions. Built to `dist` and consumed by both apps, so the frontend and the backend validate with the same code and the same data.
- `AtomCraft-Frontend`: Vite, React, TypeScript, Redux Toolkit, React Router, `@atomscraft/*` only.
- `AtomCraft-Backend`: NestJS (`auth`, `users`, `compositions`, `ai`, `plans`).
- `wiremock/`: mappings for every endpoint the frontend calls.

**Decisions.**
- Registry lives in Shared (not in the frontend `src/registry`) because the backend needs it to validate AI output. The frontend `src/registry` only adds UI-specific presentation.
- Installed `@atomscraft/*` `0.3.0`, the latest on npm (the brief said 0.2.0; 0.3.0 was published afterwards).
- Theme `"default"` in the brief's sample does not exist. The installed CSS defines `indigo, blue, cyan, emerald, fuchsia, mono, orange, rose, teal, violet`; the default is `indigo`. A test compares these lists with the installed `tokens.css`.
- Persistence: see "Persistence choice" below.

## Done

- Phase 0: repo clean, branch `feat/studio` created, `origin` has no newer commits, packages installed.
- `AtomCraft-Shared`: registry generator (TypeScript compiler API over `dist/index.d.ts`), 298 components discovered, overrides, validator, sanitizer, tree helpers, catalog, plans. 23 tests passing.

- Frontend: Redux store (persist whitelist auth.user + theme, PersistGate), API client with silent refresh, codegen (TSX/JSX, JSON, starter ZIP, share link) with a code-to-composition parser. 9 codegen tests pass, including a real tsc compile of every component example and a round trip of all examples.
- Frontend UI: landing, explorer (roving-tabindex catalogue, deep links, TOC, skip bars), component playground, composition studio (palette, canvas, outline, properties, add dialog, undo/redo, keyboard shortcuts), pricing, auth, projects, AI assistant popup, upsell dialog, 404. Typechecks and renders in the browser; not yet axe-tested or walked through with a keyboard.
- Backend (partial, NOT compiled or tested yet): config, SQLite database module, plans, users repository/service, compositions repository/service/controller.

## Doing

- Backend: auth (argon2, jose JWT, refresh cookie), users controller, usage/quota, AI module, exception filter, configureApp, AppModule wiring.

## Next

Finish and test the backend (e2e: auth, ownership, AI with a mocked Gemini client, 429, free quota, guest blocked), frontend reducer/guard/axe/deep-link tests, WireMock mappings in wiremock/, lint and format, production builds, keyboard walk-through, remaining component summaries.

## Library gaps

1. **No `@default` JSDoc.** Defaults are not discoverable from the declarations, so the props table shows "default" only where an override provides one.
2. **Native `<option>` has no wrapper.** `Select` needs `<option>` children, so the Studio models the two intrinsic elements `option` and `optgroup` itself. A library `SelectOption` would remove this.
3. **No icon prop on `Button`.** Icons go in as children (`<Button><IconPlus /> Add</Button>`).
4. **Compound parts are not declared.** Parts are inferred from names (`TabsTrigger` belongs to `Tabs`); the types carry no relationship.
5. **Required callbacks are not JSON.** `DataTable.getRowId`, `Carousel.slideLabel`, `OnboardingTour.stepLabel` and similar need functions, so the Studio supplies fixed implementations.
6. **Redesign.** Compared `@atomscraft/css@0.3.0` `tokens.css` with the library repo: identical. No gap.

## Persistence choice

SQLite through Node's built-in node:sqlite (Node 22.13+), behind abstract repository classes. No server and no native build.

Gemini note: the installed @google/genai 3.6.1 exposes ai.models.generateContent with config.responseJsonSchema. A docs read reported a newer interactions API and model names that I could not verify; the plan is to call generateContent behind a GeminiClient interface, ask for {explanation, compositionJson} as the structured output, and take the model from GEMINI_MODEL.

## Feature log

Filled in as features land.
