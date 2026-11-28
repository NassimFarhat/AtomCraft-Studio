import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type UpsellReason = "compositions" | "ai";

/** App-wide UI state shared by distant components: announcements and global overlays. */
export interface UiState {
  announcement: { text: string; seq: number };
  aiOpen: boolean;
  searchOpen: boolean;
  upsell: UpsellReason | null;
}

const initialState: UiState = {
  announcement: { text: "", seq: 0 },
  aiOpen: false,
  searchOpen: false,
  upsell: null,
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
    setSearchOpen(state, action: PayloadAction<boolean>) {
      state.searchOpen = action.payload;
    },
    showUpsell(state, action: PayloadAction<UpsellReason>) {
      state.upsell = action.payload;
    },
    hideUpsell(state) {
      state.upsell = null;
    },
  },
});

export const uiActions = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
