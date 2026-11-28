import { useEffect } from "react";

/** Sets the document title for the current page, so screen readers announce each route. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | AtomCraft Studio`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
