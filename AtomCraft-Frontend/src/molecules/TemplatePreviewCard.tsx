import { Badge, Button, Card, Text } from "@atomscraft/react";
import type { CompositionTheme } from "@atomcraft-studio/shared";
import type { Template } from "@/features/templates/templates";
import { templateComposition } from "@/features/templates/templates";
import { CompositionRenderer } from "./CompositionRenderer";

export interface TemplatePreviewCardProps {
  template: Template;
  theme: CompositionTheme;
  onOpen: (template: Template) => void;
}

/** A real, inert composition preview with the action that opens a fresh copy in Studio. */
export function TemplatePreviewCard({ template, theme, onOpen }: TemplatePreviewCardProps) {
  return (
    <Card asChild variant="outline">
      <article className="studio-template-card" aria-labelledby={`template-${template.id}-heading`}>
        <div className="studio-template-card__preview" inert>
          <CompositionRenderer composition={templateComposition(template, theme)} />
        </div>
        <div className="studio-template-card__body">
          <Badge size="sm" variant="soft" tone="neutral">
            {template.category}
          </Badge>
          <Text id={`template-${template.id}-heading`} weight="semibold">
            {template.name}
          </Text>
          <Text size="sm" tone="secondary">
            {template.description}
          </Text>
          <Button size="sm" onClick={() => onOpen(template)}>
            Open in Studio
          </Button>
        </div>
      </article>
    </Card>
  );
}
