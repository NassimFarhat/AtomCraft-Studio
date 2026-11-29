# AtomCraft Studio — production audit

Date: 2026-11-29  
Scope: `studio/AtomCraft-Studio` only  
Target: a branded, package-driven component documentation and composition
experience inspired by the information architecture of Shadcn Studio, while
remaining an AtomCraft implementation.

## Executive verdict

AtomCraft Studio is now a strong local release candidate for the core browse,
learn, theme, compose, and export workflows. It is not yet ready for public
deployment as a complete commercial product because PostgreSQL deployment,
Google authentication, billing, manual accessibility verification, secret
rotation, and performance hardening remain open.

The important boundary is intact: Studio consumes the real `@atomscraft/*`
packages and generated declarations. It does not import Radix, shadcn/ui, Base
UI, or another external component library.

## Reference review: Shadcn Studio

The review used the public product pages for [Shadcn Studio](https://shadcnstudio.com/),
its [component catalogue](https://shadcnstudio.com/components), [Theme
Generator](https://shadcnstudio.com/theme-generator), [Blocks](https://shadcnstudio.com/blocks),
[Builder](https://shadcnstudio.com/builder), and a representative [component
documentation page](https://shadcnstudio.com/docs/components/accordion).

The strongest patterns worth carrying over are:

- a clear global information architecture for components, themes, blocks,
  templates, and builder workflows;
- category/index pages that make a large library scannable;
- documentation pages that combine breadcrumbs, description, live preview,
  variants, code, and implementation guidance;
- a theme workflow where a user can change visual axes and reuse the result;
- an explicit builder path from search to composition, preview, and export.

AtomCraft’s meaningful distinction is package truth: the catalogue is generated
from AtomCraft’s published TypeScript declarations, previews use the real
components, props are typed from the registry, and composition JSON is validated
before it can be rendered or sent to the AI route.

## What was implemented

### Product information architecture

- `/` introduces the product, shows a real interactive hero example, exposes
  the catalogue, templates, capabilities, and Theme Lab, and keeps the brand
  centred on AtomCraft rather than presenting a generic component copy.
- `/explorer` remains the searchable catalogue entry point.
- `/components/:name` provides Preview, Code, Usage, Anatomy, Props, Variants,
  Related, installation, and generated example guidance.
- `/templates` is now a dedicated template discovery page with category
  filtering and real previews.
- `/themes` is now a dedicated Theme Lab with URL-persisted configuration and
  provider/export output.
- Theme Lab preferences now also write to the persisted Studio Redux state. The
  root `AtomCraftProvider` applies those preferences to the complete shell, and
  the Templates page uses the same state for its preview controls, so changing
  colour, mode, density, shape, or contrast is not limited to one preview.
- Studio filters and inspectors use the published AtomCraft `SelectMenu`
  primitive rather than browser-native select controls, keeping the menu
  surface, focus behavior, and keyboard interaction consistent with the design
  system.
- Catalogue cards open a component quick view with a live preview, install
  command, generated usage code, full docs link, and direct Add to Studio
  action; the existing title and copy-link actions remain separate.
- The component-card documentation hint uses AtomCraft `Tooltip` rather than a
  browser-native `title` attribute, so hover and keyboard focus stay within the
  design-system interaction model.
- Internal library and account surfaces use one shared Studio breadcrumb built
  from AtomCraft's `Breadcrumb` molecule, with proper current-page semantics.
- The Studio now ships the current AtomCraft atom favicon, web manifest, and
  Apple touch icon metadata. Route content, header resource actions, and
  clickable catalogue previews have restrained token-driven motion, while the
  existing reduced-motion rule disables all animation and transitions.
- GitHub and npm navbar actions use the published AtomCraft `Tooltip` instead
  of native browser title popups, keeping the interaction language consistent.
- The navbar calls the destination “Theme Lab” and exposes accessible GitHub
  repository and npm package actions without hiding the destinations behind
  ambiguous icons.
- The signed-in Projects page is constrained to a readable dashboard width and
  separates usage, guidance, and saved compositions into responsive cards. The
  GitHub action uses a local SVG mark because the published AtomCraft icon set
  does not contain a GitHub brand icon.
- Pricing uses the same constrained rhythm, with usage grouped in a card,
  clearer plan comparison spacing, and FAQ headings that do not expose an
  unnecessary copy-link control in an account workflow.
- `/studio` remains the composition workspace with palette, layers, canvas,
  inspector, responsive preview widths, undo/redo, import/export, save, and AI
  entry point.

### Design system alignment

- New presentation surfaces use the existing AtomCraft semantic variables and
  component primitives rather than raw palette values.
- Theme selection is provider-driven and shared by previews, templates, and
  Theme Lab. Mode, colour preset, density, shape, and contrast are all visible
  controls where relevant.
- Studio links, export formats, and the default template are centralized in a
  typed configuration module; the remaining literal values in template data
  are intentional demo fixtures, not styling or application state.
- Layouts use responsive grids, logical spacing, contained preview stages, and
  mobile navigation. Wide data such as props remains inside deliberate scroll
  regions.
- Motion is already disabled for reduced-motion users in the existing Studio
  shell; new navigation surfaces preserve skip links and labelled regions.

### Accessibility and interaction quality

- Added skip targets to the new template and theme pages.
- Added labelled sections, live result counts, radio semantics for colour
  presets, accessible controls, and heading-level corrections in Theme Lab.
- Existing component docs and Studio work continue to use native keyboard
  controls, focus management, provider messages, and AtomCraft ARIA contracts.
- Automated axe checks report zero detected violations for the covered routes;
  this remains evidence, not certification.

## Coverage and evidence

The generated registry contains 298 definitions from `@atomscraft/react@0.3.0`.
The merged Studio registry contains 300 entries, including intrinsic Studio
entries. The public catalogue currently exposes 163 root pages, with 89
compound parts and 48 icon definitions represented in the registry.

The live route matrix checked every public root page at six widths:

| Width | Purpose |
| ---: | --- |
| 320px | smallest supported phone layout |
| 375px | common phone layout |
| 768px | tablet breakpoint |
| 1024px | compact desktop/tablet boundary |
| 1440px | standard desktop |
| 1920px | wide desktop |

Result: **978/978 route checks passed**, with expected route, component heading,
and no document-level horizontal overflow.

The new `/templates` and `/themes` flows were also exercised in the browser:
category filtering, template opening, theme URL state, preset changes, provider
code updates, and mobile overflow checks all behaved as expected.

## Engineering verification

- Shared generation, build, typecheck, and 23 tests passed.
- Frontend typecheck, lint, 44 tests, and production build passed.
- The frontend build includes the favicon and manifest assets and passed after
  the motion and interaction polish pass.
- Backend lint, typecheck, build, 3 unit tests, and 21 SQLite e2e tests passed.
- `npm audit --audit-level=high` reported zero vulnerabilities in the audited
  Studio packages.
- The frontend and backend are currently running locally and responded during
  the final smoke check.

The frontend build reports a large main chunk (above 1.2 MB before gzip). The
application already lazy-loads routes; the next performance pass should split
registry-heavy and editor-only code further.

## Gaps before public production

### High priority

- Run database migrations and the full e2e suite against PostgreSQL 17.
- Configure real Google OAuth, production cookies, trusted origins, monitoring,
  and deployment secrets.
- Rotate the Gemini key that was pasted into the development conversation; use a
  secret manager for the replacement.
- Complete a manual WCAG 2.2 AA pass: keyboard-only workflows, focus visibility,
  screen reader announcements, reduced motion, zoom/reflow, and measured colour
  contrast in light/dark themes.

### Medium priority

- Add a visual contrast diagnostic to Theme Lab.
- Add composition share URLs and a versioned persisted composition format.
- Add a block/section library and a clearer drag/drop insertion affordance.
- Split the registry/editor bundles and add performance budgets to CI.
- Improve generic component descriptions where the package declarations do not
  provide JSDoc.

### Later product expansion

- Add CLI/export starter projects and optional Storybook integration guidance.
- Add team collaboration, comments, and review history after auth/billing are
  real rather than demo flows.
- Add an arbitrary token editor only if it can preserve semantic-token safety;
  the current provider-axis approach is safer for the first release.

## Files and operating notes

- Local development steps: [README.md](../README.md)
- Current status: [PROGRESS.md](../PROGRESS.md)
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
- Authentication limitations: [AUTH.md](AUTH.md)

No deployment, npm publish, or release-state change was performed as part of
this audit. The implementation changes are committed and pushed separately in
the Studio repository after verification.
