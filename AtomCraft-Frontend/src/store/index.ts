import { configureStore } from "@reduxjs/toolkit";
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE, createTransform, persistReducer, persistStore } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { authInitialState } from "@/features/auth/authSlice";
import type { AuthState } from "@/features/auth/authSlice";
import { rootReducer } from "./rootReducer";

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

const persistedReducer = persistReducer(
  {
    key: "atomcraft-studio",
    version: 1,
    storage,
    whitelist: ["auth", "theme"],
    transforms: [authTransform],
  },
  rootReducer,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export const persistor = persistStore(store);

export type { RootState } from "./rootReducer";
export type AppDispatch = typeof store.dispatch;
