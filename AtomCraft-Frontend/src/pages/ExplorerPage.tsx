import { useMemo, useState } from "react";
import { Button, Heading, Text } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { StudioBreadcrumb } from "@/molecules/StudioBreadcrumb";
import { CatalogueFilters } from "@/organisms/CatalogueFilters";
import { ComponentCatalogue } from "@/organisms/ComponentCatalogue";
import { catalogueComponents, filterComponents, iconComponents, registry } from "@/registry";
import type { CatalogueFilter } from "@/registry";

const SKIP = [
  { id: "explorer-search", label: "Skip to search" },
  { id: "explorer-list", label: "Skip to the component list" },
];

/** Overview of the whole package: search, filter and live previews, level by level. */
export function ExplorerPage() {
  usePageTitle(
    "Components",
    "Browse every AtomCraft component with live, type-accurate props and copy-ready TSX or JSX.",
  );
  useHashFocus();
  const [filter, setFilter] = useState<CatalogueFilter>({ query: "", level: "all", category: "all" });
  const all = useMemo(() => catalogueComponents(), []);
  const results = useMemo(() => filterComponents(all, filter), [all, filter]);
  const icons = useMemo(() => iconComponents(), []);

  return (
    <>
      <SkipBar targets={SKIP} />
      <StudioBreadcrumb current="Components" />
      <header className="studio-doc__header">
        <Heading level={1} size="2">
          Components
        </Heading>
        <Text tone="secondary" className="studio-prose">
          All {all.length} components of {registry.package.name} {registry.package.version}, read from the package type
          declarations. Open one to tune its props, or add it straight to the Studio.
        </Text>
      </header>
      <CatalogueFilters filter={filter} onChange={setFilter} resultsId="explorer-list" />
      <p role="status" className="studio-muted">
        {results.length === all.length ? `${all.length} components` : `${results.length} of ${all.length} components`}
      </p>
      <ComponentCatalogue components={results} id="explorer-list" />
      <section id="explorer-icons" aria-labelledby="explorer-icons-heading" className="studio-doc__section">
        <SectionHeading sectionId="explorer-icons" name="icons" level={2} size={4}>
          Icons ({icons.length})
        </SectionHeading>
        <Text size="sm" tone="secondary">
          Each icon is its own component. In compositions use <NavLink to="/components/Icon">Icon</NavLink> with a{" "}
          <code>name</code>.
        </Text>
        <ul className="studio-toolbar-row studio-plain-list" aria-label="All icons">
          {icons.map((icon) => (
            <li key={icon.name}>
              <Button asChild variant="ghost" tone="neutral" size="xs">
                <NavLink to={`/components/${icon.name}`}>{icon.name.replace(/^Icon/, "")}</NavLink>
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
