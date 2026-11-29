import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  SegmentedControl,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  VisuallyHidden,
} from "@atomscraft/react";
import { useNavigate, useParams } from "react-router-dom";
import { formatIssues, validateComposition } from "@atomcraft-studio/shared";
import { toJson } from "@/codegen/generate";
import type { CodeLanguage } from "@/codegen/generate";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useStudioMode } from "@/hooks/useStudioMode";
import { CodeViewer } from "@/molecules/CodeViewer";
import { SkipBar } from "@/molecules/SkipBar";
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
import { fileSafe } from "@/utils/download";

const SKIP = [
  { id: "studio-library", label: "Skip to the components" },
  { id: "studio-canvas", label: "Skip to the canvas" },
  { id: "studio-properties", label: "Skip to the properties" },
];

type LoadState = { status: "idle" } | { status: "loading" } | { status: "error"; message: string };
type WorkspacePanel = "library" | "canvas" | "inspector";

const panelForHash = (hash: string): WorkspacePanel => {
  if (hash === "#studio-library" || hash === "#studio-outline") return "library";
  if (hash === "#studio-properties") return "inspector";
  return "canvas";
};

/** Opens a saved project from /studio/p/:id and reports loading and errors. */
function useSavedProject(id: string | undefined): LoadState {
  const dispatch = useAppDispatch();
  const savedId = useAppSelector((state) => state.composition.savedId);
  const [load, setLoad] = useState<LoadState>({ status: "idle" });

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
        const missing = error instanceof ApiError && error.status === 404;
        setLoad({
          status: "error",
          message: missing
            ? "That project does not exist, or it belongs to another account."
            : "The project could not be loaded.",
        });
      });
    return () => controller.abort();
  }, [dispatch, id, savedId]);

  return load;
}

/** The Composition Studio: library and layers on the left, canvas in the middle, inspector on the right. */
export function StudioPage() {
  usePageTitle(
    "Studio",
    "Compose interfaces visually with AtomCraft: drag in components, tune props and export clean TSX or JSON.",
  );
  useHashFocus();
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const present = useAppSelector((state) => state.composition.present);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const name = useAppSelector((state) => state.composition.name);
  const pristine = useAppSelector((state) => state.composition.past.length === 0 && !state.composition.dirty);
  const studioMode = useStudioMode();
  const load = useSavedProject(id);
  const [codeOpen, setCodeOpen] = useState(false);
  const [language, setLanguage] = useState<CodeLanguage>("tsx");
  const [workspacePanel, setWorkspacePanel] = useState<WorkspacePanel>(() => panelForHash(window.location.hash));
  const previousPanel = useRef(workspacePanel);
  const previousSelectedId = useRef(selectedId);

  useEffect(() => {
    if (previousPanel.current === "canvas" && previousSelectedId.current !== selectedId && selectedId) {
      setWorkspacePanel("inspector");
    }
    previousPanel.current = workspacePanel;
    previousSelectedId.current = selectedId;
  }, [selectedId, workspacePanel]);

  // An untouched canvas follows the Studio colour mode (not recorded in history).
  useEffect(() => {
    if (pristine && !id) dispatch(compositionActions.adoptMode(studioMode));
  }, [dispatch, id, pristine, studioMode]);

  if (load.status === "loading") return <Spinner label="Opening your project" />;

  return (
    <div className="studio-app" data-mobile-panel={workspacePanel}>
      <SkipBar
        targets={SKIP}
        onBeforeFocus={(target) => {
          if (target.id === "studio-library") setWorkspacePanel("library");
          else if (target.id === "studio-canvas") setWorkspacePanel("canvas");
          else if (target.id === "studio-properties") setWorkspacePanel("inspector");
        }}
      />
      <VisuallyHidden>
        <h1>Studio</h1>
      </VisuallyHidden>
      <StudioToolbar codeOpen={codeOpen} onToggleCode={() => setCodeOpen((open) => !open)} />
      <div className="studio-mobile-workspace">
        <SegmentedControl
          label="Workspace panel"
          value={workspacePanel}
          onValueChange={(value) => setWorkspacePanel(value as WorkspacePanel)}
          options={[
            { value: "library", label: "Library" },
            { value: "canvas", label: "Canvas" },
            { value: "inspector", label: "Inspector" },
          ]}
        />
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
      <div className="studio-app__body">
        <aside id="studio-library" className="studio-app__side" aria-label="Components and layers">
          <Tabs defaultValue="add">
            <TabsList>
              <TabsTrigger value="add">Components</TabsTrigger>
              <TabsTrigger value="layers">Layers</TabsTrigger>
            </TabsList>
            <TabsContent value="add">
              <Palette onAdd={() => setWorkspacePanel("canvas")} />
            </TabsContent>
            <TabsContent value="layers">
              <Outline />
            </TabsContent>
          </Tabs>
        </aside>
        <div className="studio-app__center">
          <Canvas />
          {codeOpen ? (
            <section id="studio-code" aria-label="Code" className="studio-code-dock">
              <Tabs defaultValue="react">
                <TabsList>
                  <TabsTrigger value="react">React</TabsTrigger>
                  <TabsTrigger value="json">JSON</TabsTrigger>
                </TabsList>
                <TabsContent value="react">
                  <CodePanel
                    composition={present}
                    name={name}
                    language={language}
                    onLanguageChange={setLanguage}
                    onCodeChange={(composition) =>
                      dispatch(compositionActions.applyCode({ composition, at: Date.now() }))
                    }
                    idPrefix="studio"
                  />
                </TabsContent>
                <TabsContent value="json">
                  <CodeViewer code={toJson(present)} filename={`${fileSafe(name)}.json`} label="Composition JSON" />
                </TabsContent>
              </Tabs>
            </section>
          ) : null}
        </div>
        <aside className="studio-app__side studio-app__side--end" aria-label="Inspector">
          <PropertiesPanel />
        </aside>
      </div>
    </div>
  );
}
