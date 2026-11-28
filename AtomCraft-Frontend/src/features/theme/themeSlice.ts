import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type StudioMode = "light" | "dark" | "system";

/** The colour mode of the Studio itself (not of a composition). Persisted. */
export interface ThemeState {
  mode: StudioMode;
}

const initialState: ThemeState = { mode: "system" };

const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<StudioMode>) {
      state.mode = action.payload;
    },
  },
});

export const themeActions = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
