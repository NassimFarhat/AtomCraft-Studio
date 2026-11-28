import { useMemo, useState } from "react";
import { Button, Heading, Link, Text } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageToc } from "@/molecules/PageToc";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { CatalogueFilters } from "@/organisms/CatalogueFilters";
import { ComponentCatalogue } from "@/organisms/ComponentCatalogue";
import {
  LEVEL_LABELS,
  catalogueComponents,
  filterComponents,
  groupByLevel,
  iconComponents,
  registry,
} from "@/registry";
import type { CatalogueFilter } from "@/registry";
import { useAppDispatch } from "@/store/hooks";
import { uiActions } from "@/features/ui/uiSlice";
import { useEffect } from "react";

const SKIP = [
  { id: "explorer-filters", label: "Skip to search and filters" },
  { id: "explorer-list", label: "Skip to the component list" },
];

/** The full catalogue: search, filter by level and category, keyboard-navigable cards. */
export function ExplorerPage() {
  usePageTitle("Component Explorer");
  const dispatch = useAppDispatch();
  const [filter, setFilter] = useState<CatalogueFilter>({ query: "", level: "all", category: "all" });
  const all = useMemo(() => catalogueComponents(), []);
  const results = useMemo(() => filterComponents(all, filter), [all, filter]);
  const icons = useMemo(() => iconComponents(), []);
  useHashFocus();

  // Tell screen readers how many components match, without moving focus.
  useEffect(() => {
    dispatch(uiActions.announce(`${results.length} component${results.length === 1 ? "" : "s"} shown.`));
  }, [dispatch, results.length]);

  const toc = [
    { id: "explorer-filters", label: "Search and filters" },
    ...groupByLevel(results).map((group) => ({ id: `level-${group.level}`, label: LEVEL_LABELS[group.level] })),
    { id: "explorer-icons", label: `Icons (${icons.length})` },
  ];

  return (
    <div className="studio-container studio-container--wide">
      <SkipBar targets={SKIP} />
      <div className="studio-section">
        <Heading level={1} size="2">
          Component Explorer
        </Heading>
        <Text className="studio-prose" tone="secondary">
          Every component of {registry.package.name} {registry.package.version}: {all.length} entries, found by reading
          the package type declarations. Open one to tune its real props and copy the code.
        </Text>
      </div>
      <div className="studio-with-toc">
        <PageToc items={toc} />
        <div>
          <section id="explorer-filters" aria-labelledby="explorer-filters-heading">
            <SectionHeading sectionId="explorer-filters" name="search and filters" level={2} size={3}>
              Search and filters
            </SectionHeading>
            <CatalogueFilters filter={filter} onChange={setFilter} resultsId="explorer-list" />
            <p role="status" className="studio-muted">
              Showing {results.length} of {all.length} components.
            </p>
          </section>
          <ComponentCatalogue components={results} id="explorer-list" />
          <section id="explorer-icons" aria-labelledby="explorer-icons-heading" className="studio-section">
            <SectionHeading sectionId="explorer-icons" name="icons" level={2} size={3}>
              Icons ({icons.length})
            </SectionHeading>
            <p className="studio-muted">
              Each icon is a component. In compositions use <code>Icon</code> with its <code>name</code> prop.
            </p>
            <ul className="studio-toolbar-row studio-plain-list" aria-label="All icons">
              {icons.map((icon) => (
                <li key={icon.name}>
                  <Button asChild variant="soft" size="xs">
                    <NavLink to={`/components/${icon.name}`}>{icon.name}</NavLink>
                  </Button>
                </li>
              ))}
            </ul>
            <Link asChild>
              <NavLink to="/components/Icon">Open the Icon component</NavLink>
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
