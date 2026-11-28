import { Card, Heading, Link, Text } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { COMPOSITION_SCHEMA, DEFAULT_THEME, createIdFactory, instantiate } from "@atomcraft-studio/shared";
import type { Composition, RegistryComponent } from "@atomcraft-studio/shared";
import { LevelBadge } from "@/atoms/LevelBadge";
import { useInView } from "@/hooks/useInView";
import { useStudioMode } from "@/hooks/useStudioMode";
import { CompositionRenderer } from "./CompositionRenderer";
import { CopyLinkButton } from "./CopyLinkButton";
import { componentSectionId, registry } from "@/registry";

export interface ComponentCardProps {
  component: RegistryComponent;
  /** Props for the primary link, from the parent list's roving tabindex. */
  linkProps: { tabIndex: number; onFocus: () => void; "data-roving-item": string };
}

const previewComposition = (component: RegistryComponent, mode: "light" | "dark"): Composition => ({
  schema: COMPOSITION_SCHEMA,
  package: registry.package,
  theme: { ...DEFAULT_THEME, mode },
  root: instantiate(component.example, createIdFactory()),
});

/** One catalogue entry: name, summary, a live preview rendered when scrolled into view, and a link. */
export function ComponentCard({ component, linkProps }: ComponentCardProps) {
  const { ref, seen } = useInView<HTMLDivElement>();
  const sectionId = componentSectionId(component.name);
  const headingId = `${sectionId}-heading`;

  return (
    <Card asChild variant="outline">
      <article id={sectionId} className="studio-card" aria-labelledby={headingId}>
        <div ref={ref} className="studio-card__preview" aria-hidden="true">
          {seen && !component.codeOnly ? <PreviewSlot component={component} /> : null}
        </div>
        <div className="studio-card__body">
          <div className="studio-toolbar-row">
            <LevelBadge level={component.level} />
            <Text size="xs" tone="secondary">
              {component.category}
            </Text>
          </div>
          <div className="studio-section-heading">
            <Heading id={headingId} level={3} size="5" data-section-heading="" tabIndex={-1}>
              <Link asChild>
                <NavLink to={`/components/${component.name}`} {...linkProps}>
                  {component.name}
                </NavLink>
              </Link>
            </Heading>
            <CopyLinkButton sectionId={sectionId} sectionName={component.name} tabIndex={linkProps.tabIndex} />
          </div>
          <Text size="sm" tone="secondary">
            {component.summary}
          </Text>
          {component.parts?.length ? (
            <Text size="xs" tone="secondary">
              {component.parts.length} parts: {component.parts.join(", ")}
            </Text>
          ) : null}
        </div>
      </article>
    </Card>
  );
}

/** Rendered inert: a preview is for looking at, the playground is for interacting. */
function PreviewSlot({ component }: { component: RegistryComponent }) {
  const mode = useStudioMode();
  return (
    <div inert>
      <CompositionRenderer composition={previewComposition(component, mode)} />
    </div>
  );
}
