import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@atomscraft/react";
import { useAppDispatch } from "@/store/hooks";
import { uiActions } from "@/features/ui/uiSlice";

/** Copies text to the clipboard, announces the result and reports `copied` for a moment. */
export function useCopy(resetMs = 1800) {
  const dispatch = useAppDispatch();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, what = "Copied") => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        dispatch(uiActions.announce(`${what} to the clipboard.`));
        toast.success(`${what} to the clipboard`);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), resetMs);
        return true;
      } catch {
        dispatch(uiActions.announce("Copy failed. Select the text and copy it manually."));
        toast.error("Copy failed", { description: "Your browser blocked clipboard access." });
        return false;
      }
    },
    [dispatch, resetMs],
  );

  return { copied, copy };
}
