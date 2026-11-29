import { useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Badge,
  Button,
  Code,
  DescriptionList,
  Heading,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
} from "@atomscraft/react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { LevelBadge } from "@/atoms/LevelBadge";
import { compositionActions } from "@/features/composition/compositionSlice";
import { compositionFor, playgroundActions } from "@/features/playground/playgroundSlice";
import { generateCode } from "@/codegen/generate";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useStudioMode } from "@/hooks/useStudioMode";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { CodeViewer } from "@/molecules/CodeViewer";
import { InstallLine } from "@/molecules/InstallLine";
import { PropsTable } from "@/molecules/PropsTable";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { StudioBreadcrumb } from "@/molecules/StudioBreadcrumb";
import { ThemeControls } from "@/molecules/ThemeControls";
import { VariantGallery } from "@/molecules/VariantGallery";
import { CodePanel } from "@/organisms/CodePanel";
import { ExportMenu } from "@/organisms/ExportMenu";
import { PropsPanel } from "@/organisms/PropsPanel";
import { catalogueComponents, componentSectionId, registry } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const SKIP = [
  { id: "playground-preview", label: "Skip to the playground" },
  { id: "component-install", label: "Skip to installation" },
  { id: "component-usage", label: "Skip to usage" },
  { id: "component-variants", label: "Skip to variants" },
  { id: "component-props-table", label: "Skip to the props reference" },
];

/** A component's page: live playground (preview and code), installation, variants and props reference. */
export function ComponentPage() {
  const { name = "" } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const def = registry.byName.get(name);
  const state = useAppSelector((s) => s.playground);
  const studioMode = useStudioMode();
  const ready = state.componentName === name;

  usePageTitle(
    def ? def.name : "Component not found",
    def ? `${def.name} — ${def.summary} Tune real props and export working code.` : undefined,
  );
  useHashFocus(ready);

  useEffect(() => {
    if (def) dispatch(playgroundActions.openComponent(name));
  }, [def, dispatch, name]);

  // The preview follows the Studio colour mode, also when it changes while the page is open.
  useEffect(() => {
    dispatch(playgroundActions.setTheme({ mode: studioMode }));
  }, [dispatch, name, studioMode]);

  if (!def) {
    return (
      <Alert tone="warning" title={`There is no component called “${name}”`}>
        It may have been renamed in a newer version of the library.{" "}
        <NavLink to="/explorer">Browse all components</NavLink>.
      </Alert>
    );
  }
  if (!ready) return <Spinner label={`Loading ${def.name}`} />;

  const { composition, selectedId, language } = state;
  const sectionId = componentSectionId(def.name);
  const parts = (def.parts ?? []).map((part) => registry.byName.get(part)).filter((p) => p !== undefined);

  const family = def.partOf ?? def.name;
  const importCode = `import "@atomscraft/css";\nimport { ${[family, ...parts.map((p) => p.name)].join(", ")} } from "@atomscraft/react";\n`;
  const example = compositionFor(def.name);
  const usageCode = example
    ? generateCode(example, registry, {
        includeProvider: false,
        includeCssImport: false,
        componentName: `${def.name}Example`,
      })
    : "";
  const related = catalogueComponents()
    .filter((c) => c.category === def.category && c.name !== def.name)
    .slice(0, 6);

  const addToStudio = () => {
    dispatch(compositionActions.addComponent({ component: def.name }));
    navigate("/studio");
  };

  return (
    <article className="studio-doc" aria-labelledby={`${sectionId}-heading`}>
      <SkipBar targets={SKIP} />
      <StudioBreadcrumb items={[{ label: "Components", to: "/explorer" }]} current={def.name} />
      <header id={sectionId} className="studio-doc__header">
        <Heading id={`${sectionId}-heading`} level={1} size="2" data-section-heading="" tabIndex={-1}>
          {def.name}
        </Heading>
        <Text tone="secondary" className="studio-prose">
          {def.summary}
        </Text>
        <div className="studio-toolbar-row">
          <LevelBadge level={def.level} />
          {def.parts?.length ? <Badge variant="outline">{def.parts.length} parts</Badge> : null}
          <span className="studio-toolbar-row__spacer studio-toolbar-row">
            <Button size="sm" onClick={addToStudio} disabled={def.codeOnly}>
              Add to Studio
            </Button>
            <ExportMenu
              composition={composition}
              name={def.name}
              onImport={(imported) => dispatch(playgroundActions.applyComposition(imported))}
            />
          </span>
        </div>
      </header>

      <section id="playground-preview" aria-labelledby="playground-preview-heading" className="studio-doc__section">
        <SectionHeading sectionId="playground-preview" name="the playground" level={2} size={4}>
          Playground
        </SectionHeading>
        <Tabs defaultValue="preview">
          <TabsList>
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="code">Code</TabsTrigger>
          </TabsList>
          <TabsContent value="preview">
            <div className="studio-demo">
              <div className="studio-demo__stage">
                <div className="studio-stage" role="region" aria-label={`Live preview of ${def.name}`}>
                  <CompositionRenderer composition={composition} />
                </div>
              </div>
              <div className="studio-demo__props" aria-label="Props">
                <div className="studio-panel__header">
                  <Text weight="semibold">Props</Text>
                  <Button size="xs" variant="ghost" tone="neutral" onClick={() => dispatch(playgroundActions.reset())}>
                    Reset
                  </Button>
                </div>
                <PropsPanel
                  root={composition.root}
                  selectedId={selectedId}
                  showNodePicker
                  onSelect={(id) => dispatch(playgroundActions.select(id))}
                  onPropChange={(id, prop, value) => dispatch(playgroundActions.updateProp({ id, name: prop, value }))}
                  onChildrenChange={(id, children) => dispatch(playgroundActions.updateChildren({ id, children }))}
                  idPrefix="playground"
                />
                <Accordion type="single" collapsible>
                  <AccordionItem value="theme">
                    <AccordionTrigger>Preview theme</AccordionTrigger>
                    <AccordionContent>
                      <ThemeControls
                        theme={composition.theme}
                        onChange={(change) => dispatch(playgroundActions.setTheme(change))}
                      />
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="code">
            <CodePanel
              composition={composition}
              name={def.name}
              language={language}
              onLanguageChange={(next) => dispatch(playgroundActions.setLanguage(next))}
              onCodeChange={(next) => dispatch(playgroundActions.applyComposition(next))}
              idPrefix="playground"
            />
          </TabsContent>
        </Tabs>
      </section>

      <section id="component-install" aria-labelledby="component-install-heading" className="studio-doc__section">
        <SectionHeading sectionId="component-install" name="installation" level={2} size={4}>
          Installation
        </SectionHeading>
        <InstallLine />
        <CodeViewer code={importCode} filename="imports.tsx" label={`How to import ${def.name}`} />
      </section>

      <section id="component-usage" aria-labelledby="component-usage-heading" className="studio-doc__section">
        <SectionHeading sectionId="component-usage" name="usage" level={2} size={4}>
          Usage
        </SectionHeading>
        <Text size="sm" tone="secondary">
          The default example, ready to paste. Change it in the playground above and the code follows.
        </Text>
        <CodeViewer code={usageCode} filename={`${def.name}Example.tsx`} label={`Example code for ${def.name}`} />
      </section>

      {parts.length > 0 ? (
        <section id="component-anatomy" aria-labelledby="component-anatomy-heading" className="studio-doc__section">
          <SectionHeading sectionId="component-anatomy" name="anatomy" level={2} size={4}>
            Anatomy
          </SectionHeading>
          <DescriptionList
            items={[def, ...parts].map((part) => ({
              id: part.name,
              term: <Code>{part.name}</Code>,
              description: part.summary,
            }))}
          />
        </section>
      ) : null}
      <section id="component-variants" aria-labelledby="component-variants-heading" className="studio-doc__section">
        <SectionHeading sectionId="component-variants" name="variants and states" level={2} size={4}>
          Variants and states
        </SectionHeading>
        <VariantGallery component={def} theme={composition.theme} />
      </section>

      <section
        id="component-props-table"
        aria-labelledby="component-props-table-heading"
        className="studio-doc__section"
      >
        <SectionHeading sectionId="component-props-table" name="the props reference" level={2} size={4}>
          Props
        </SectionHeading>
        <PropsTable component={def} />
        {parts.length > 0 ? (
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
        ) : null}
      </section>

      {related.length > 0 ? (
        <section id="component-related" aria-labelledby="component-related-heading" className="studio-doc__section">
          <SectionHeading sectionId="component-related" name="related components" level={2} size={4}>
            Related in {def.category}
          </SectionHeading>
          <div className="studio-related">
            {related.map((item) => (
              <NavLink key={item.name} to={`/components/${item.name}`} className="studio-related__card">
                <Text weight="semibold">{item.name}</Text>
                <Text size="sm" tone="secondary">
                  {item.summary}
                </Text>
              </NavLink>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
