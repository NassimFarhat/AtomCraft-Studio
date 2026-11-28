import { useMemo, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  EmptyState,
  Field,
  IconButton,
  IconPlus,
  SearchField,
  Text,
} from "@atomscraft/react";
import { SectionHeading } from "@/molecules/SectionHeading";
import { LEVEL_LABELS, LEVEL_ORDER, paletteComponents } from "@/registry";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useRovingTabindex } from "@/hooks/useRovingTabindex";
import { useAppDispatch } from "@/store/hooks";

export const DRAG_TYPE = "application/x-atomcraft-component";

/**
 * Components from the registry, grouped by Atomic level. Each can be dragged onto
 * the canvas or added with its button (or Enter), so dragging is never required.
 */
export function Palette() {
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState("");
  const all = useMemo(() => paletteComponents(), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? all.filter((c) => `${c.name} ${c.category}`.toLowerCase().includes(q)) : all;
  }, [all, query]);
  const roving = useRovingTabindex({ count: filtered.length });
  const groups = LEVEL_ORDER.map((level) => ({ level, items: filtered.filter((c) => c.level === level) })).filter(
    (g) => g.items.length > 0,
  );
  let index = 0;

  return (
    <section id="studio-palette" className="studio-panel" aria-labelledby="studio-palette-heading">
      <SectionHeading sectionId="studio-palette" name="the component palette" level={2} size={5}>
        Components
      </SectionHeading>
      <Field label="Search components">
        <SearchField value={query} onValueChange={setQuery} />
      </Field>
      <Text size="xs" tone="secondary">
        Drag onto the canvas, or press Enter or the add button.
      </Text>
      <div className="studio-palette" onKeyDown={roving.onKeyDown}>
        {filtered.length === 0 ? (
          <EmptyState title="No match" description="Try another name." />
        ) : (
          <Accordion
            type="multiple"
            defaultValue={query ? groups.map((g) => g.level) : ["atom", "layout"]}
            key={query ? "searching" : "browsing"}
          >
            {groups.map(({ level, items }) => (
              <AccordionItem key={level} value={level}>
                <AccordionTrigger>
                  {LEVEL_LABELS[level]} ({items.length})
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="studio-palette-list" aria-label={`${LEVEL_LABELS[level]} components`}>
                    {items.map((component) => {
                      const props = roving.itemProps(index++);
                      return (
                        <li
                          key={component.name}
                          className="studio-palette-item"
                          draggable
                          onDragStart={(event) => {
                            event.dataTransfer.setData(DRAG_TYPE, component.name);
                            event.dataTransfer.effectAllowed = "copy";
                          }}
                        >
                          <button
                            type="button"
                            {...props}
                            className="studio-palette-item__name"
                            aria-label={`Add ${component.name}`}
                            onClick={() => dispatch(compositionActions.addComponent({ component: component.name }))}
                          >
                            {component.name}
                          </button>
                          {component.partOf ? (
                            <Text size="xs" tone="secondary">
                              in {component.partOf}
                            </Text>
                          ) : null}
                          <IconButton
                            label={`Add ${component.name}`}
                            size="xs"
                            variant="ghost"
                            tabIndex={-1}
                            onClick={() => dispatch(compositionActions.addComponent({ component: component.name }))}
                          >
                            <IconPlus />
                          </IconButton>
                        </li>
                      );
                    })}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </section>
  );
}
