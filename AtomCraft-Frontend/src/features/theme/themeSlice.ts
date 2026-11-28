import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { THEME_NAMES } from "@atomcraft-studio/shared";

export type StudioMode = "light" | "dark" | "system";
export type StudioThemeName = (typeof THEME_NAMES)[number];

/** The appearance of the Studio itself (not of a composition). Persisted. */
export interface ThemeState {
  mode: StudioMode;
  theme: StudioThemeName;
}

const initialState: ThemeState = { mode: "system", theme: "indigo" };

const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<StudioMode>) {
      state.mode = action.payload;
    },
    setTheme(state, action: PayloadAction<StudioThemeName>) {
      state.theme = action.payload;
    },
  },
});

export const themeActions = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
