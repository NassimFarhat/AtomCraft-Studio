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
  Logo,
  Select,
  ThemeSwitcher,
} from "@atomscraft/react";
import { NavLink, useNavigate } from "react-router-dom";
import { THEME_NAMES } from "@atomcraft-studio/shared";
import { PlanBadge } from "@/atoms/PlanBadge";
import { logout } from "@/features/auth/authSlice";
import { themeActions } from "@/features/theme/themeSlice";
import type { StudioThemeName } from "@/features/theme/themeSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const NAV = [
  { to: "/explorer", label: "Explorer" },
  { to: "/studio", label: "Studio" },
  { to: "/pricing", label: "Pricing" },
] as const;

/** Site navigation, Studio theme controls and the account menu. */
export function SiteHeader() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const studioTheme = useAppSelector((state) => state.theme.theme);

  return (
    <header className="studio-header">
      <div className="studio-container studio-container--wide studio-header__row">
        <NavLink to="/" className="studio-brand" aria-label="AtomCraft Studio home">
          <Logo>AtomCraft Studio</Logo>
        </NavLink>
        <nav className="studio-header__nav" id="site-navigation" aria-label="Main">
          {NAV.map((item) => (
            <Button key={item.to} asChild variant="ghost" size="sm">
              <NavLink to={item.to}>{item.label}</NavLink>
            </Button>
          ))}
          {user ? (
            <Button asChild variant="ghost" size="sm">
              <NavLink to="/projects">My projects</NavLink>
            </Button>
          ) : null}
        </nav>
        <div className="studio-header__actions">
          <Select
            aria-label="Studio colour theme"
            size="sm"
            value={studioTheme}
            onChange={(event) => dispatch(themeActions.setTheme(event.target.value as StudioThemeName))}
          >
            {THEME_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
          <ThemeSwitcher compact size="sm" />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <IconButton label={`Account menu for ${user.displayName}`} variant="soft" size="sm">
                  <IconUser />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>{user.displayName}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate("/projects")}>My projects</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate("/pricing")}>
                  Plan: {user.plan === "pro" ? "Pro" : "Free"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  tone="danger"
                  onSelect={() => {
                    void dispatch(logout()).then(() => navigate("/"));
                  }}
                >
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
                <NavLink to="/register">Create account</NavLink>
              </Button>
            </>
          )}
          {user ? <PlanBadge plan={user.plan} /> : null}
        </div>
      </div>
    </header>
  );
}
