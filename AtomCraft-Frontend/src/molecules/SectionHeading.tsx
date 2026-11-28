import { Heading } from "@atomscraft/react";
import type { ReactNode } from "react";
import { CopyLinkButton } from "./CopyLinkButton";

export interface SectionHeadingProps {
  /** Id of the surrounding section. Drives the id of the heading and the copied link. */
  sectionId: string;
  /** Plain-text name, used for the accessible label of the copy button. */
  name: string;
  level?: 1 | 2 | 3 | 4;
  size?: 1 | 2 | 3 | 4 | 5 | 6;
  children?: ReactNode;
}

/**
 * A heading that deep links can focus, with a "copy link to this section" button.
 * The section element carries the id; this heading is what receives focus.
 */
export function SectionHeading({ sectionId, name, level = 2, size = 3, children }: SectionHeadingProps) {
  return (
    <div className="studio-section-heading">
      <Heading
        id={`${sectionId}-heading`}
        level={level}
        size={String(size) as "1" | "2" | "3" | "4" | "5" | "6"}
        data-section-heading=""
        tabIndex={-1}
      >
        {children ?? name}
      </Heading>
      <CopyLinkButton sectionId={sectionId} sectionName={name} />
    </div>
  );
}
