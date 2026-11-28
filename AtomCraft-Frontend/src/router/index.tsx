import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/templates/AppLayout";
import { DocsLayout } from "@/templates/DocsLayout";
import { ComponentPage } from "@/pages/ComponentPage";
import { ExplorerPage } from "@/pages/ExplorerPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PricingPage } from "@/pages/PricingPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { StudioPage } from "@/pages/StudioPage";
import { ProtectedRoute } from "./ProtectedRoute";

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
