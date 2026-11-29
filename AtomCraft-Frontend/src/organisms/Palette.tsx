import { useMemo, useState } from "react";
import { EmptyState, Field, SearchField, Text } from "@atomscraft/react";
import { pathTo } from "@atomcraft-studio/shared";
import type { RegistryComponent } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useRovingTabindex } from "@/hooks/useRovingTabindex";
import { paletteComponents, registry } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export const DRAG_TYPE = "application/x-atomcraft-component";

/** Compound parts that fit the current selection, e.g. TabsTrigger when a Tabs is selected. */
function useContextParts(): RegistryComponent[] {
  const root = useAppSelector((state) => state.composition.present.root);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  return useMemo(() => {
    if (!selectedId) return [];
    const names = new Set<string>();
    for (const node of pathTo(root, selectedId)) {
      const def = registry.byName.get(node.component);
      const family = def?.partOf ? registry.byName.get(def.partOf) : def;
      family?.parts?.forEach((part) => names.add(part));
    }
    return [...names].map((name) => registry.byName.get(name)).filter((def): def is RegistryComponent => Boolean(def));
  }, [root, selectedId]);
}

/**
 * The component library, by category. Click (or Enter) adds a component next to or into
 * the selection; dragging onto the canvas is the pointer alternative.
 */
export function Palette({ onAdd }: { onAdd?: () => void }) {
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState("");
  const parts = useContextParts();
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCategory = new Map<string, RegistryComponent[]>();
    for (const c of paletteComponents()) {
      if (c.partOf || (q && !`${c.name} ${c.category}`.toLowerCase().includes(q))) continue;
      byCategory.set(c.category, [...(byCategory.get(c.category) ?? []), c]);
    }
    return [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [query]);
  const sections: [string, RegistryComponent[]][] = parts.length
    ? [["Parts for the selection", parts], ...groups]
    : groups;
  const count = sections.reduce((total, [, list]) => total + list.length, 0);
  const roving = useRovingTabindex({ count });
  let index = 0;

  return (
    <div className="studio-panel">
      <Field label="Search components">
        <SearchField value={query} onValueChange={setQuery} size="sm" />
      </Field>
      <div className="studio-palette" onKeyDown={roving.onKeyDown}>
        {count === 0 ? <EmptyState title="No match" description="Try another name." /> : null}
        {sections.map(([title, list]) => (
          <div key={title}>
            <Text size="xs" weight="semibold" tone="secondary" className="studio-palette__title">
              {title}
            </Text>
            <ul className="studio-palette-list" aria-label={`${title} components`}>
              {list.map((component) => (
                <li
                  key={component.name}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(DRAG_TYPE, component.name);
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                >
                  <button
                    type="button"
                    {...roving.itemProps(index++)}
                    className="studio-palette-item"
                    title={component.summary}
                    aria-label={`Add ${component.name}`}
                    onClick={() => {
                      dispatch(compositionActions.addComponent({ component: component.name }));
                      onAdd?.();
                    }}
                  >
                    {component.name}
                    <span aria-hidden="true" className="studio-palette-item__add">
                      +
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
