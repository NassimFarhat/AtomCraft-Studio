# AtomCraft Studio: progress

Updated 2026-11-29. This tracks the Studio audit and implementation pass on the
`main` branch. No package was published, deployed, or released.

## Current architecture

- `AtomCraft-Shared` generates the registry from the published
  `@atomscraft/react@0.3.0` declarations and owns the composition schema,
  validator, sanitizer, tree helpers, AI catalogue, and plan limits.
- `AtomCraft-Frontend` is a Vite/React application using the published
  `@atomscraft/core`, `@atomscraft/css`, `@atomscraft/react`, and
  `@atomscraft/tokens` packages. It uses React Router, Redux Toolkit, and the
  existing AtomCraft primitives only.
- `AtomCraft-Backend` is NestJS with SQLite for development and a Prisma-backed
  PostgreSQL adapter for deployment. It provides authentication, plans,
  compositions, usage limits, and the optional Gemini assistant.
- The dependency direction remains shared registry -> frontend/backend usage;
  Storybook/package code is not copied into Studio and no external component
  library was added.

## Completed in this pass

- Added a first-class `/templates` library page with category filtering,
  accessible result status, full theme-axis controls for every preview, real
  rendered previews, and an Open in Studio flow.
- Expanded the validated template library from four to eight compositions:
  sign-in, pricing, analytics, settings, product launch, contact form, team
  overview, and release status.
- Added a first-class `/themes` Theme Lab. It previews real AtomCraft
  compositions inside `AtomCraftProvider`, exposes mode, colour, density, shape,
  and contrast axes, generates a shareable URL, and provides paste-ready
  provider/theme JSON output.
- Added Templates and Themes to the site header, footer, global search, and
  landing page. The landing page now explains the theme axes and links directly
  into the Theme Lab.
- Renamed the primary navigation entry to Theme Lab and added accessible GitHub
  repository and npm package actions to the navbar, with external-link safety
  and responsive token styling.
- Refined the signed-in Projects page into a constrained dashboard layout with
  plan-usage and build-guidance cards, a clear New composition action, compact
  progress meters, and a responsive saved-compositions section. The navbar now
  uses a real local GitHub SVG mark instead of a text-only badge.
- Refined Pricing with the same readable width, a contained usage card, a
  clearer demo notice, plan comparison section, and FAQ headings without
  unnecessary copy-link controls.
- Added reusable template preview cards and responsive Studio styles using the
  existing semantic AtomCraft tokens and `studio-*` layout classes.
- Refined the Templates theme preview panel into a contained, responsive
  control surface: the five existing AtomCraft controls now form a compact
  two-column layout on medium screens and a single desktop row, removing the
  stretched full-width form while preserving the shared `SelectMenu` and
  `SegmentedControl` behavior.
- Made Theme Lab state site-wide and persistent: the root `AtomCraftProvider`,
  Templates controls, previews, navigation, dialogs, and other shell surfaces
  now read the same Redux-persisted mode, colour, density, shape, and contrast
  preferences. Shared Studio links, export formats, and the default template
  are centralized in `src/config/studio-config.ts` rather than duplicated.
- Removed the remaining Studio CSS literals that were acting as design-token
  values (mask colour, editor dot dimensions, and wide page widths), and added a
  reducer regression test for all persisted theme axes.
- Replaced Studio's native select controls with the published AtomCraft
  `SelectMenu` across Theme Lab, Templates, Explorer filters, component props,
  the landing playground, and theme controls. Updated interaction tests to use
  the real keyboard-accessible listbox menu.
- Made catalogue cards clickable: clicking a preview or card body opens a
  focused component quick view with a live preview, install command, generated
  React usage, full documentation link, and Add to Studio action. Existing title
  links and copy-link actions remain independent.
- Replaced the browser-native card `title` hint with the published AtomCraft
  `Tooltip`, so component documentation affordances use the same hover, focus,
  positioning, and semantic tooltip behavior as the rest of the system.
- Replaced the legacy lightning favicon with the current AtomCraft atom mark,
  added an installable web manifest and Apple touch icon metadata, and added a
  branded page entrance animation plus subtle header-resource and catalogue
  preview motion. All motion remains covered by the existing reduced-motion
  override.
- Replaced native browser title hints on the GitHub and npm navbar actions with
  the published AtomCraft `Tooltip` primitive.
- Reworked the sign-in and registration experience into a branded responsive
  layout with an AtomCraft Studio introduction panel, token-based surface
  treatment, clearer account hierarchy, and an honest low-emphasis Google
  sign-in coming-soon state.
- Added a shared Studio breadcrumb wrapper built from AtomCraft's published
  `Breadcrumb` molecule and applied it to the component catalogue, component
  details, Templates, Theme Lab, Pricing, and Projects pages.
- Kept the existing docs experience: catalogue search, component descriptions,
  anatomy, usage, variants, props, code, install instructions, related
  components, and the composition Studio with layers, responsive canvas,
  undo/redo, export, import, save, and AI entry point.

## Inventory

- 298 generated package definitions from `@atomscraft/react@0.3.0`.
- 300 merged registry entries after Studio intrinsic entries.
- 163 public catalogue root pages, 89 compound parts, and 48 icon definitions.
- Theme axes: 2 modes, 10 colour presets, 3 densities, 3 shapes, and 2
  contrast levels.

## Verification completed

| Area | Result |
| --- | --- |
| Shared registry generation | Passed; 298 package definitions generated |
| Shared build/typecheck/tests | Passed; 23 tests |
| Frontend typecheck/lint | Passed |
| Frontend tests | Passed; 44 tests across 4 files |
| Frontend production build | Passed; Vite reports a large main chunk warning |
| Backend lint/typecheck/build | Passed in the current audit run |
| Backend unit tests | Passed; 3 tests |
| Backend SQLite e2e | Passed; 21 tests |
| Dependency audit | Passed; 0 high-severity vulnerabilities reported by npm audit |
| Component route matrix | Passed; 978/978 checks at 320, 375, 768, 1024, 1440, and 1920px |
| Frontend service | `http://localhost:5173` returns HTTP 200 |
| Backend service | `GET /plans` returns Free and Pro plan data |

The route matrix confirmed the expected heading and route for every public page
and found no document-level horizontal overflow. Automated axe coverage in the
frontend tests found no detected violations on the tested routes. That is not a
claim of WCAG certification: a manual keyboard, screen-reader, and real-browser
contrast pass is still required.

## Known limitations and remaining work

1. The current Node host is 22.16.0 while the package declares Node
   `^22.22.3 || ^24.15.0 || >=26.0.0`; use a supported version before CI or
   release.
2. PostgreSQL has not been exercised in this final local run because Docker is
   not available. Run the deployment/e2e checks against PostgreSQL 17 before a
   public release.
3. Google sign-in is still a documented stub. The Pro switch is a demo and does
   not process payment; production billing is intentionally disabled.
4. Gemini is server-side and configured locally, but the API key was supplied
   in chat. Rotate it before any production use and store the replacement only
   in a secret manager.
5. Manual screen-reader testing, keyboard traversal of every interactive state,
   and a measured colour-contrast matrix remain release gates.
6. The frontend build still reports a main chunk above 1.2 MB. Route lazy
   loading is present, but further vendor/component chunking would improve
   first-load performance.
7. Theme Lab currently controls the supported provider axes; it is not yet an
   arbitrary token editor. The supported axes already apply to the complete
   Studio shell and persist across reloads. Composition share links, a drag/drop
   block library, CLI export, and a visual contrast diagnostic are logical next
   milestones.
8. Repository-wide formatting still contains baseline warnings outside the
   files changed in this pass; all changed files were formatted and the source
   checks pass.

## Running locally

Use the instructions in [README.md](README.md). Start the backend at
`http://localhost:3000`, then the frontend at `http://localhost:5173`. The
development backend currently has a local ignored `.env`; never commit it.

See the full assessment in
[docs/PRODUCTION-AUDIT-2026-11-29.md](docs/PRODUCTION-AUDIT-2026-11-29.md).
