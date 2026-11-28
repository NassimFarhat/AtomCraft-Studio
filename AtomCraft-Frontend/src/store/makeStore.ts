import { configureStore } from "@reduxjs/toolkit";
import { rootReducer } from "./rootReducer";
import type { RootState } from "./rootReducer";

/** A plain (non-persisted) store. Used by tests and wrapped by the persisted app store. */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    ...(preloadedState ? { preloadedState: preloadedState as RootState } : {}),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
