import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import {
  COMPOSITION_SCHEMA,
  DEFAULT_THEME,
  createIdFactory,
  findNode,
  getRegistry,
  instantiate,
  setChildren,
  setProp,
} from "@atomcraft-studio/shared";
import type { Composition, CompositionChild, CompositionTheme, PropValue } from "@atomcraft-studio/shared";

export type CodeLanguage = "tsx" | "jsx";

/**
 * The playground has one source of truth: a single composition. The preview, the
 * props panel and the code panel are all derived from `composition`.
 */
export interface PlaygroundState {
  componentName: string | null;
  composition: Composition;
  selectedId: string | null;
  language: CodeLanguage;
}

const registry = getRegistry();

/** The composition that shows a component in its default configuration. */
export function compositionFor(
  componentName: string,
  theme: CompositionTheme = DEFAULT_THEME,
): Composition | undefined {
  const def = registry.byName.get(componentName);
  if (!def) return undefined;
  return {
    schema: COMPOSITION_SCHEMA,
    package: registry.package,
    theme: { ...theme },
    root: instantiate(def.example, createIdFactory()),
  };
}

const placeholder = (): Composition => ({
  schema: COMPOSITION_SCHEMA,
  package: registry.package,
  theme: { ...DEFAULT_THEME },
  root: { id: "n1", component: "Stack", props: {} },
});

const initialState: PlaygroundState = {
  componentName: null,
  composition: placeholder(),
  selectedId: null,
  language: "tsx",
};

const playgroundSlice = createSlice({
  name: "playground",
  initialState,
  reducers: {
    /** Opens a component with its default example, keeping the chosen theme. */
    openComponent(state, action: PayloadAction<{ name: string; mode: CompositionTheme["mode"] }>) {
      const composition = compositionFor(action.payload.name, {
        ...state.composition.theme,
        mode: action.payload.mode,
      });
      if (!composition) return;
      state.componentName = action.payload.name;
      state.composition = composition;
      state.selectedId = composition.root.id;
    },
    reset(state) {
      if (!state.componentName) return;
      const composition = compositionFor(state.componentName, state.composition.theme);
      if (!composition) return;
      state.composition = composition;
      state.selectedId = composition.root.id;
    },
    select(state, action: PayloadAction<string>) {
      if (findNode(state.composition.root, action.payload)) state.selectedId = action.payload;
    },
    updateProp(state, action: PayloadAction<{ id: string; name: string; value: PropValue | undefined }>) {
      const { id, name, value } = action.payload;
      state.composition = { ...state.composition, root: setProp(state.composition.root, id, name, value) };
    },
    updateChildren(state, action: PayloadAction<{ id: string; children: CompositionChild[] }>) {
      state.composition = {
        ...state.composition,
        root: setChildren(state.composition.root, action.payload.id, action.payload.children),
      };
    },
    setTheme(state, action: PayloadAction<Partial<CompositionTheme>>) {
      state.composition = { ...state.composition, theme: { ...state.composition.theme, ...action.payload } };
    },
    /** Applies a composition that came from editing the code or from the AI. */
    applyComposition(state, action: PayloadAction<Composition>) {
      state.composition = action.payload;
      if (!state.selectedId || !findNode(action.payload.root, state.selectedId))
        state.selectedId = action.payload.root.id;
    },
    setLanguage(state, action: PayloadAction<CodeLanguage>) {
      state.language = action.payload;
    },
  },
});

export const playgroundActions = playgroundSlice.actions;
export const playgroundReducer = playgroundSlice.reducer;
