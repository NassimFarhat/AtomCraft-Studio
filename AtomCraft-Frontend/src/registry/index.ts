/**
 * Frontend view of the registry: the shared registry plus the helpers the
 * explorer and the studio need (grouping, searching, deep-link ids).
 */
import { NOT_IN_PALETTE, getRegistry } from "@atomcraft-studio/shared";
import type { AtomicLevel, RegistryComponent } from "@atomcraft-studio/shared";

export const registry = getRegistry();
const NOT_IN_PALETTE_SET = new Set<string>(NOT_IN_PALETTE);

export const LEVEL_ORDER: AtomicLevel[] = ["atom", "molecule", "organism", "layout", "template", "other"];

export const LEVEL_LABELS: Record<AtomicLevel, string> = {
  atom: "Atoms",
  molecule: "Molecules",
  organism: "Organisms",
  layout: "Layout",
  template: "Templates",
  other: "Utilities",
};

export const LEVEL_BLURBS: Record<AtomicLevel, string> = {
  atom: "The smallest controls: buttons, inputs, badges, icons and typography.",
  molecule: "Atoms working together: fields, menus, tabs, cards, pickers and alerts.",
  organism: "Complete interface regions: tables, dialogs, navigation, forms and calendars.",
  layout: "Primitives that arrange everything else: stacks, grids and containers.",
  template: "Page-level structure that wires header, sidebar and content together.",
  other: "Providers and low-level utilities.",
};

/** `DataTable` -> `data-table`. Used for stable deep-link ids. */
export const slug = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

export const componentSectionId = (name: string): string => `component-${slug(name)}`;

const isIcon = (c: RegistryComponent): boolean => /^Icon[A-Z]/.test(c.name) && c.name !== "IconButton";

/** Components shown in the catalogue: compound parts are listed under their root. */
export const catalogueComponents = (): RegistryComponent[] =>
  registry.components.filter((c) => !c.partOf && !isIcon(c));

export const iconComponents = (): RegistryComponent[] => registry.components.filter(isIcon);

export interface CatalogueFilter {
  query: string;
  level: AtomicLevel | "all";
  category: string | "all";
}

export function filterComponents(list: RegistryComponent[], filter: CatalogueFilter): RegistryComponent[] {
  const query = filter.query.trim().toLowerCase();
  return list.filter((c) => {
    if (filter.level !== "all" && c.level !== filter.level) return false;
    if (filter.category !== "all" && c.category !== filter.category) return false;
    if (!query) return true;
    const parts = (c.parts ?? []).join(" ");
    return `${c.name} ${c.summary} ${c.category} ${parts}`.toLowerCase().includes(query);
  });
}

export function groupByLevel(list: RegistryComponent[]): { level: AtomicLevel; components: RegistryComponent[] }[] {
  return LEVEL_ORDER.map((level) => ({ level, components: list.filter((c) => c.level === level) })).filter(
    (group) => group.components.length > 0,
  );
}

export const categories = (): string[] =>
  [...new Set(catalogueComponents().map((c) => c.category))].sort((a, b) => a.localeCompare(b));

/** Components the Composition Studio palette offers. */
export const paletteComponents = (): RegistryComponent[] =>
  registry.components.filter((c) => !c.codeOnly && !NOT_IN_PALETTE_SET.has(c.name) && !isIcon(c));
