import { useRef, useState } from "react";
import type { DragEvent, ReactElement } from "react";
import { Text } from "@atomscraft/react";
import { findNode, isNode } from "@atomcraft-studio/shared";
import type { CompositionNode } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useStudioShortcuts } from "@/hooks/useStudioShortcuts";
import { SectionHeading } from "@/molecules/SectionHeading";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { flattenTree, nodeSnippet } from "@/utils/tree";

const OUTLINE_DRAG = "application/x-atomcraft-node";

type DropPosition = "before" | "inside" | "after";

/**
 * The component tree (WAI-ARIA tree pattern): arrow keys move through it with a roving
 * tabindex and selection follows focus. Rows can also be dragged to reorder or nest.
 */
export function Outline() {
  const dispatch = useAppDispatch();
  const root = useAppSelector((state) => state.composition.present.root);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const onShortcut = useStudioShortcuts();
  const flat = flattenTree(root);
  const tree = useRef<HTMLUListElement>(null);
  const [drop, setDrop] = useState<{ id: string; position: DropPosition } | null>(null);
  const activeId = selectedId && findNode(root, selectedId) ? selectedId : root.id;

  const focusRow = (id: string) =>
    requestAnimationFrame(() => tree.current?.querySelector<HTMLElement>(`[data-row-id="${id}"]`)?.focus());

  const positionFor = (event: DragEvent<HTMLElement>): DropPosition => {
    const rect = event.currentTarget.getBoundingClientRect();
    const offset = (event.clientY - rect.top) / rect.height;
    return offset < 0.25 ? "before" : offset > 0.75 ? "after" : "inside";
  };

  const onDrop = (event: DragEvent<HTMLElement>, target: CompositionNode) => {
    const draggedId = event.dataTransfer.getData(OUTLINE_DRAG);
    const position = drop?.position ?? "inside";
    setDrop(null);
    if (!draggedId || draggedId === target.id) return;
    event.preventDefault();
    if (position === "inside") {
      dispatch(compositionActions.moveToParent({ id: draggedId, parentId: target.id }));
      return;
    }
    const location = flat.find((item) => item.node.id === target.id);
    if (!location?.parentId) return;
    dispatch(
      compositionActions.moveToParent({
        id: draggedId,
        parentId: location.parentId,
        index: location.index + (position === "after" ? 1 : 0),
      }),
    );
  };

  const renderNode = (node: CompositionNode, level: number): ReactElement => {
    const children = (node.children ?? []).filter(isNode);
    const snippet = nodeSnippet(node);
    const isActive = node.id === activeId;
    return (
      <li key={node.id} role="none">
        <div
          role="treeitem"
          data-row-id={node.id}
          className="studio-outline__row"
          aria-level={level}
          aria-selected={node.id === selectedId}
          aria-expanded={children.length ? true : undefined}
          tabIndex={isActive ? 0 : -1}
          draggable={node.id !== root.id}
          {...(drop?.id === node.id ? { "data-drop": drop.position } : {})}
          onClick={() => {
            dispatch(compositionActions.select(node.id));
            focusRow(node.id);
          }}
          onFocus={() => node.id !== selectedId && dispatch(compositionActions.select(node.id))}
          onDragStart={(event) => {
            event.dataTransfer.setData(OUTLINE_DRAG, node.id);
            event.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes(OUTLINE_DRAG)) return;
            event.preventDefault();
            setDrop({ id: node.id, position: positionFor(event) });
          }}
          onDragLeave={() => setDrop(null)}
          onDrop={(event) => onDrop(event, node)}
        >
          <Text weight="medium">{node.component}</Text>
          {snippet ? (
            <Text size="xs" tone="secondary">
              <bdi>{snippet}</bdi>
            </Text>
          ) : null}
        </div>
        {children.length > 0 ? <ul role="group">{children.map((child) => renderNode(child, level + 1))}</ul> : null}
      </li>
    );
  };

  return (
    <section id="studio-outline" className="studio-panel" aria-labelledby="studio-outline-heading">
      <SectionHeading sectionId="studio-outline" name="the outline" level={2} size={5}>
        Outline
      </SectionHeading>
      <ul
        ref={tree}
        role="tree"
        className="studio-outline"
        aria-label="Composition outline"
        onKeyDown={(event) => {
          onShortcut(event);
          // Follow the selection with DOM focus after arrow navigation.
          if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
            const index = flat.findIndex((item) => item.node.id === activeId);
            const next =
              event.key === "ArrowDown"
                ? index + 1
                : event.key === "ArrowUp"
                  ? index - 1
                  : event.key === "Home"
                    ? 0
                    : flat.length - 1;
            const target = flat[Math.max(0, Math.min(flat.length - 1, next))];
            if (target) focusRow(target.node.id);
          }
        }}
      >
        {renderNode(root, 1)}
      </ul>
      <Text size="xs" tone="secondary">
        {flat.length} component{flat.length === 1 ? "" : "s"}. Alt + Shift + arrows move the selection.
      </Text>
    </section>
  );
}
