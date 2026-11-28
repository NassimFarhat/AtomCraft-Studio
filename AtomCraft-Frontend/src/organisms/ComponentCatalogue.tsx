import { EmptyState } from "@atomscraft/react";
import type { RegistryComponent } from "@atomcraft-studio/shared";
import { useRovingTabindex } from "@/hooks/useRovingTabindex";
import { ComponentCard } from "@/molecules/ComponentCard";
import { SectionHeading } from "@/molecules/SectionHeading";
import { LEVEL_BLURBS, LEVEL_LABELS, groupByLevel } from "@/registry";

export interface ComponentCatalogueProps {
  components: RegistryComponent[];
  id: string;
}

/**
 * The catalogue, level by level. All cards share one roving tabindex: Tab enters the
 * list once, arrows (and Home, End, Page keys) move between components.
 */
export function ComponentCatalogue({ components, id }: ComponentCatalogueProps) {
  const groups = groupByLevel(components);
  const flat = groups.flatMap((group) => group.components);
  const roving = useRovingTabindex({ count: flat.length, orientation: "both" });

  if (components.length === 0) {
    return (
      <div id={id}>
        <EmptyState
          title="No components match"
          description="Try a shorter search, or clear the level and category filters."
        />
      </div>
    );
  }

  let index = 0;
  return (
    <div id={id} onKeyDown={roving.onKeyDown}>
      {groups.map(({ level, components: group }) => {
        const sectionId = `level-${level}`;
        return (
          <section key={level} id={sectionId} aria-labelledby={`${sectionId}-heading`} className="studio-section">
            <SectionHeading sectionId={sectionId} name={LEVEL_LABELS[level]} level={2} size={3}>
              {LEVEL_LABELS[level]} ({group.length})
            </SectionHeading>
            <p className="studio-muted">{LEVEL_BLURBS[level]}</p>
            <ul className="studio-catalogue" aria-label={`${LEVEL_LABELS[level]} components`}>
              {group.map((component) => {
                const props = roving.itemProps(index++);
                return (
                  <li key={component.name}>
                    <ComponentCard component={component} linkProps={props} />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
