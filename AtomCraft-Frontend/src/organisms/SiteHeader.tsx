import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Header,
  IconButton,
  IconExternalLink,
  IconUser,
  NavItem,
  ThemeSwitcher,
  Tooltip,
} from "@atomscraft/react";
import { NavLink, useNavigate } from "react-router-dom";
import { PLANS } from "@atomcraft-studio/shared";
import { STUDIO_CONFIG } from "@/config/studio-config";
import { logout } from "@/features/auth/authSlice";
import { BrandLogo } from "@/molecules/BrandLogo";
import { GitHubMark } from "@/atoms/GitHubMark";
import { SearchTrigger } from "./GlobalSearch";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const NAV = [
  { to: "/explorer", label: "Components" },
  { to: "/templates", label: "Templates" },
  { to: "/themes", label: "Theme Lab" },
  { to: "/studio", label: "Studio" },
  { to: "/pricing", label: "Pricing" },
] as const;

const EXTERNAL_LINKS = [
  { href: STUDIO_CONFIG.links.github, label: "Open AtomCraft UI on GitHub", mark: "GH" },
  { href: STUDIO_CONFIG.links.npm, label: "Open @atomscraft/react on npm", mark: "npm" },
] as const;

/** The library's Header: brand, navigation (a drawer on small screens), colour mode and account. */
export function SiteHeader() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const links = user ? [...NAV, { to: "/projects", label: "Projects" }] : NAV;

  const externalLinks = EXTERNAL_LINKS.map((link) => (
    <Tooltip key={link.href} content={link.label}>
      <Button asChild variant="ghost" tone="neutral" size="sm" className="studio-header__resource">
        <a href={link.href} target="_blank" rel="noreferrer">
          <span className="studio-header__resource-mark" aria-hidden="true">
            {link.mark === "GH" ? <GitHubMark /> : link.mark}
          </span>
          <span className="studio-header__resource-label">{link.mark === "GH" ? "GitHub" : "Package"}</span>
          <IconExternalLink aria-hidden="true" />
        </a>
      </Button>
    </Tooltip>
  ));

  const account = user ? (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <IconButton label={`Account menu for ${user.displayName}`} variant="ghost" tone="neutral" size="sm">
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
      <Button asChild variant="ghost" tone="neutral" size="sm" className="studio-header__signin">
        <NavLink to="/login">Sign in</NavLink>
      </Button>
      <Button asChild size="sm" className="studio-header__register">
        <NavLink to="/register">Get started</NavLink>
      </Button>
    </>
  );

  return (
    <Header
      id="site-navigation"
      sticky
      navLabel="Main"
      className="studio-header"
      brand={<BrandLogo />}
      actions={
        <>
          <SearchTrigger />
          <ThemeSwitcher compact size="sm" />
          <span className="studio-header__resources" aria-label="AtomCraft resources">
            {externalLinks}
          </span>
          {account}
        </>
      }
    >
      {links.map((link) => (
        <NavItem key={link.to} asChild>
          <NavLink to={link.to}>{link.label}</NavLink>
        </NavItem>
      ))}
      {!user ? (
        <>
          <NavItem key="mobile-login" asChild className="studio-header__mobile-account">
            <NavLink to="/login">Sign in</NavLink>
          </NavItem>
          <NavItem key="mobile-register" asChild className="studio-header__mobile-account">
            <NavLink to="/register">Create account</NavLink>
          </NavItem>
        </>
      ) : null}
    </Header>
  );
}
