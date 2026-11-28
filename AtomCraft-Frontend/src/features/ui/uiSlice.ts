import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type UpsellReason = "compositions" | "ai";

export interface UiState {
  announcement: { text: string; seq: number };
  aiOpen: boolean;
  upsell: UpsellReason | null;
  shortcutsOpen: boolean;
}

const initialState: UiState = {
  announcement: { text: "", seq: 0 },
  aiOpen: false,
  upsell: null,
  shortcutsOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    announce(state, action: PayloadAction<string>) {
      state.announcement = { text: action.payload, seq: state.announcement.seq + 1 };
    },
    setAiOpen(state, action: PayloadAction<boolean>) {
      state.aiOpen = action.payload;
    },
    showUpsell(state, action: PayloadAction<UpsellReason>) {
      state.upsell = action.payload;
    },
    hideUpsell(state) {
      state.upsell = null;
    },
    setShortcutsOpen(state, action: PayloadAction<boolean>) {
      state.shortcutsOpen = action.payload;
    },
  },
});

export const uiActions = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
