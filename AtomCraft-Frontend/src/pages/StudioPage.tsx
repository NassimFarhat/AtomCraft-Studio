import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  CodeBlock,
  Heading,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
} from "@atomscraft/react";
import { NavLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { formatIssues, validateComposition } from "@atomcraft-studio/shared";
import { toJson } from "@/codegen/generate";
import type { CodeLanguage } from "@/codegen/generate";
import { decodeComposition } from "@/codegen/share";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useStudioMode } from "@/hooks/useStudioMode";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { UsageMeter } from "@/molecules/UsageMeter";
import { Canvas } from "@/organisms/Canvas";
import { CodePanel } from "@/organisms/CodePanel";
import { Outline } from "@/organisms/Outline";
import { Palette } from "@/organisms/Palette";
import { PropertiesPanel } from "@/organisms/PropertiesPanel";
import { StudioToolbar } from "@/organisms/StudioToolbar";
import { registry } from "@/registry";
import { compositionsApi } from "@/services/api";
import { ApiError } from "@/services/http";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { uiActions } from "@/features/ui/uiSlice";

const SKIP = [
  { id: "studio-palette", label: "Skip to the component palette" },
  { id: "studio-canvas", label: "Skip to the canvas" },
  { id: "studio-outline", label: "Skip to the outline" },
  { id: "studio-properties", label: "Skip to the properties" },
  { id: "studio-code", label: "Skip to the code" },
];

type LoadState = { status: "idle" } | { status: "loading" } | { status: "error"; message: string };

/** The Composition Studio: palette, canvas, outline, properties and code on one composition. */
export function StudioPage() {
  usePageTitle("Composition Studio");
  useHashFocus();
  const { id } = useParams();
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const present = useAppSelector((state) => state.composition.present);
  const name = useAppSelector((state) => state.composition.name);
  const savedId = useAppSelector((state) => state.composition.savedId);
  const [load, setLoad] = useState<LoadState>({ status: "idle" });
  const [language, setLanguage] = useState<CodeLanguage>("tsx");
  const shared = search.get("c");
  const studioMode = useStudioMode();
  const pristine = useAppSelector((state) => state.composition.past.length === 0 && !state.composition.savedId);

  // A fresh canvas follows the Studio colour mode, so components are not white boxes on a dark page.
  useEffect(() => {
    if (pristine) dispatch(compositionActions.setTheme({ mode: studioMode }));
  }, [dispatch, pristine, studioMode]);

  // Open a saved project from /studio/p/:id. Skipped when it is already on the canvas.
  useEffect(() => {
    if (!id || id === savedId) return;
    const controller = new AbortController();
    setLoad({ status: "loading" });
    compositionsApi
      .get(id)
      .then((saved) => {
        if (controller.signal.aborted) return;
        const result = validateComposition(saved.composition, registry);
        if (!result.ok) {
          setLoad({
            status: "error",
            message: `This project is not a valid composition. ${formatIssues(result.issues.slice(0, 2))}`,
          });
          return;
        }
        dispatch(
          compositionActions.replaceComposition({
            composition: saved.composition,
            name: saved.name,
            savedId: saved.id,
            history: false,
            message: `Opened ${saved.name}.`,
          }),
        );
        setLoad({ status: "idle" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoad({
          status: "error",
          message:
            error instanceof ApiError && error.status === 404
              ? "That project does not exist, or it belongs to another account."
              : "The project could not be loaded.",
        });
      });
    return () => controller.abort();
  }, [dispatch, id, savedId]);

  // Open a composition from a share link (?c=...). Validated like any other input.
  useEffect(() => {
    if (!shared) return;
    const decoded = decodeComposition(shared);
    const result = validateComposition(decoded, registry);
    if (decoded !== undefined && result.ok) {
      dispatch(
        compositionActions.replaceComposition({
          composition: decoded as never,
          name: "Shared composition",
          savedId: null,
          message: "Shared composition opened. Undo brings the previous canvas back.",
        }),
      );
    } else {
      dispatch(uiActions.announce("The share link could not be read."));
      setLoad({ status: "error", message: "That share link is damaged or was made with an incompatible version." });
    }
    setSearch({}, { replace: true });
  }, [dispatch, setSearch, shared]);

  if (load.status === "loading") {
    return (
      <div className="studio-container studio-section" role="status">
        <Spinner label="Opening your project" />
      </div>
    );
  }

  return (
    <div className="studio-container studio-container--wide">
      <SkipBar targets={SKIP} />
      <div className="studio-hero-strip">
        <Heading level={1} size="2">
          Composition Studio
        </Heading>
        <Text tone="secondary" className="studio-prose">
          Build with the real components: drag from the palette or use Add component, edit properties, reorder, undo,
          then export.
        </Text>
      </div>
      {load.status === "error" ? (
        <Alert
          tone="danger"
          title="Could not open that composition"
          role="alert"
          actions={
            <Button size="sm" onClick={() => navigate("/studio", { replace: true })}>
              Start a new composition
            </Button>
          }
        >
          {load.message}
        </Alert>
      ) : null}
      <StudioToolbar />
      <div className="studio-workbench">
        <Palette />
        <Canvas />
        <div className="studio-workbench__side studio-controls">
          <Outline />
          <PropertiesPanel />
          <UsageMeter />
        </div>
      </div>
      <section id="studio-code" className="studio-section" aria-labelledby="studio-code-heading">
        <SectionHeading sectionId="studio-code" name="the code output" level={2} size={3}>
          Code
        </SectionHeading>
        <Tabs defaultValue="code">
          <TabsList>
            <TabsTrigger value="code">React code</TabsTrigger>
            <TabsTrigger value="json">Composition JSON</TabsTrigger>
          </TabsList>
          <TabsContent value="code">
            <CodePanel
              composition={present}
              name={name}
              language={language}
              onLanguageChange={setLanguage}
              onCodeChange={(composition) => dispatch(compositionActions.applyCode({ composition, at: Date.now() }))}
              idPrefix="studio"
            />
          </TabsContent>
          <TabsContent value="json">
            <CodeBlock code={toJson(present)} language="json" copyable showLineNumbers />
          </TabsContent>
        </Tabs>
        <p className="studio-muted">
          Starter files, share links and every download format are in the Export menu. See{" "}
          <NavLink to="/pricing">pricing</NavLink> for the save limit.
        </p>
      </section>
    </div>
  );
}
