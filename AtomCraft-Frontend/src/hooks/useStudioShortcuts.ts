import { useCallback } from "react";
import type { KeyboardEvent } from "react";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { flattenTree } from "@/utils/tree";

export const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Arrow Up / Arrow Down", action: "Select the previous or next component" },
  { keys: "Home / End", action: "Select the first or last component" },
  { keys: "Delete", action: "Remove the selected component" },
  { keys: "Ctrl + D", action: "Duplicate the selected component" },
  { keys: "Alt + Shift + Arrow Up / Down", action: "Move the selected component up or down among its siblings" },
  { keys: "Alt + Shift + Arrow Right", action: "Move the selected component inside the previous sibling" },
  { keys: "Alt + Shift + Arrow Left", action: "Move the selected component out of its parent" },
  { keys: "Ctrl + Z", action: "Undo" },
  { keys: "Ctrl + Shift + Z or Ctrl + Y", action: "Redo" },
];

const isTextField = (target: EventTarget): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
};

/**
 * Keyboard handling for the canvas and the outline. It ignores keys typed into
 * form fields (so native text undo still works) and uses Alt+Shift for moves so it
 * does not collide with browser or screen-reader shortcuts.
 */
export function useStudioShortcuts() {
  const dispatch = useAppDispatch();
  const root = useAppSelector((state) => state.composition.present.root);
  const selectedId = useAppSelector((state) => state.composition.selectedId);

  return useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (isTextField(event.target)) return;
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key;

      if (mod && key.toLowerCase() === "z") {
        event.preventDefault();
        dispatch(event.shiftKey ? compositionActions.redo() : compositionActions.undo());
        return;
      }
      if (mod && key.toLowerCase() === "y") {
        event.preventDefault();
        dispatch(compositionActions.redo());
        return;
      }
      if (mod && key.toLowerCase() === "d" && selectedId) {
        event.preventDefault();
        dispatch(compositionActions.duplicateSelected(undefined));
        return;
      }
      if (event.altKey && event.shiftKey && selectedId) {
        const direction = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "out", ArrowRight: "in" }[key];
        if (direction) {
          event.preventDefault();
          dispatch(compositionActions.moveSelected({ direction: direction as "up" | "down" | "in" | "out" }));
          return;
        }
      }
      if (mod || event.altKey) return;

      if ((key === "Delete" || key === "Backspace") && selectedId) {
        event.preventDefault();
        dispatch(compositionActions.removeSelected(undefined));
        return;
      }
      const flat = flattenTree(root);
      const current = flat.findIndex((item) => item.node.id === selectedId);
      let next = -1;
      if (key === "ArrowDown") next = Math.min(flat.length - 1, current + 1);
      else if (key === "ArrowUp") next = Math.max(0, current <= 0 ? 0 : current - 1);
      else if (key === "Home") next = 0;
      else if (key === "End") next = flat.length - 1;
      else if (key === "Escape" && selectedId) {
        dispatch(compositionActions.select(null));
        return;
      }
      if (next >= 0 && flat[next]) {
        event.preventDefault();
        dispatch(compositionActions.select((flat[next] as { node: { id: string } }).node.id));
      }
    },
    [dispatch, root, selectedId],
  );
}
