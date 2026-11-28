import { Logo } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { BrandMark } from "@/atoms/BrandMark";

/** The library's Logo lockup with the Studio mark, linking home. */
export function BrandLogo() {
  return (
    <NavLink to="/" className="studio-brand" aria-label="AtomCraft Studio home">
      <Logo mark={<BrandMark />}>
        AtomCraft <span className="studio-brand__studio">Studio</span>
      </Logo>
    </NavLink>
  );
}
