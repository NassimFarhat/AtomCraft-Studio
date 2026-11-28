import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { catalogueComponents } from "@/registry";

/** Docs-style sidebar: every component of the package, grouped by category, alphabetical. */
export function ComponentNav() {
  const groups = useMemo(() => {
    const byCategory = new Map<string, string[]>();
    for (const component of catalogueComponents()) {
      const list = byCategory.get(component.category) ?? [];
      list.push(component.name);
      byCategory.set(component.category, list);
    }
    return [...byCategory.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, names]) => ({ category, names: names.sort((a, b) => a.localeCompare(b)) }));
  }, []);

  return (
    <nav aria-label="Components" className="studio-docs-nav" id="component-nav">
      <NavLink to="/explorer" end className="studio-docs-nav__link">
        Overview
      </NavLink>
      {groups.map(({ category, names }) => (
        <div key={category} className="studio-docs-nav__group">
          <h2 className="studio-docs-nav__title">{category}</h2>
          <ul>
            {names.map((name) => (
              <li key={name}>
                <NavLink to={`/components/${name}`} className="studio-docs-nav__link">
                  {name}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
