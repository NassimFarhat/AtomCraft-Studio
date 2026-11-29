import type { MouseEvent } from "react";
import { Footer, Text } from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/molecules/BrandLogo";
import { InstallLine } from "@/molecules/InstallLine";
import { registry } from "@/registry";
import { STUDIO_CONFIG } from "@/config/studio-config";

const LINKS = [
  { id: "components", label: "Components", href: "/explorer" },
  { id: "templates", label: "Templates", href: "/templates" },
  { id: "themes", label: "Theme Lab", href: "/themes" },
  { id: "studio", label: "Studio", href: "/studio" },
  { id: "pricing", label: "Pricing", href: "/pricing" },
  { id: "library", label: "AtomCraft UI on GitHub", href: STUDIO_CONFIG.links.github },
  { id: "npm", label: "npm package", href: STUDIO_CONFIG.links.npm },
];

/** The library's Footer. Internal links go through the router instead of reloading the page. */
export function SiteFooter() {
  const navigate = useNavigate();

  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    const anchor = (event.target as Element).closest("a");
    const href = anchor?.getAttribute("href");
    if (!href?.startsWith("/") || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(href);
  };

  return (
    <div className="studio-footer" onClickCapture={onClickCapture}>
      <Footer
        label="Footer"
        brand={
          <div className="studio-footer__brand">
            <BrandLogo />
            <Text size="sm" tone="secondary">
              A studio for {registry.package.name}: explore, compose and export real components.
            </Text>
            <InstallLine />
          </div>
        }
        links={LINKS}
        copyright={`© ${new Date().getFullYear()} AtomCraft. Built with ${registry.package.name} ${registry.package.version}.`}
      />
    </div>
  );
}
