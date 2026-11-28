import { Button, IconCopy, IconCircleCheck } from "@atomscraft/react";
import { INSTALL_COMMAND } from "@/codegen/generate";
import { useCopy } from "@/hooks/useCopy";

/** The exact install command, always visible, with a copy button. */
export function InstallLine() {
  const { copied, copy } = useCopy();
  return (
    <div className="studio-toolbar-row">
      <code className="studio-mono" aria-label="Install command">
        {INSTALL_COMMAND}
      </code>
      <Button size="sm" variant="ghost" tone="neutral" onClick={() => void copy(INSTALL_COMMAND, "Install command")}>
        {copied ? <IconCircleCheck /> : <IconCopy />} {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
