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
  IconUser,
  NavItem,
  ThemeSwitcher,
} from "@atomscraft/react";
import { NavLink, useNavigate } from "react-router-dom";
import { PLANS } from "@atomcraft-studio/shared";
import { logout } from "@/features/auth/authSlice";
import { BrandLogo } from "@/molecules/BrandLogo";
import { SearchTrigger } from "./GlobalSearch";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const NAV = [
  { to: "/explorer", label: "Components" },
  { to: "/studio", label: "Studio" },
  { to: "/pricing", label: "Pricing" },
] as const;

/** The library's Header: brand, navigation (a drawer on small screens), colour mode and account. */
export function SiteHeader() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const links = user ? [...NAV, { to: "/projects", label: "Projects" }] : NAV;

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
      <Button asChild size="sm">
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
          {account}
        </>
      }
    >
      {links.map((link) => (
        <NavItem key={link.to} asChild>
          <NavLink to={link.to}>{link.label}</NavLink>
        </NavItem>
      ))}
    </Header>
  );
}
