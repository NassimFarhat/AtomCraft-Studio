# AtomCraft Studio: permanent rules

- Packages: `AtomCraft-Shared` (registry, validator, codegen helpers), `AtomCraft-Frontend` (Vite, React, Redux Toolkit, React Router), `AtomCraft-Backend` (NestJS, Prisma/PostgreSQL or SQLite). Details in `PROGRESS.md`.
- The design system is the published `@atomscraft/*` packages (scope with an "s"; `@atomcraft/*` is obsolete). Never recreate, copy or edit library components, and never touch `D:\AtomCraft-UI`.
- Component lists, props and enum values come from the generated registry (`npm run generate:registry` in the frontend). Never hardcode them.
- All composition input (canvas, import, share link, saved project, Gemini) goes through the shared validator.
- Frontend follows Atomic Design (`atoms, molecules, organisms, templates, pages`), Redux for shared state, `useState` for local state, typed hooks, no `any`.
- Gemini key stays in the backend. Never log prompts, tokens or keys. Never commit `.env`.
- No Claude/AI attribution lines in commits or files. Conventional Commits. Push only the Studio branch, never force.
- Run the `atomcraft-verify` skill before committing.
