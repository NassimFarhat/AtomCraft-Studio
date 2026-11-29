import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { CompositionTheme } from "@atomcraft-studio/shared";

export type StudioMode = "light" | "dark" | "system";

/** The complete visual configuration of the Studio shell. Persisted with Redux. */
export interface ThemeState {
  mode: StudioMode;
  theme: CompositionTheme["theme"];
  density: CompositionTheme["density"];
  shape: CompositionTheme["shape"];
  contrast: CompositionTheme["contrast"];
}

const initialState: ThemeState = {
  mode: "system",
  theme: "violet",
  density: "comfortable",
  shape: "rounded",
  contrast: "normal",
};

const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<StudioMode>) {
      state.mode = action.payload;
    },
    setPreferences(state, action: PayloadAction<Partial<ThemeState>>) {
      Object.assign(state, action.payload);
    },
  },
});

export const themeActions = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
