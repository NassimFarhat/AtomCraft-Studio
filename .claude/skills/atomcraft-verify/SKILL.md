---
name: atomcraft-verify
description: Run the full verification (typecheck, tests, lint, builds, git diff review) for AtomCraft Studio before committing or pushing.
---

# Verify

Run one heavy command at a time.

```bash
cd AtomCraft-Shared   && npm run build && npm test
cd AtomCraft-Frontend && npx tsc --noEmit && npx oxlint src tests && npm test && npm run build
cd AtomCraft-Backend  && npx tsc --noEmit && npx oxlint --type-aware src test && npm test && npm run test:e2e && npm run build
```

PostgreSQL check (needs Docker): start `postgres:17-alpine`, set `DATABASE_URL`, `npx prisma migrate reset --force --skip-generate`, then `npm run test:e2e`.

Before committing: `git status`, `git diff --stat`; confirm no `.env`, `data/`, `dist/`, `src/generated` files and no stray duplicated components. Commit with a Conventional Commit message; push only `feat/studio`.
