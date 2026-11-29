import { useEffect } from "react";
import type { ReactNode } from "react";
import { AtomCraftProvider, Toaster } from "@atomscraft/react";
import { THEME_NAMES } from "@atomcraft-studio/shared";
import { authActions, restoreSession } from "@/features/auth/authSlice";
import { themeActions } from "@/features/theme/themeSlice";
import { bindHttp } from "@/services/http";
import { store } from "@/store";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

/**
 * Application root: applies the complete Studio theme through AtomCraftProvider,
 * connects the HTTP client to the store and silently restores the session once.
 */
/** Guards against React StrictMode running the startup effect twice: a refresh token can be spent once. */
let sessionRestoreStarted = false;

export function App({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const studioTheme = useAppSelector((state) => state.theme);

  useEffect(() => {
    bindHttp({
      getToken: () => store.getState().auth?.accessToken ?? undefined,
      onToken: (token) => store.dispatch(authActions.tokenRefreshed(token)),
      onAuthFailure: () => store.dispatch(authActions.sessionExpired()),
    });
    if (!sessionRestoreStarted) {
      sessionRestoreStarted = true;
      void dispatch(restoreSession());
    }
  }, [dispatch]);

  return (
    <AtomCraftProvider
      mode={studioTheme.mode}
      theme={studioTheme.theme}
      density={studioTheme.density}
      shape={studioTheme.shape}
      contrast={studioTheme.contrast}
      onModeChange={(next) => dispatch(themeActions.setMode(next))}
      onThemeChange={(next) => {
        if (next && THEME_NAMES.includes(next as (typeof THEME_NAMES)[number])) {
          dispatch(themeActions.setPreferences({ theme: next as (typeof THEME_NAMES)[number] }));
        }
      }}
      onDensityChange={(next) => {
        if (next) dispatch(themeActions.setPreferences({ density: next }));
      }}
      onShapeChange={(next) => {
        if (next) dispatch(themeActions.setPreferences({ shape: next }));
      }}
      onContrastChange={(next) => {
        if (next) dispatch(themeActions.setPreferences({ contrast: next }));
      }}
    >
      {children}
      <Toaster position="bottom-start" />
    </AtomCraftProvider>
  );
}
