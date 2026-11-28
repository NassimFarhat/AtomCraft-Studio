import { Button } from "@atomscraft/react";
import { useCopy } from "@/hooks/useCopy";
import { CodeEditor } from "./CodeEditor";

export interface CodeViewerProps {
  code: string;
  filename: string;
  label: string;
}

/** Read-only highlighted code with a copy button. */
export function CodeViewer({ code, filename, label }: CodeViewerProps) {
  const { copied, copy } = useCopy();
  return (
    <CodeEditor
      value={code}
      filename={filename}
      label={label}
      actions={
        <Button size="xs" variant="soft" tone="neutral" onClick={() => void copy(code, "Code")}>
          {copied ? "Copied" : "Copy"}
        </Button>
      }
    />
  );
}
