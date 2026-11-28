# WireMock

Mock API for the frontend, so it can be built and demonstrated without the NestJS backend.

```bash
docker run --rm -p 8080:8080 -v "${PWD}/wiremock:/home/wiremock" wiremock/wiremock
# in AtomCraft-Frontend
echo VITE_API_URL=http://localhost:8080 > .env.local
npm run dev
```

Every endpoint the frontend calls has a mapping in `mappings/atomcraft-api.json`: plans, auth (register, login,
refresh, logout), users/me, plan change, compositions CRUD and `POST /ai/compose`. Responses use the same JSON
shapes as the real API. The base URL is read from `VITE_API_URL` (default `http://localhost:3000`).
