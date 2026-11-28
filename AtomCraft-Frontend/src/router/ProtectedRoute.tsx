import { Spinner } from "@atomscraft/react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

export interface ProtectedRouteProps {
  /** Where unauthenticated visitors are sent. */
  redirectTo?: string;
}

/**
 * Guards a group of routes. While the silent session restore is running it shows
 * a spinner (never a flash of the login page); afterwards a guest is redirected,
 * and the original location is kept so login can send them back.
 */
export function ProtectedRoute({ redirectTo = "/login" }: ProtectedRouteProps) {
  const user = useAppSelector((state) => state.auth.user);
  const restored = useAppSelector((state) => state.auth.restored);
  const location = useLocation();

  if (!restored && !user) {
    return (
      <div className="studio-container studio-section" role="status">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  if (!user) return <Navigate to={redirectTo} replace state={{ from: `${location.pathname}${location.search}` }} />;
  return <Outlet />;
}
