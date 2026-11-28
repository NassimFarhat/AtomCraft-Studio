import { useEffect, useState } from "react";
import { VisuallyHidden } from "@atomscraft/react";
import { useAppSelector } from "@/store/hooks";

/**
 * One polite live region for the whole app. Redux slices write announcements
 * (add, remove, move, undo, AI results); screen readers hear the latest one.
 */
export function LiveRegion() {
  const fromComposition = useAppSelector((state) => state.composition.announcement);
  const fromUi = useAppSelector((state) => state.ui.announcement);
  const [message, setMessage] = useState({ text: "", flip: false });

  // Each slice has its own counter, so react to whichever one changed last.
  useEffect(() => {
    if (fromComposition.text) setMessage((m) => ({ text: fromComposition.text, flip: !m.flip }));
  }, [fromComposition]);
  useEffect(() => {
    if (fromUi.text) setMessage((m) => ({ text: fromUi.text, flip: !m.flip }));
  }, [fromUi]);

  // Alternate a trailing non-breaking space so the same message twice is still announced.
  return (
    <VisuallyHidden>
      <div role="status" aria-live="polite" aria-atomic="true" data-testid="live-region">
        {message.text ? `${message.text}${message.flip ? " " : ""}` : ""}
      </div>
    </VisuallyHidden>
  );
}
