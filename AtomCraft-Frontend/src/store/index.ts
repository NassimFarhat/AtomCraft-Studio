import { configureStore } from "@reduxjs/toolkit";
import type { Reducer } from "@reduxjs/toolkit";
import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  createTransform,
  persistReducer,
  persistStore,
} from "redux-persist";
import { authInitialState } from "@/features/auth/authSlice";
import type { AuthState } from "@/features/auth/authSlice";
import { rootReducer } from "./rootReducer";
import type { RootState } from "./rootReducer";
import { localStorageEngine } from "./storage";

/**
 * What survives a reload: the Studio theme and the signed-in profile.
 * The access token is deliberately not persisted; it is recovered silently from
 * the httpOnly refresh cookie (see `restoreSession`).
 */
const authTransform = createTransform<AuthState, Pick<AuthState, "user">>(
  (inbound) => ({ user: inbound.user }),
  (outbound) => ({ ...authInitialState, user: outbound.user }),
  { whitelist: ["auth"] },
);

const persistedReducer = persistReducer<RootState>(
  {
    key: "atomcraft-studio",
    version: 1,
    storage: localStorageEngine,
    whitelist: ["auth", "theme"],
    transforms: [authTransform],
  },
  rootReducer as unknown as Reducer<RootState>,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export const persistor = persistStore(store);

export type { RootState };
export type AppDispatch = typeof store.dispatch;
