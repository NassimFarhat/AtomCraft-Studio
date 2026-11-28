import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Opens a section by its id: scrolls it into view (without animation when the
 * user prefers reduced motion) and moves focus to its heading, so keyboard and
 * screen-reader users land where the link points.
 */
export function focusSection(id: string): boolean {
  const section = document.getElementById(id);
  if (!section) return false;
  const heading = section.matches("[data-section-heading]")
    ? section
    : (section.querySelector<HTMLElement>("[data-section-heading]") ?? section);
  if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  section.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
  return true;
}

/**
 * Runs `focusSection` for the current URL hash, on arrival and whenever the hash
 * changes. `ready` delays the first attempt until the target has rendered.
 */
export function useHashFocus(ready = true): void {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const id = decodeURIComponent(hash.slice(1));
    // Wait for the next frame so lazily rendered sections exist.
    const frame = requestAnimationFrame(() => {
      focusSection(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, pathname, ready]);
}
