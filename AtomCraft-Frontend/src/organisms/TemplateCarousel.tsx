import { Button, Carousel, Text } from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { compositionActions } from "@/features/composition/compositionSlice";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";
import type { Template } from "@/features/templates/templates";
import { useStudioMode } from "@/hooks/useStudioMode";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { useAppDispatch } from "@/store/hooks";

/** The library's Carousel showing ready-made compositions; each one opens in the Studio. */
export function TemplateCarousel() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mode = useStudioMode();

  const open = (template: Template) => {
    dispatch(
      compositionActions.replaceComposition({
        composition: templateComposition(template, { mode }),
        name: template.name,
        savedId: null,
        message: `${template.name} opened. Undo brings the previous canvas back.`,
      }),
    );
    navigate("/studio");
  };

  return (
    <Carousel
      label="Templates"
      previousLabel="Previous template"
      nextLabel="Next template"
      slideLabel={(index, total) => `Template ${index + 1} of ${total}`}
      loop
      className="studio-templates"
      items={TEMPLATES.map((template) => (
        <div key={template.id} className="studio-template">
          <div className="studio-template__preview" inert>
            <CompositionRenderer composition={templateComposition(template, { mode })} />
          </div>
          <div className="studio-template__meta">
            <Text weight="semibold">{template.name}</Text>
            <Text size="sm" tone="secondary">
              {template.description}
            </Text>
            <Button size="sm" onClick={() => open(template)}>
              Open in Studio
            </Button>
          </div>
        </div>
      ))}
    />
  );
}
