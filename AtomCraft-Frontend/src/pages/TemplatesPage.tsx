import { useMemo, useState } from "react";
import { Badge, Field, Heading, SelectMenu, Text } from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { DEFAULT_THEME } from "@atomcraft-studio/shared";
import type { CompositionTheme } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";
import type { Template } from "@/features/templates/templates";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useStudioMode } from "@/hooks/useStudioMode";
import { useStudioTheme } from "@/hooks/useStudioTheme";
import { SkipBar } from "@/molecules/SkipBar";
import { StudioBreadcrumb } from "@/molecules/StudioBreadcrumb";
import { TemplatePreviewCard } from "@/molecules/TemplatePreviewCard";
import { ThemeControls } from "@/molecules/ThemeControls";
import { useAppDispatch } from "@/store/hooks";

const SKIP = [
  { id: "template-filter", label: "Skip to template filters" },
  { id: "template-grid", label: "Skip to templates" },
];

/** Curated, validated compositions made exclusively from published AtomCraft components. */
export function TemplatesPage() {
  usePageTitle(
    "Templates",
    "Start from a ready-made AtomCraft template — dashboards, settings and more — then make it yours.",
  );
  const dispatch = useAppDispatch();
  const { preferences: globalTheme, setPreferences } = useStudioTheme();
  const navigate = useNavigate();
  const mode = useStudioMode();
  const [category, setCategory] = useState("all");
  const theme: CompositionTheme = { ...DEFAULT_THEME, ...globalTheme, mode };
  const categories = useMemo(() => [...new Set(TEMPLATES.map((template) => template.category))].sort(), []);
  const visible = category === "all" ? TEMPLATES : TEMPLATES.filter((template) => template.category === category);

  const open = (template: Template) => {
    dispatch(
      compositionActions.replaceComposition({
        composition: templateComposition(template, theme),
        name: template.name,
        savedId: null,
        message: `${template.name} opened. Undo brings the previous canvas back.`,
      }),
    );
    navigate("/studio");
  };

  return (
    <div className="studio-container studio-container--wide studio-library-page">
      <SkipBar targets={SKIP} />
      <StudioBreadcrumb current="Templates" />
      <header className="studio-library-hero">
        <Badge variant="outline" tone="primary">
          {TEMPLATES.length} validated compositions
        </Badge>
        <Heading level={1} size="display-sm">
          Start with a complete AtomCraft interface.
        </Heading>
        <Text size="lg" tone="secondary" className="studio-prose">
          Every template below is rendered from the same composition schema used by Studio and exports to React with
          imports from <code>@atomscraft/react</code>.
        </Text>
      </header>

      <div id="template-filter" className="studio-library-filter" tabIndex={-1}>
        <Field label="Category">
          <SelectMenu
            value={category}
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((value) => ({ value, label: value })),
            ]}
            onValueChange={(value) => setCategory(value ?? "all")}
          />
        </Field>
        <Text role="status" size="sm" tone="secondary">
          {visible.length} {visible.length === 1 ? "template" : "templates"}
        </Text>
      </div>

      <section className="studio-template-theme" aria-labelledby="template-theme-heading">
        <div>
          <Heading id="template-theme-heading" level={2} size="4">
            Preview every template in your theme
          </Heading>
          <Text size="sm" tone="secondary">
            These controls update every preview below using the same AtomCraft provider configuration.
          </Text>
        </div>
        <ThemeControls theme={theme} onChange={setPreferences} />
      </section>

      <section id="template-grid" aria-label="Templates" className="studio-template-grid" tabIndex={-1}>
        {visible.map((template) => (
          <TemplatePreviewCard key={template.id} template={template} theme={theme} onOpen={open} />
        ))}
      </section>
    </div>
  );
}
