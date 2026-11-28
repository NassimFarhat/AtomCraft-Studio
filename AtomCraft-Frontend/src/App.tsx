import { useEffect } from "react";
import type { ReactNode } from "react";
import { AtomCraftProvider, Toaster } from "@atomscraft/react";
import { authActions, restoreSession } from "@/features/auth/authSlice";
import { themeActions } from "@/features/theme/themeSlice";
import { bindHttp } from "@/services/http";
import { store } from "@/store";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

/**
 * Application root: applies the Studio theme through AtomCraftProvider, connects
 * the HTTP client to the store and silently restores the session once.
 */
/** Guards against React StrictMode running the startup effect twice: a refresh token can be spent once. */
let sessionRestoreStarted = false;

/** The Studio's own accent. Surfaces stay neutral, so the components it shows stand out. */
const STUDIO_THEME = "violet";

export function App({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);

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
    <AtomCraftProvider mode={mode} theme={STUDIO_THEME} onModeChange={(next) => dispatch(themeActions.setMode(next))}>
      {children}
      <Toaster position="bottom-start" />
    </AtomCraftProvider>
  );
}
