# AtomCraft Studio

AtomCraft Studio is the visual companion to the AtomCraft React design system. It lets developers browse the published components, try their real props, compose responsive interfaces, inspect the component tree, and export React code or a validated composition document.

The Studio frontend uses `@atomscraft/core`, `@atomscraft/css`, `@atomscraft/react`, and `@atomscraft/tokens`. Its shared registry is generated from the published React package's TypeScript declarations. The Studio application and backend are maintained in this repository, separate from the AtomCraft UI package monorepo.

## What it does

- Browse component descriptions, variants, props, anatomy, usage examples, and import commands.
- Preview components with editable props and theme controls.
- Explore eight validated templates at `/templates`, with category filtering and real previews.
- Tune mode, colour, density, shape, and contrast in the shareable Theme Lab at `/themes`.
- Compose interfaces with drag-and-drop, layers, undo/redo, reusable templates, and responsive canvas sizes.
- Export TSX, JSX, or the validated composition JSON format.
- Save compositions to a user account through the API.
- Use the optional Gemini assistant when a server-side API key is configured.
- Reach the source repository and published npm package directly from the navbar.

The Pro plan switch is a demo only; it does not take payment and is disabled by the API in production. Google sign-in is not implemented. Do not treat either as a production billing or authentication integration.

## Requirements

Use Node `^22.22.3 || ^24.15.0 || >=26.0.0` and npm. The frontend test toolchain and backend NestJS compiler in the lockfiles require newer Node releases than 22.13.

## Run locally

The app has three packages. Build Shared first because Frontend and Backend consume it through a local `file:` dependency.

### 1. Build the shared registry package

```sh
cd AtomCraft-Shared
npm ci
npm run generate:registry
npm run build
```

### 2. Start the backend

In a second terminal:

```sh
cd AtomCraft-Backend
Copy-Item .env.example .env # PowerShell; copy the file manually on other shells
```

Set `JWT_SECRET` in `.env` to a random value of at least 32 characters. The default database is local SQLite. To use PostgreSQL, set `DATABASE_URL` and apply the checked-in migrations as described in [the deployment guide](docs/DEPLOYMENT.md).

Then run:

```sh
npm ci
npm run start:dev
```

The API listens on `http://localhost:3000` by default.

### 3. Start the frontend

In a third terminal:

```sh
cd AtomCraft-Frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The frontend uses `VITE_API_URL` when set and otherwise targets the local API at port 3000.

## Checks

```sh
# Shared
cd AtomCraft-Shared
npm test

# Frontend
cd ../AtomCraft-Frontend
npm run typecheck
npm run lint
npm test
npm run build

# Backend
cd ../AtomCraft-Backend
npm run lint
npx tsc --noEmit
npm test
npm run test:e2e
npm run build
npm audit
```

The end-to-end suite uses SQLite by default. The production PostgreSQL adapter should also be exercised against PostgreSQL before a database-backed release.

## Documentation

- [Authentication model and current provider gaps](docs/AUTH.md)
- [Database, environment, and deployment steps](docs/DEPLOYMENT.md)
- [Development audit and verified results](PROGRESS.md)
