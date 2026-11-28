import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  IconUser,
  ThemeSwitcher,
} from "@atomscraft/react";
import { NavLink, useNavigate } from "react-router-dom";
import { PLANS } from "@atomcraft-studio/shared";
import { logout } from "@/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const NAV = [
  { to: "/explorer", label: "Components" },
  { to: "/studio", label: "Studio" },
  { to: "/pricing", label: "Pricing" },
] as const;

/** Site navigation, colour mode and the account menu. */
export function SiteHeader() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  return (
    <header className="studio-header">
      <div className="studio-container studio-container--wide studio-header__row">
        <NavLink to="/" className="studio-brand" aria-label="AtomCraft Studio home">
          <span className="studio-brand__mark" aria-hidden="true" />
          AtomCraft <span className="studio-muted">Studio</span>
        </NavLink>
        <nav className="studio-header__nav" id="site-navigation" aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className="studio-nav-link">
              {item.label}
            </NavLink>
          ))}
          {user ? (
            <NavLink to="/projects" className="studio-nav-link">
              Projects
            </NavLink>
          ) : null}
        </nav>
        <div className="studio-header__actions">
          <ThemeSwitcher compact size="sm" />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <IconButton label={`Account menu for ${user.displayName}`} variant="ghost" size="sm">
                  <IconUser />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  {user.displayName} · {PLANS[user.plan].name}
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate("/projects")}>My projects</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate("/pricing")}>Plan and usage</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem tone="danger" onSelect={() => void dispatch(logout()).then(() => navigate("/"))}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <NavLink to="/login">Sign in</NavLink>
              </Button>
              <Button asChild size="sm">
                <NavLink to="/register">Get started</NavLink>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
