import { Code, Link, Text } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { registry } from "@/registry";
import { INSTALL_COMMAND } from "@/codegen/generate";

export function SiteFooter() {
  return (
    <footer className="studio-footer" aria-label="Site">
      <div className="studio-container studio-container--wide studio-footer__row">
        <Text size="sm">
          AtomCraft Studio, built on <Code>{registry.package.name}</Code> {registry.package.version}. Install with{" "}
          <Code>{INSTALL_COMMAND}</Code>.
        </Text>
        <nav aria-label="Footer" className="studio-toolbar-row">
          <Link asChild>
            <NavLink to="/explorer">Explorer</NavLink>
          </Link>
          <Link asChild>
            <NavLink to="/studio">Studio</NavLink>
          </Link>
          <Link asChild>
            <NavLink to="/pricing">Pricing</NavLink>
          </Link>
        </nav>
      </div>
    </footer>
  );
}
