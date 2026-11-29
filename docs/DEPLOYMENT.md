# Deployment

Nothing here has been deployed or verified on a hosting provider. These are the steps.

## Database (managed PostgreSQL)
Create a database (Neon, Supabase, Railway, RDS...). Set `DATABASE_URL`. For
Supabase on Vercel, use its transaction-pooler URL for `DATABASE_URL` and its
session-pooler URL for `DIRECT_URL`; Prisma uses `DIRECT_URL` for migrations.
Apply migrations with `npx prisma migrate deploy` (script:
`npm run db:migrate`). Migrations are additive and live in
`AtomCraft-Backend/prisma/migrations`.
SQLite (`DATABASE_PATH`) is for development and tests only. There is no automatic SQLite-to-PostgreSQL data copy; the development database holds test data only.

## Backend (Node `^22.22.3 || ^24.15.0 || >=26.0.0`)

Use a Node release that satisfies the backend package's declared engine range.
The locked NestJS toolchain requires Node 22.22.3 or a supported newer LTS line;
Node 22.13 is too old for the current lockfile.
Build `AtomCraft-Shared` first, then in `AtomCraft-Backend`: `npm ci && npm run build && npm run db:migrate && npm run start:prod`.
Required env: `JWT_SECRET` (32+ chars), `DATABASE_URL`, `DIRECT_URL`,
`FRONTEND_ORIGIN` (the exact frontend URL), `NODE_ENV=production`. Optional:
`GEMINI_API_KEY`, `GEMINI_MODEL`. See `.env.example`.
The refresh cookie is `Secure; HttpOnly; SameSite=Lax`. For a frontend and API on different registrable domains use a shared parent domain (for example `app.example.com` and `api.example.com`), or switch the cookie to `SameSite=None`.

## Frontend (Vercel)
Root `AtomCraft-Frontend`, build `npm run build`, output `dist`, env `VITE_API_URL=<backend URL>`. `vercel.json` rewrites all paths to `index.html` for client-side routing. `AtomCraft-Shared` must be built before the frontend (it is a `file:` dependency); in a hosted build run `npm --prefix ../AtomCraft-Shared ci && npm --prefix ../AtomCraft-Shared run build` first, or publish it as a private package.
