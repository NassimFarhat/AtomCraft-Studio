import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Text } from "@atomscraft/react";
import { findNode } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { SectionHeading } from "@/molecules/SectionHeading";
import { ThemeControls } from "@/molecules/ThemeControls";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { PropsPanel } from "./PropsPanel";

/** Props of the selected component, plus the theme of the whole composition. */
export function PropertiesPanel() {
  const dispatch = useAppDispatch();
  const present = useAppSelector((state) => state.composition.present);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const selected = selectedId ? findNode(present.root, selectedId) : undefined;

  return (
    <section id="studio-properties" className="studio-panel" aria-labelledby="studio-properties-heading">
      <SectionHeading sectionId="studio-properties" name="the properties panel" level={2} size={5}>
        Properties
      </SectionHeading>
      <Text size="sm" tone="secondary">
        {selected
          ? `Editing ${selected.component}.`
          : "Nothing selected: showing the root container. Click a component or pick one in the outline."}
      </Text>
      <PropsPanel
        root={present.root}
        selectedId={selectedId}
        idPrefix="studio"
        onPropChange={(id, name, value) => dispatch(compositionActions.updateProp({ id, name, value, at: Date.now() }))}
        onChildrenChange={(id, children) => dispatch(compositionActions.updateChildren({ id, children }))}
      />
      <Accordion type="single" collapsible>
        <AccordionItem value="theme">
          <AccordionTrigger>Theme of the whole composition</AccordionTrigger>
          <AccordionContent>
            <ThemeControls theme={present.theme} onChange={(change) => dispatch(compositionActions.setTheme(change))} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
