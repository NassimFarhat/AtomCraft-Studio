import { useEffect, useMemo } from "react";
import {
  AtomCraftProvider,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CopyButton,
  Field,
  Heading,
  SelectMenu,
  Text,
} from "@atomscraft/react";
import { useSearchParams } from "react-router-dom";
import { CONTRASTS, DEFAULT_THEME, DENSITIES, SHAPES, THEME_MODES, THEME_NAMES } from "@atomcraft-studio/shared";
import type { CompositionTheme } from "@atomcraft-studio/shared";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";
import { STUDIO_CONFIG } from "@/config/studio-config";
import { usePageTitle } from "@/hooks/usePageTitle";
import { CodeViewer } from "@/molecules/CodeViewer";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { SkipBar } from "@/molecules/SkipBar";
import { StudioBreadcrumb } from "@/molecules/StudioBreadcrumb";
import { ThemeControls } from "@/molecules/ThemeControls";
import { useStudioMode } from "@/hooks/useStudioMode";
import { useStudioTheme } from "@/hooks/useStudioTheme";

const SKIP = [
  { id: "theme-controls", label: "Skip to theme controls" },
  { id: "theme-preview", label: "Skip to preview" },
  { id: "theme-export", label: "Skip to theme code" },
];

function option<T extends string>(value: string | null, values: readonly T[], fallback: T): T {
  return value && values.includes(value as T) ? (value as T) : fallback;
}

/** Live explorer for every public AtomCraft theme axis, with a shareable URL and paste-ready provider code. */
export function ThemeLabPage() {
  usePageTitle(
    "Theme Lab",
    "Explore light and dark, ten colour themes, density, shape and contrast, applied live across every component.",
  );
  const { preferences: globalTheme, setPreferences } = useStudioTheme();
  const resolvedMode = useStudioMode();
  const [search, setSearch] = useSearchParams();
  const searchString = search.toString();
  const hasModeOverride = search.has("mode");
  const theme: CompositionTheme = {
    mode: option(search.get("mode"), THEME_MODES, resolvedMode),
    theme: option(search.get("theme"), THEME_NAMES, globalTheme.theme ?? DEFAULT_THEME.theme),
    density: option(search.get("density"), DENSITIES, globalTheme.density ?? DEFAULT_THEME.density),
    shape: option(search.get("shape"), SHAPES, globalTheme.shape ?? DEFAULT_THEME.shape),
    contrast: option(search.get("contrast"), CONTRASTS, globalTheme.contrast ?? DEFAULT_THEME.contrast),
  };
  const requestedTemplate = search.get("template");
  const selectedTemplate =
    TEMPLATES.find((item) => item.id === requestedTemplate) ??
    TEMPLATES.find((item) => item.id === STUDIO_CONFIG.defaultTemplateId) ??
    TEMPLATES[0];
  const composition = useMemo(() => templateComposition(selectedTemplate, theme), [selectedTemplate, theme]);

  useEffect(() => {
    setPreferences({
      ...(hasModeOverride ? { mode: theme.mode } : {}),
      theme: theme.theme,
      density: theme.density,
      shape: theme.shape,
      contrast: theme.contrast,
    });
  }, [
    hasModeOverride,
    searchString,
    setPreferences,
    theme.mode,
    theme.theme,
    theme.density,
    theme.shape,
    theme.contrast,
  ]);

  const update = (change: Partial<CompositionTheme> & { template?: string }) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(change)) next.set(key, value);
    setSearch(next, { replace: true });
  };

  const providerCode = `import "@atomscraft/css";
import { AtomCraftProvider } from "@atomscraft/react";

export function App() {
  return (
    <AtomCraftProvider
      mode="${theme.mode}"
      theme="${theme.theme}"
      density="${theme.density}"
      shape="${theme.shape}"
      contrast="${theme.contrast}"
    >
      {/* Your application */}
    </AtomCraftProvider>
  );
}`;
  const themeJson = JSON.stringify(theme, null, 2);
  const shareParams = new URLSearchParams({
    mode: theme.mode,
    theme: theme.theme,
    density: theme.density,
    shape: theme.shape,
    contrast: theme.contrast,
    template: selectedTemplate.id,
  });
  const shareUrl = `${window.location.origin}/themes?${shareParams.toString()}`;

  return (
    <div className="studio-container studio-container--wide studio-library-page">
      <SkipBar targets={SKIP} />
      <StudioBreadcrumb current="Theme Lab" />
      <header className="studio-library-hero">
        <Badge variant="outline" tone="primary">
          {THEME_NAMES.length} colours · {THEME_MODES.length} modes · {DENSITIES.length} densities · {SHAPES.length}{" "}
          shapes
        </Badge>
        <Heading level={1} size="display-sm">
          Tune the whole system in one place.
        </Heading>
        <Text size="lg" tone="secondary" className="studio-prose">
          Theme Lab controls the complete Studio shell through the same provider and semantic tokens as the published
          package. Every choice updates this page, the navigation, dialogs and previews, persists after reload, and can
          be shared through the URL.
        </Text>
      </header>

      <div className="studio-theme-lab">
        <Card asChild variant="outline">
          <section id="theme-controls" className="studio-theme-lab__controls" aria-labelledby="theme-controls-heading">
            <CardHeader>
              <Heading id="theme-controls-heading" level={2} size="4">
                Configuration
              </Heading>
              <CardDescription>Choose a preview, then adjust every supported theme axis.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="studio-controls">
                <Field label="Preview">
                  <SelectMenu
                    value={selectedTemplate.id}
                    options={TEMPLATES.map((template) => ({ value: template.id, label: template.name }))}
                    onValueChange={(value) => value && update({ template: value })}
                  />
                </Field>
                <ThemeControls theme={theme} onChange={update} />
                <CopyButton value={shareUrl} copiedLabel="Theme link copied" variant="outline" tone="neutral">
                  Copy shareable theme link
                </CopyButton>
              </div>
            </CardContent>
          </section>
        </Card>

        <section id="theme-preview" className="studio-theme-lab__preview" aria-labelledby="theme-preview-heading">
          <div className="studio-panel__header">
            <div>
              <Heading id="theme-preview-heading" level={2} size="4">
                Live preview
              </Heading>
              <Text size="sm" tone="secondary">
                {selectedTemplate.name} · {theme.mode} · {theme.theme} · {theme.density}
              </Text>
            </div>
            <Badge variant="soft" tone={theme.contrast === "more" ? "success" : "neutral"}>
              {theme.contrast === "more" ? "More contrast" : "Normal contrast"}
            </Badge>
          </div>
          <div className="studio-theme-lab__stage">
            <CompositionRenderer composition={composition} />
          </div>
        </section>
      </div>

      <section className="studio-theme-presets" aria-labelledby="theme-presets-heading">
        <div>
          <Heading id="theme-presets-heading" level={2} size="4">
            Colour presets
          </Heading>
          <Text size="sm" tone="secondary">
            Select a preset to apply its semantic palette to the full preview.
          </Text>
        </div>
        <div className="studio-theme-presets__grid" role="radiogroup" aria-label="Colour preset">
          {THEME_NAMES.map((name) => (
            <AtomCraftProvider
              key={name}
              mode={theme.mode}
              theme={name}
              density={theme.density}
              shape={theme.shape}
              contrast={theme.contrast}
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme.theme === name}
                className="studio-theme-preset"
                onClick={() => update({ theme: name })}
              >
                <span className="studio-theme-preset__swatch" aria-hidden="true" />
                <span>{name}</span>
              </button>
            </AtomCraftProvider>
          ))}
        </div>
      </section>

      <section id="theme-export" className="studio-theme-export" aria-labelledby="theme-export-heading">
        <div>
          <Heading id="theme-export-heading" level={2} size="4">
            Use this theme
          </Heading>
          <Text size="sm" tone="secondary" className="studio-prose">
            Paste the provider around your application, or keep the compact JSON with an exported composition.
          </Text>
        </div>
        <div className="studio-theme-export__grid">
          <CodeViewer code={providerCode} filename="App.tsx" label="AtomCraft provider configuration" />
          <CodeViewer code={themeJson} filename="theme.json" label="AtomCraft theme JSON" />
        </div>
      </section>
    </div>
  );
}
