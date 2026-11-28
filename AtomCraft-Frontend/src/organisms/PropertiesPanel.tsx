import { Heading, Text } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { findNode } from "@atomcraft-studio/shared";
import { LevelBadge } from "@/atoms/LevelBadge";
import { compositionActions } from "@/features/composition/compositionSlice";
import { ThemeControls } from "@/molecules/ThemeControls";
import { registry } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { PropsPanel } from "./PropsPanel";

/**
 * Contextual inspector: the props of the selected component, or, with nothing selected,
 * the composition's theme and the layout of its root container.
 */
export function PropertiesPanel() {
  const dispatch = useAppDispatch();
  const present = useAppSelector((state) => state.composition.present);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const selected = selectedId ? findNode(present.root, selectedId) : undefined;
  const def = selected ? registry.byName.get(selected.component) : undefined;
  const editingRoot = !selected || selected.id === present.root.id;

  const props = (
    <PropsPanel
      root={present.root}
      selectedId={selected?.id ?? present.root.id}
      idPrefix="studio"
      onPropChange={(id, name, value) => dispatch(compositionActions.updateProp({ id, name, value, at: Date.now() }))}
      onChildrenChange={(id, children) => dispatch(compositionActions.updateChildren({ id, children }))}
    />
  );

  return (
    <section id="studio-properties" className="studio-inspector" aria-labelledby="studio-properties-heading">
      {editingRoot ? (
        <>
          <Heading id="studio-properties-heading" level={2} size="5" tabIndex={-1} data-section-heading="">
            Page
          </Heading>
          <Text size="sm" tone="secondary">
            Theme of the whole composition. Select a component to edit its props.
          </Text>
          <ThemeControls theme={present.theme} onChange={(change) => dispatch(compositionActions.setTheme(change))} />
          <Heading level={3} size="6">
            Root layout ({present.root.component})
          </Heading>
          {props}
        </>
      ) : (
        <>
          <div className="studio-panel__header">
            <Heading id="studio-properties-heading" level={2} size="5" tabIndex={-1} data-section-heading="">
              {selected.component}
            </Heading>
            {def ? <LevelBadge level={def.level} /> : null}
          </div>
          {def ? (
            <Text size="sm" tone="secondary">
              {def.summary} <NavLink to={`/components/${def.partOf ?? def.name}`}>Docs</NavLink>
            </Text>
          ) : null}
          {props}
        </>
      )}
    </section>
  );
}
