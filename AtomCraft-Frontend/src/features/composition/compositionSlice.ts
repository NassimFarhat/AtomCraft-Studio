import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import {
  COMPOSITION_SCHEMA,
  DEFAULT_THEME,
  canInsert,
  createIdFactory,
  defaultExample,
  duplicateNode,
  findInsertionPoint,
  findNode,
  findParent,
  getRegistry,
  indent,
  insertChild,
  instantiate,
  moveNode,
  moveSibling,
  outdent,
  removeNode,
  setChildren,
  setProp,
} from "@atomcraft-studio/shared";
import type {
  Composition,
  CompositionChild,
  CompositionNode,
  CompositionTheme,
  PropValue,
} from "@atomcraft-studio/shared";

export const HISTORY_LIMIT = 100;
const COALESCE_WINDOW_MS = 1500;

export interface Announcement {
  text: string;
  seq: number;
}

export interface CompositionState {
  name: string;
  present: Composition;
  past: Composition[];
  future: Composition[];
  selectedId: string | null;
  /** Id of the saved project this canvas was loaded from or saved to. */
  savedId: string | null;
  /** True when the canvas differs from the last save. */
  dirty: boolean;
  announcement: Announcement;
  lastEdit: { key: string; at: number } | null;
}

export const emptyComposition = (): Composition => ({
  schema: COMPOSITION_SCHEMA,
  package: getRegistry().package,
  theme: { ...DEFAULT_THEME },
  root: { id: "n1", component: "Stack", props: { gap: "4" } },
});

const initialState: CompositionState = {
  name: "Untitled composition",
  present: emptyComposition(),
  past: [],
  future: [],
  selectedId: null,
  savedId: null,
  dirty: false,
  announcement: { text: "", seq: 0 },
  lastEdit: null,
};

const registry = getRegistry();

function announce(state: CompositionState, text: string): void {
  state.announcement = { text, seq: state.announcement.seq + 1 };
}

/** Records the current composition in history, then makes `next` the present one. */
function commit(state: CompositionState, next: Composition, message: string): void {
  if (next === state.present) return;
  state.past.push(state.present);
  if (state.past.length > HISTORY_LIMIT) state.past.shift();
  state.future = [];
  state.present = next;
  state.dirty = true;
  state.lastEdit = null;
  announce(state, message);
}

const withRoot = (state: CompositionState, root: CompositionNode): Composition => ({ ...state.present, root });

const label = (root: CompositionNode, id: string): string => findNode(root, id)?.component ?? "component";

export interface AddPayload {
  component: string;
  /** Preferred parent. The nearest ancestor that accepts the component is used. */
  parentId?: string;
  index?: number;
}

const compositionSlice = createSlice({
  name: "composition",
  initialState,
  reducers: {
    addComponent(state, action: PayloadAction<AddPayload>) {
      const def = registry.byName.get(action.payload.component);
      if (!def) return;
      const root = state.present.root;
      const start = action.payload.parentId ?? state.selectedId ?? root.id;
      const point = findInsertionPoint(root, start, def.name, registry);
      if (!point) {
        announce(state, `${def.name} cannot be added here. Select a container first.`);
        return;
      }
      const node = instantiate(defaultExample(def), createIdFactory(root));
      const next = insertChild(root, point.parentId, node, action.payload.index ?? point.index);
      commit(state, withRoot(state, next), `${def.name} added to ${label(root, point.parentId)}.`);
      state.selectedId = node.id;
    },
    removeSelected(state, action: PayloadAction<{ id?: string } | undefined>) {
      const id = action.payload?.id ?? state.selectedId;
      const root = state.present.root;
      if (!id || id === root.id) {
        if (id === root.id) announce(state, "The root container cannot be removed.");
        return;
      }
      const location = findParent(root, id);
      const name = label(root, id);
      commit(state, withRoot(state, removeNode(root, id)), `${name} removed.`);
      state.selectedId = location?.parent.id ?? null;
    },
    duplicateSelected(state, action: PayloadAction<{ id?: string } | undefined>) {
      const id = action.payload?.id ?? state.selectedId;
      if (!id) return;
      const result = duplicateNode(state.present.root, id);
      if (!result) return;
      commit(state, withRoot(state, result.tree), `${label(state.present.root, id)} duplicated.`);
      state.selectedId = result.newId;
    },
    moveSelected(state, action: PayloadAction<{ direction: "up" | "down" | "in" | "out"; id?: string }>) {
      const id = action.payload.id ?? state.selectedId;
      if (!id) return;
      const root = state.present.root;
      const { direction } = action.payload;
      const next =
        direction === "up"
          ? moveSibling(root, id, -1)
          : direction === "down"
            ? moveSibling(root, id, 1)
            : direction === "in"
              ? indent(root, id)
              : outdent(root, id);
      if (next === root) {
        announce(state, `${label(root, id)} cannot move ${direction}.`);
        return;
      }
      // Keep structural rules: reject a move that breaks them.
      const location = findParent(next, id);
      const node = findNode(next, id);
      if (!location || !node || !isMoveAllowed(next, location.parent.id, node)) {
        announce(state, `${node?.component ?? "Component"} cannot move ${direction} here.`);
        return;
      }
      commit(state, withRoot(state, next), `${label(root, id)} moved ${direction}.`);
    },
    moveToParent(state, action: PayloadAction<{ id: string; parentId: string; index?: number }>) {
      const { id, parentId, index } = action.payload;
      const root = state.present.root;
      const node = findNode(root, id);
      if (!node) return;
      // Check the rules against the tree without the moved node, as the validator will see it.
      const without = removeNode(root, id);
      if (!canInsert(without, parentId, node.component, registry).ok) {
        announce(state, `${node.component} cannot be placed inside ${label(root, parentId)}.`);
        return;
      }
      const next = moveNode(root, id, parentId, index);
      if (next === root) return;
      commit(state, withRoot(state, next), `${node.component} moved into ${label(root, parentId)}.`);
      state.selectedId = id;
    },
    updateProp(state, action: PayloadAction<{ id: string; name: string; value: PropValue | undefined; at: number }>) {
      const { id, name, value, at } = action.payload;
      const root = state.present.root;
      const next = withRoot(state, setProp(root, id, name, value));
      const key = `${id}:${name}`;
      const coalesce = state.lastEdit?.key === key && at - state.lastEdit.at < COALESCE_WINDOW_MS;
      if (coalesce) {
        state.present = next;
        state.dirty = true;
        state.lastEdit = { key, at };
        return;
      }
      commit(state, next, `${name} changed on ${label(root, id)}.`);
      state.lastEdit = { key, at };
    },
    /** An edit made in the code view. Rapid typing is merged into one undo step. */
    applyCode(state, action: PayloadAction<{ composition: Composition; at: number }>) {
      const { composition, at } = action.payload;
      const coalesce = state.lastEdit?.key === "code" && at - state.lastEdit.at < COALESCE_WINDOW_MS;
      if (coalesce) {
        state.present = composition;
        state.dirty = true;
        state.lastEdit = { key: "code", at };
      } else {
        commit(state, composition, "Composition updated from code.");
        state.lastEdit = { key: "code", at };
      }
      if (state.selectedId && !findNode(composition.root, state.selectedId)) state.selectedId = null;
    },
    updateChildren(state, action: PayloadAction<{ id: string; children: CompositionChild[] }>) {
      const { id, children } = action.payload;
      commit(
        state,
        withRoot(state, setChildren(state.present.root, id, children)),
        `Content of ${label(state.present.root, id)} changed.`,
      );
    },
    setTheme(state, action: PayloadAction<Partial<CompositionTheme>>) {
      commit(state, { ...state.present, theme: { ...state.present.theme, ...action.payload } }, "Theme changed.");
    },
    /** Lets an untouched composition follow the Studio colour mode without an undo step. */
    adoptMode(state, action: PayloadAction<CompositionTheme["mode"]>) {
      if (state.present.theme.mode === action.payload) return;
      state.present = { ...state.present, theme: { ...state.present.theme, mode: action.payload } };
    },
    rename(state, action: PayloadAction<string>) {
      state.name = action.payload.trim().slice(0, 80) || "Untitled composition";
      state.dirty = true;
    },
    select(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
    },
    /** Replaces the whole composition (AI result, import, share link, loading a project). */
    replaceComposition(
      state,
      action: PayloadAction<{
        composition: Composition;
        name?: string;
        savedId?: string | null;
        history?: boolean;
        message?: string;
      }>,
    ) {
      const { composition, name, savedId, history = true, message } = action.payload;
      if (history) {
        commit(state, composition, message ?? "Composition replaced. Undo is available.");
      } else {
        state.past = [];
        state.future = [];
        state.present = composition;
        state.dirty = false;
        announce(state, message ?? "Composition loaded.");
      }
      if (name !== undefined) state.name = name;
      if (savedId !== undefined) {
        state.savedId = savedId;
        if (!history) state.dirty = false;
      }
      state.selectedId = null;
    },
    newComposition(state) {
      state.name = "Untitled composition";
      state.present = emptyComposition();
      state.past = [];
      state.future = [];
      state.selectedId = null;
      state.savedId = null;
      state.dirty = false;
      announce(state, "New empty composition.");
    },
    markSaved(state, action: PayloadAction<{ id: string; name: string }>) {
      state.savedId = action.payload.id;
      state.name = action.payload.name;
      state.dirty = false;
      announce(state, `Saved ${action.payload.name}.`);
    },
    undo(state) {
      const previous = state.past.pop();
      if (!previous) {
        announce(state, "Nothing to undo.");
        return;
      }
      state.future.push(state.present);
      state.present = previous;
      state.dirty = true;
      state.lastEdit = null;
      if (state.selectedId && !findNode(previous.root, state.selectedId)) state.selectedId = null;
      announce(state, "Undone.");
    },
    redo(state) {
      const next = state.future.pop();
      if (!next) {
        announce(state, "Nothing to redo.");
        return;
      }
      state.past.push(state.present);
      state.present = next;
      state.dirty = true;
      state.lastEdit = null;
      if (state.selectedId && !findNode(next.root, state.selectedId)) state.selectedId = null;
      announce(state, "Redone.");
    },
    announceMessage(state, action: PayloadAction<string>) {
      announce(state, action.payload);
    },
  },
});

/** After a move, the node's new parent must still accept it. */
function isMoveAllowed(tree: CompositionNode, parentId: string, node: CompositionNode): boolean {
  const without = removeNode(tree, node.id);
  return canInsert(without, parentId, node.component, registry).ok;
}

export const compositionActions = compositionSlice.actions;
export const compositionReducer = compositionSlice.reducer;
