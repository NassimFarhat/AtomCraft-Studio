import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/templates/AppLayout";
import { DocsLayout } from "@/templates/DocsLayout";
import { LandingPage } from "@/pages/LandingPage";
import { ProtectedRoute } from "./ProtectedRoute";

const ComponentPage = lazy(() =>
  import("@/pages/ComponentPage").then(({ ComponentPage }) => ({ default: ComponentPage })),
);
const ExplorerPage = lazy(() => import("@/pages/ExplorerPage").then(({ ExplorerPage }) => ({ default: ExplorerPage })));
const LoginPage = lazy(() => import("@/pages/LoginPage").then(({ LoginPage }) => ({ default: LoginPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then(({ NotFoundPage }) => ({ default: NotFoundPage })));
const PricingPage = lazy(() => import("@/pages/PricingPage").then(({ PricingPage }) => ({ default: PricingPage })));
const ProjectsPage = lazy(() => import("@/pages/ProjectsPage").then(({ ProjectsPage }) => ({ default: ProjectsPage })));
const RegisterPage = lazy(() => import("@/pages/RegisterPage").then(({ RegisterPage }) => ({ default: RegisterPage })));
const StudioPage = lazy(() => import("@/pages/StudioPage").then(({ StudioPage }) => ({ default: StudioPage })));
const TemplatesPage = lazy(() =>
  import("@/pages/TemplatesPage").then(({ TemplatesPage }) => ({ default: TemplatesPage })),
);
const ThemeLabPage = lazy(() => import("@/pages/ThemeLabPage").then(({ ThemeLabPage }) => ({ default: ThemeLabPage })));

/**
 * Public: landing, explorer, component playground, studio, pricing, login, register.
 * Protected: saved projects. (Saving and the AI assistant check the session themselves
 * and explain what signing in unlocks, instead of redirecting away from the work.)
 */
export const routes = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        element: <DocsLayout />,
        children: [
          { path: "explorer", element: <ExplorerPage /> },
          { path: "components/:name", element: <ComponentPage /> },
        ],
      },
      { path: "templates", element: <TemplatesPage /> },
      { path: "themes", element: <ThemeLabPage /> },
      { path: "studio", element: <StudioPage /> },
      { path: "pricing", element: <PricingPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "projects", element: <ProjectsPage /> },
          { path: "studio/p/:id", element: <StudioPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routes);
