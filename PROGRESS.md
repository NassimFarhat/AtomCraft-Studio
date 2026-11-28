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

## Doing

- Frontend scaffold.

## Next

Explorer, playground, composition studio, codegen and exports, auth, compositions API, AI, plans, tests, accessibility pass.

## Library gaps

1. **No `@default` JSDoc.** Defaults are not discoverable from the declarations, so the props table shows "default" only where an override provides one.
2. **Native `<option>` has no wrapper.** `Select` needs `<option>` children, so the Studio models the two intrinsic elements `option` and `optgroup` itself. A library `SelectOption` would remove this.
3. **No icon prop on `Button`.** Icons go in as children (`<Button><IconPlus /> Add</Button>`).
4. **Compound parts are not declared.** Parts are inferred from names (`TabsTrigger` belongs to `Tabs`); the types carry no relationship.
5. **Required callbacks are not JSON.** `DataTable.getRowId`, `Carousel.slideLabel`, `OnboardingTour.stepLabel` and similar need functions, so the Studio supplies fixed implementations.
6. **Redesign.** Compared `@atomscraft/css@0.3.0` `tokens.css` with the library repo: identical. No gap.

## Persistence choice

Pending (decided when the backend is built).

## Feature log

Filled in as features land.
