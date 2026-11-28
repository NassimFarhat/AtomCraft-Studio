import { useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Button,
  Heading,
  Spinner,
  Text,
} from "@atomscraft/react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { validateComposition } from "@atomcraft-studio/shared";
import { generateCode } from "@/codegen/generate";
import { compositionActions } from "@/features/composition/compositionSlice";
import { playgroundActions } from "@/features/playground/playgroundSlice";
import { useCopy } from "@/hooks/useCopy";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSaveComposition } from "@/hooks/useSaveComposition";
import { useStudioMode } from "@/hooks/useStudioMode";
import { LevelBadge } from "@/atoms/LevelBadge";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { PageToc } from "@/molecules/PageToc";
import { PropsTable } from "@/molecules/PropsTable";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { ThemeControls } from "@/molecules/ThemeControls";
import { VariantGallery } from "@/molecules/VariantGallery";
import { CodePanel } from "@/organisms/CodePanel";
import { ExportMenu } from "@/organisms/ExportMenu";
import { PropsPanel } from "@/organisms/PropsPanel";
import { componentSectionId, registry } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const SECTIONS = [
  { id: "playground-preview", label: "Preview" },
  { id: "playground-props", label: "Props controls" },
  { id: "playground-code", label: "Generated code" },
  { id: "component-variants", label: "Variants, sizes and states" },
  { id: "component-props-table", label: "Props reference" },
];

function NotFoundComponent({ name }: { name: string }) {
  return (
    <div className="studio-container studio-section">
      <Alert tone="warning" title={`There is no component called â€œ${name}â€`}>
        It may have been renamed in a newer version of the library.
      </Alert>
      <p>
        <Button asChild>
          <NavLink to="/explorer">Back to the explorer</NavLink>
        </Button>
      </p>
    </div>
  );
}

/** Component detail: live preview, props controls, generated code and reference, all on one composition. */
export function ComponentPage() {
  const { name = "" } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const def = registry.byName.get(name);
  const state = useAppSelector((s) => s.playground);
  const user = useAppSelector((s) => s.auth.user);
  const ready = state.componentName === name;
  const studioMode = useStudioMode();
  const { copy } = useCopy();
  const { save, saving } = useSaveComposition();

  usePageTitle(def ? `${def.name} playground` : "Component not found");
  useHashFocus(ready);

  useEffect(() => {
    if (def) dispatch(playgroundActions.openComponent({ name, mode: studioMode }));
    // Re-open only when the component changes, not when the Studio mode flips.
  }, [def, dispatch, name]);

  if (!def) return <NotFoundComponent name={name} />;
  // An icon or a part has no example of its own: send people to its family.
  if (!ready) {
    return (
      <div className="studio-container studio-section" role="status">
        <Spinner label={`Loading ${def.name}`} />
      </div>
    );
  }

  const sectionId = componentSectionId(def.name);
  const { composition, selectedId, language } = state;
  const parts = (def.parts ?? []).map((part) => registry.byName.get(part)).filter((p) => p !== undefined);
  const tocItems = [{ id: sectionId, label: def.name }, ...SECTIONS];

  const openInStudio = () => {
    dispatch(
      compositionActions.replaceComposition({
        composition,
        name: `${def.name} example`,
        savedId: null,
        history: false,
      }),
    );
    navigate("/studio");
  };

  return (
    <div className="studio-container studio-container--wide">
      <SkipBar targets={SECTIONS} />
      <div className="studio-section">
        <section id={sectionId} aria-labelledby={`${sectionId}-heading`} className="studio-panel">
          <p>
            <Button asChild variant="link" size="sm">
              <NavLink to="/explorer">Back to all components</NavLink>
            </Button>
          </p>
          <SectionHeading sectionId={sectionId} name={def.name} level={1} size={2}>
            {def.name}
          </SectionHeading>
          <div className="studio-toolbar-row">
            <LevelBadge level={def.level} />
            <Text tone="secondary">{def.category}</Text>
            {def.parts?.length ? <Text tone="secondary">{def.parts.length} parts</Text> : null}
          </div>
          <Text className="studio-prose">{def.summary}</Text>
        </section>
      </div>

      <div className="studio-with-toc">
        <PageToc items={tocItems} />
        <div>
          <div className="studio-playground">
            <section id="playground-preview" className="studio-panel" aria-labelledby="playground-preview-heading">
              <div className="studio-panel__header">
                <SectionHeading sectionId="playground-preview" name="the preview" level={2} size={3}>
                  Preview
                </SectionHeading>
                <span className="studio-toolbar-row">
                  <Button size="sm" variant="outline" onClick={() => dispatch(playgroundActions.reset())}>
                    Reset to defaults
                  </Button>
                  <ExportMenu
                    composition={composition}
                    name={def.name}
                    onImport={(imported) => dispatch(playgroundActions.applyComposition(imported))}
                  />
                </span>
              </div>
              <div className="studio-stage" role="region" aria-label={`Live preview of ${def.name}`}>
                <CompositionRenderer composition={composition} />
              </div>
              <div className="studio-toolbar-row">
                <Button size="sm" onClick={openInStudio}>
                  Open in Composition Studio
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={saving}
                  onClick={() =>
                    void save({ name: `${def.name} example`, composition }).then(
                      (saved) => saved && navigate("/projects"),
                    )
                  }
                >
                  {user ? "Save as project" : "Sign in to save"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void copy(generateCode(composition, registry), "Code")}
                >
                  Copy code
                </Button>
              </div>
              <Accordion type="single" collapsible>
                <AccordionItem value="theme">
                  <AccordionTrigger>Theme: mode, theme, density, shape, contrast</AccordionTrigger>
                  <AccordionContent>
                    <ThemeControls
                      theme={composition.theme}
                      onChange={(change) => dispatch(playgroundActions.setTheme(change))}
                    />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>

            <section id="playground-props" className="studio-panel" aria-labelledby="playground-props-heading">
              <SectionHeading sectionId="playground-props" name="the props controls" level={2} size={3}>
                Props
              </SectionHeading>
              <PropsPanel
                root={composition.root}
                selectedId={selectedId}
                showNodePicker
                onSelect={(id) => dispatch(playgroundActions.select(id))}
                onPropChange={(id, prop, value) => dispatch(playgroundActions.updateProp({ id, name: prop, value }))}
                onChildrenChange={(id, children) => dispatch(playgroundActions.updateChildren({ id, children }))}
                idPrefix="playground"
              />
            </section>

            <section
              id="playground-code"
              className="studio-panel studio-playground__code"
              aria-labelledby="playground-code-heading"
            >
              <SectionHeading sectionId="playground-code" name="the generated code" level={2} size={3}>
                Code
              </SectionHeading>
              <CodePanel
                composition={composition}
                name={def.name}
                language={language}
                onLanguageChange={(next) => dispatch(playgroundActions.setLanguage(next))}
                onCodeChange={(next) => dispatch(playgroundActions.applyComposition(next))}
                idPrefix="playground"
              />
            </section>
          </div>

          <section id="component-variants" className="studio-section" aria-labelledby="component-variants-heading">
            <SectionHeading sectionId="component-variants" name="variants, sizes and states" level={2} size={3}>
              Variants, sizes and states
            </SectionHeading>
            <VariantGallery component={def} theme={composition.theme} />
          </section>

          <section
            id="component-props-table"
            className="studio-section"
            aria-labelledby="component-props-table-heading"
          >
            <SectionHeading sectionId="component-props-table" name="the props reference" level={2} size={3}>
              Props reference
            </SectionHeading>
            <PropsTable component={def} />
            {parts.length > 0 ? (
              <>
                <Heading level={3} size="5">
                  Parts
                </Heading>
                <Accordion type="multiple">
                  {parts.map((part) => (
                    <AccordionItem key={part.name} value={part.name}>
                      <AccordionTrigger>{part.name}</AccordionTrigger>
                      <AccordionContent>
                        <PropsTable component={part} />
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </>
            ) : null}
            {validateComposition(composition, registry).ok ? null : (
              <Alert tone="warning" title="The composition is not valid">
                Reset to defaults to recover.
              </Alert>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
