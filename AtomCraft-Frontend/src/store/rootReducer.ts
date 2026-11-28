import { combineReducers } from "@reduxjs/toolkit";
import { authReducer } from "@/features/auth/authSlice";
import { compositionReducer } from "@/features/composition/compositionSlice";
import { playgroundReducer } from "@/features/playground/playgroundSlice";
import { themeReducer } from "@/features/theme/themeSlice";
import { uiReducer } from "@/features/ui/uiSlice";

export const rootReducer = combineReducers({
  auth: authReducer,
  theme: themeReducer,
  playground: playgroundReducer,
  composition: compositionReducer,
  ui: uiReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
