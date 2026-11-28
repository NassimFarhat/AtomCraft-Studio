# Professor checklist

> **Source.** No React course material was found in `D:\IIT` (it holds `minishop-tp2`, a Java
> project, and `k8s-atelier`). The items below are the ones named in the project brief. If the
> professor's slides add anything, add a row here and a task in `PROGRESS.md`.

Each row maps a requirement to where the Studio demonstrates it.

| # | Requirement | Where it lives |
|---|-------------|----------------|
| 1 | Atomic Design folders | `AtomCraft-Frontend/src/{atoms,molecules,organisms,templates,pages}` |
| 2 | Props, callbacks and default values | Every Studio component takes typed props with defaults and passes callbacks down (`ControlField`, `PropsPanel`, `ExportMenu`, ...) |
| 3 | Redux Toolkit store and slices | `src/store/`, slices in `src/features/{auth,playground,composition,theme,ui}` |
| 4 | `useDispatch` / `useSelector` | Typed hooks `useAppDispatch` / `useAppSelector` in `src/store/hooks.ts` |
| 5 | `redux-persist` with whitelist and `PersistGate` | `src/store/index.ts` (`whitelist: ["auth", "theme"]`), `PersistGate` in `src/main.tsx` |
| 6 | React Router, protected routes, 404 | `src/router/` (`ProtectedRoute`, `NotFoundPage`) |
| 7 | WireMock mappings | `wiremock/mappings/*.json`, base URL from `VITE_API_URL` |
| 8 | `useState` / `useEffect` with cleanup | Local UI state in `useState`; effects only for focus, hash, listeners (each cleans up) |
| 9 | Naming | Components `PascalCase.tsx`, hooks `useX.ts`, slices `xSlice.ts`, one component per file |
| 10 | Code-review criteria | Single responsibility, typed props, no `any`, reusable hooks, no dead code, tests beside the code |
