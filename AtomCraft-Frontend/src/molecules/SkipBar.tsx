import { SkipLink } from "@atomscraft/react";
import { focusSection } from "@/hooks/useHashFocus";

export interface SkipTarget {
  id: string;
  label: string;
}

export interface SkipBarProps {
  targets: SkipTarget[];
  onBeforeFocus?: (target: SkipTarget) => void;
}

/**
 * Page-level skip links. They are hidden until focused, so the first Tab on a page
 * offers a jump to each major region. Activating one moves focus to that section.
 */
export function SkipBar({ targets, onBeforeFocus }: SkipBarProps) {
  return (
    <nav aria-label="Skip to section" data-slot="skip-bar">
      {targets.map((target) => (
        <SkipLink
          key={target.id}
          href={`#${target.id}`}
          onClick={(event) => {
            event.preventDefault();
            history.replaceState(null, "", `#${target.id}`);
            onBeforeFocus?.(target);
            requestAnimationFrame(() => focusSection(target.id));
          }}
        >
          {target.label}
        </SkipLink>
      ))}
    </nav>
  );
}
