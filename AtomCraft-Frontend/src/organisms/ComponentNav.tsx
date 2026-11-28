import { useMemo, useState } from "react";
import {
  Badge,
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  Text,
} from "@atomscraft/react";
import { NavLink, useLocation } from "react-router-dom";
import { catalogueComponents } from "@/registry";

/** The library's Sidebar listing every component by category, with a quick filter. */
export function ComponentNav() {
  const { pathname } = useLocation();
  const [query, setQuery] = useState("");
  const all = useMemo(() => catalogueComponents(), []);
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCategory = new Map<string, string[]>();
    for (const c of all) {
      if (q && !c.name.toLowerCase().includes(q)) continue;
      byCategory.set(c.category, [...(byCategory.get(c.category) ?? []), c.name]);
    }
    return [...byCategory.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, names]) => ({ category, names: names.sort((a, b) => a.localeCompare(b)) }));
  }, [all, query]);

  return (
    <Sidebar label="Components" collapsible="none" className="studio-docs__sidebar">
      <SidebarHeader>
        <SearchField
          aria-label="Filter components"
          placeholder="Filter components"
          size="sm"
          value={query}
          onValueChange={setQuery}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarItem asChild active={pathname === "/explorer"}>
            <NavLink to="/explorer" end>
              Overview{" "}
              <Badge size="sm" variant="soft">
                {all.length}
              </Badge>
            </NavLink>
          </SidebarItem>
        </SidebarGroup>
        {groups.length === 0 ? (
          <Text size="sm" tone="secondary">
            No component matches “{query}”.
          </Text>
        ) : null}
        {groups.map(({ category, names }) => (
          <SidebarGroup key={category} label={category}>
            {names.map((name) => (
              <SidebarItem key={name} asChild active={pathname === `/components/${name}`}>
                <NavLink to={`/components/${name}`}>{name}</NavLink>
              </SidebarItem>
            ))}
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
