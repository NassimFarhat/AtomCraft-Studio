import { useCallback } from "react";
import { themeActions } from "@/features/theme/themeSlice";
import type { ThemeState } from "@/features/theme/themeSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

/** The persisted visual preferences used by the complete Studio shell. */
export function useStudioTheme() {
  const preferences = useAppSelector((state) => state.theme);
  const dispatch = useAppDispatch();
  const setPreferences = useCallback(
    (change: Partial<ThemeState>) => dispatch(themeActions.setPreferences(change)),
    [dispatch],
  );
  return { preferences, setPreferences };
}
