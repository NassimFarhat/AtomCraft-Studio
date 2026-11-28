import { useEffect, useRef, useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import {
  Alert,
  Button,
  ButtonGroup,
  EmptyState,
  IconArrowDown,
  IconArrowUp,
  IconButton,
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconTrash,
  SegmentedControl,
  Switch,
  Text,
  VisuallyHidden,
} from "@atomscraft/react";
import { findNode } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";
import { useStudioShortcuts } from "@/hooks/useStudioShortcuts";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { DRAG_TYPE } from "./Palette";

type Move = "up" | "down" | "in" | "out";
type Device = "desktop" | "tablet" | "mobile";

const DEVICES = [
  { value: "desktop", label: "Desktop" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
];

/**
 * Renders the composition with the real library components. In edit mode a click selects
 * the component under the pointer instead of triggering it; interact mode uses them for real.
 * The selection bar holds the actions for the selected component.
 */
export function Canvas() {
  const dispatch = useAppDispatch();
  const composition = useAppSelector((state) => state.composition.present);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const onShortcut = useStudioShortcuts();
  const surface = useRef<HTMLDivElement>(null);
  const [interact, setInteract] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [dropping, setDropping] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const empty = !composition.root.children?.length;
  const selected =
    selectedId && selectedId !== composition.root.id ? findNode(composition.root, selectedId) : undefined;

  // Outline the selected node's element; cleared and re-applied after every render.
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
  };

  const onDrop = (event: DragEvent) => {
    const name = event.dataTransfer.getData(DRAG_TYPE);
    setDropping(false);
    if (!name) return;
    event.preventDefault();
    const parentId = nodeIdAt(event.target) ?? undefined;
    dispatch(compositionActions.addComponent({ component: name, ...(parentId ? { parentId } : {}) }));
  };

  const move = (direction: Move) => dispatch(compositionActions.moveSelected({ direction }));

  return (
    <section id="studio-canvas" className="studio-canvas-area" aria-labelledby="studio-canvas-heading">
      <VisuallyHidden>
        <h2 id="studio-canvas-heading" tabIndex={-1} data-section-heading="">
          Canvas
        </h2>
      </VisuallyHidden>
      <div className="studio-selectionbar">
        {selected ? (
          <>
            <Text size="sm" weight="semibold">
              {selected.component}
            </Text>
            <ButtonGroup aria-label={`Actions for ${selected.component}`}>
              <IconButton label="Move up" size="xs" variant="ghost" tone="neutral" onClick={() => move("up")}>
                <IconArrowUp />
              </IconButton>
              <IconButton label="Move down" size="xs" variant="ghost" tone="neutral" onClick={() => move("down")}>
                <IconArrowDown />
              </IconButton>
              <IconButton
                label="Move out of its parent"
                size="xs"
                variant="ghost"
                tone="neutral"
                onClick={() => move("out")}
              >
                <IconChevronLeft />
              </IconButton>
              <IconButton
                label="Move into the previous sibling"
                size="xs"
                variant="ghost"
                tone="neutral"
                onClick={() => move("in")}
              >
                <IconChevronRight />
              </IconButton>
              <IconButton
                label="Duplicate"
                size="xs"
                variant="ghost"
                tone="neutral"
                onClick={() => dispatch(compositionActions.duplicateSelected(undefined))}
              >
                <IconCopy />
              </IconButton>
              <IconButton
                label="Remove"
                size="xs"
                variant="ghost"
                tone="danger"
                onClick={() => dispatch(compositionActions.removeSelected(undefined))}
              >
                <IconTrash />
              </IconButton>
            </ButtonGroup>
          </>
        ) : (
          <Text size="sm" tone="secondary">
            Click a component to select it.
          </Text>
        )}
        <span className="studio-toolbar-row__spacer">
          <SegmentedControl
            label="Preview width"
            options={DEVICES}
            value={device}
            onValueChange={(value) => setDevice(value as Device)}
          />
        </span>
        <label className="studio-toolbar-row">
          <Switch checked={interact} onCheckedChange={setInteract} size="sm" />
          <Text size="sm">Interact</Text>
        </label>
      </div>
      <div
        className={`studio-stage studio-stage--canvas studio-canvas${dropping ? " studio-canvas--drop" : ""}`}
        tabIndex={0}
        role="group"
        aria-label="Canvas. Arrow keys select components, Delete removes the selection."
        onKeyDown={onShortcut}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
      >
        {empty ? (
          <div className="studio-canvas__empty">
            <EmptyState
              title="Start composing"
              description="Add a component from the library, drag one here, ask the AI assistant, or start from a template."
            />
            <div className="studio-toolbar-row">
              {TEMPLATES.map((template) => (
                <Button
                  key={template.id}
                  size="sm"
                  variant="outline"
                  tone="neutral"
                  onClick={() =>
                    dispatch(
                      compositionActions.replaceComposition({
                        composition: templateComposition(template, { mode: composition.theme.mode }),
                        name: template.name,
                        message: `${template.name} added. Undo removes it.`,
                      }),
                    )
                  }
                >
                  {template.name}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        <div ref={surface} onClickCapture={onClickCapture} className="studio-canvas__frame" data-device={device}>
          <CompositionRenderer composition={composition} markNodes onError={(error) => setRenderError(error.message)} />
        </div>
      </div>
      {renderError ? (
        <Alert tone="warning" title="A component could not render" role="alert">
          {renderError}
        </Alert>
      ) : null}
    </section>
  );
}
