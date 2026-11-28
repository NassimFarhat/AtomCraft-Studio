import { useEffect, useRef, useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import { Alert, Switch, Text } from "@atomscraft/react";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useStudioShortcuts } from "@/hooks/useStudioShortcuts";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { SectionHeading } from "@/molecules/SectionHeading";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { DRAG_TYPE } from "./Palette";

/**
 * The canvas renders the composition with the real components. In edit mode a click
 * selects the component under the pointer (and does not trigger it); switch to
 * interact mode to use the components as a visitor would. Arrow keys also move the
 * selection, so the canvas is operable without a pointer.
 */
export function Canvas() {
  const dispatch = useAppDispatch();
  const composition = useAppSelector((state) => state.composition.present);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const onShortcut = useStudioShortcuts();
  const surface = useRef<HTMLDivElement>(null);
  const [interact, setInteract] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const empty = !composition.root.children?.length;

  // Mark the selected node's element so CSS can outline it. Cleared and re-applied on every change.
  useEffect(() => {
    const host = surface.current;
    if (!host) return;
    host.querySelectorAll("[data-studio-selected]").forEach((el) => el.removeAttribute("data-studio-selected"));
    if (selectedId && !interact)
      host.querySelector(`[data-node-id="${selectedId}"]`)?.setAttribute("data-studio-selected", "true");
  }, [composition, selectedId, interact]);

  const nodeIdAt = (target: EventTarget | null): string | null =>
    target instanceof Element ? (target.closest("[data-node-id]")?.getAttribute("data-node-id") ?? null) : null;

  const onClickCapture = (event: MouseEvent) => {
    if (interact) return;
    event.preventDefault();
    event.stopPropagation();
    dispatch(compositionActions.select(nodeIdAt(event.target)));
    surface.current?.parentElement?.focus({ preventScroll: true });
  };

  const onDrop = (event: DragEvent) => {
    const name = event.dataTransfer.getData(DRAG_TYPE);
    setDropping(false);
    if (!name) return;
    event.preventDefault();
    const parentId = nodeIdAt(event.target) ?? undefined;
    dispatch(compositionActions.addComponent({ component: name, ...(parentId ? { parentId } : {}) }));
  };

  return (
    <section id="studio-canvas" className="studio-canvas-wrap" aria-labelledby="studio-canvas-heading">
      <div className="studio-panel__header">
        <SectionHeading sectionId="studio-canvas" name="the canvas" level={2} size={5}>
          Canvas
        </SectionHeading>
        <Switch
          checked={interact}
          onCheckedChange={setInteract}
          aria-label="Interact with components instead of selecting them"
        />
        <Text size="sm">{interact ? "Interact mode" : "Edit mode"}</Text>
      </div>
      <div
        className={`studio-stage studio-stage--canvas studio-canvas${dropping ? " studio-canvas--drop" : ""}`}
        tabIndex={0}
        role="group"
        aria-label="Composition canvas. Arrow keys select components, Delete removes the selection."
        onKeyDown={onShortcut}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes(DRAG_TYPE)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
            setDropping(true);
          }
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
      >
        <div ref={surface} onClickCapture={onClickCapture}>
          <CompositionRenderer composition={composition} markNodes onError={(error) => setRenderError(error.message)} />
        </div>
      </div>
      {empty ? (
        <Alert tone="info" title="The canvas is empty">
          Drag a component from the palette, or use “Add component” in the toolbar. The root is a Stack that holds
          everything.
        </Alert>
      ) : null}
      {renderError ? (
        <Alert tone="warning" title="A component could not render" role="alert">
          {renderError}
        </Alert>
      ) : null}
    </section>
  );
}
