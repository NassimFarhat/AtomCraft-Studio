import { useCallback, useState } from "react";
import type { KeyboardEvent } from "react";

interface Options {
  count: number;
  /** Arrow keys that move focus. A list uses vertical, a grid uses both. */
  orientation?: "vertical" | "horizontal" | "both";
  /** How far PageUp and PageDown jump. */
  pageSize?: number;
}

/**
 * Roving tabindex (WAI-ARIA Authoring Practices): one item is in the tab order,
 * arrow keys move between items, Home and End jump to the ends.
 */
export function useRovingTabindex({ count, orientation = "vertical", pageSize = 10 }: Options) {
  const [active, setActive] = useState(0);
  const current = Math.min(active, Math.max(0, count - 1));

  const focusIndex = useCallback((index: number, container: HTMLElement) => {
    const items = container.querySelectorAll<HTMLElement>("[data-roving-item]");
    items[index]?.focus();
    setActive(index);
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const forward =
        orientation === "horizontal"
          ? ["ArrowRight"]
          : orientation === "vertical"
            ? ["ArrowDown"]
            : ["ArrowDown", "ArrowRight"];
      const backward =
        orientation === "horizontal"
          ? ["ArrowLeft"]
          : orientation === "vertical"
            ? ["ArrowUp"]
            : ["ArrowUp", "ArrowLeft"];
      let next = current;
      if (forward.includes(event.key)) next = Math.min(count - 1, current + 1);
      else if (backward.includes(event.key)) next = Math.max(0, current - 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = count - 1;
      else if (event.key === "PageDown") next = Math.min(count - 1, current + pageSize);
      else if (event.key === "PageUp") next = Math.max(0, current - pageSize);
      else return;
      event.preventDefault();
      focusIndex(next, event.currentTarget);
    },
    [count, current, focusIndex, orientation, pageSize],
  );

  /** Props for the item at `index`: only the active one is tabbable. */
  const itemProps = (index: number) => ({
    "data-roving-item": "",
    tabIndex: index === current ? 0 : -1,
    onFocus: () => setActive(index),
  });

  return { activeIndex: current, setActive, onKeyDown, itemProps };
}
