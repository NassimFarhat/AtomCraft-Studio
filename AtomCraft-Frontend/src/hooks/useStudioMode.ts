import { useEffect, useState } from "react";
import { useAppSelector } from "@/store/hooks";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** The Studio's colour mode with `system` resolved to light or dark. Previews default to it. */
export function useStudioMode(): "light" | "dark" {
  const mode = useAppSelector((state) => state.theme.mode);
  const [systemDark, setSystemDark] = useState(
    () => typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches,
  );

  useEffect(() => {
    if (mode !== "system" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => setSystemDark(query.matches);
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [mode]);

  return mode === "system" ? (systemDark ? "dark" : "light") : mode;
}
