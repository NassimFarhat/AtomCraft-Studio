import { Carousel } from "@atomscraft/react";
import { DEFAULT_THEME } from "@atomcraft-studio/shared";
import { useNavigate } from "react-router-dom";
import { compositionActions } from "@/features/composition/compositionSlice";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";
import type { Template } from "@/features/templates/templates";
import { useStudioMode } from "@/hooks/useStudioMode";
import { TemplatePreviewCard } from "@/molecules/TemplatePreviewCard";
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
        <TemplatePreviewCard key={template.id} template={template} theme={{ ...DEFAULT_THEME, mode }} onOpen={open} />
      ))}
    />
  );
}
