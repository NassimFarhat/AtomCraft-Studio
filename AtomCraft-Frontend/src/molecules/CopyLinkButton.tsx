import { IconButton, IconCopy, IconCircleCheck } from "@atomscraft/react";
import { useLocation } from "react-router-dom";
import { useCopy } from "@/hooks/useCopy";

export interface CopyLinkButtonProps {
  /** Id of the section the link points to. */
  sectionId: string;
  /** Human name of the section, used in the accessible label. */
  sectionName: string;
  /** Lets a roving-tabindex list keep this button out of the tab order. */
  tabIndex?: number;
}

/** "Copy link to this section": puts a deep link to the section on the clipboard. */
export function CopyLinkButton({ sectionId, sectionName, tabIndex }: CopyLinkButtonProps) {
  const { pathname, search } = useLocation();
  const { copied, copy } = useCopy();
  const link = `${window.location.origin}${pathname}${search}#${sectionId}`;
  return (
    <IconButton
      label={copied ? "Link copied" : `Copy link to ${sectionName}`}
      variant="ghost"
      tone="neutral"
      size="sm"
      {...(tabIndex !== undefined ? { tabIndex } : {})}
      onClick={() => void copy(link, "Link")}
    >
      {copied ? <IconCircleCheck /> : <IconCopy />}
    </IconButton>
  );
}
