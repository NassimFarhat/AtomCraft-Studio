import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Alert, Button, SegmentedControl, Text } from "@atomscraft/react";
import type { Composition } from "@atomcraft-studio/shared";
import { generateCode } from "@/codegen/generate";
import type { CodeLanguage } from "@/codegen/generate";
import { parseCode } from "@/codegen/parse";
import { useCopy } from "@/hooks/useCopy";
import { CodeEditor } from "@/molecules/CodeEditor";
import { InstallLine } from "@/molecules/InstallLine";
import { registry } from "@/registry";
import { downloadText, fileSafe } from "@/utils/download";

export interface CodePanelProps {
  composition: Composition;
  /** Called with a composition that parsed and validated after the user edited the code. */
  onCodeChange: (composition: Composition) => void;
  language: CodeLanguage;
  onLanguageChange: (language: CodeLanguage) => void;
  /** Base name for the downloaded file. */
  name: string;
  idPrefix?: string;
}

/**
 * Generated code, kept in sync with the composition, and editable: an edit that
 * parses back into the schema updates the preview; one that does not shows an
 * error and leaves the preview on the last good composition.
 */
export function CodePanel({
  composition,
  onCodeChange,
  language,
  onLanguageChange,
  name,
  idPrefix = "code",
}: CodePanelProps) {
  const generated = useMemo(() => generateCode(composition, registry, { language }), [composition, language]);
  const [draft, setDraft] = useState(generated);
  const [error, setError] = useState<{ message: string; line?: number } | null>(null);
  const appliedFromEditor = useRef<Composition | null>(null);
  const previous = useRef(language);
  const errorId = useId();
  const { copy } = useCopy();

  // Show new generated code when the composition changes elsewhere (controls, undo, AI).
  // Edits made in this editor are not overwritten while the user types.
  useEffect(() => {
    if (appliedFromEditor.current === composition && previous.current === language) return;
    appliedFromEditor.current = null;
    previous.current = language;
    setDraft(generated);
    setError(null);
  }, [composition, generated, language]);

  const onEdit = (text: string) => {
    setDraft(text);
    const result = parseCode(text, registry, composition);
    if (result.ok) {
      setError(null);
      appliedFromEditor.current = result.composition;
      onCodeChange(result.composition);
    } else {
      setError({ message: result.error, ...(result.line ? { line: result.line } : {}) });
    }
  };

  const languageName = language === "tsx" ? "TypeScript" : "JavaScript";

  return (
    <div className="studio-panel" id={`${idPrefix}-panel`}>
      <div className="studio-panel__header">
        <SegmentedControl
          label="Code language"
          options={[
            { value: "tsx", label: "TypeScript" },
            { value: "jsx", label: "JavaScript" },
          ]}
          value={language}
          onValueChange={(next) => onLanguageChange(next as CodeLanguage)}
        />
        <Text size="xs" tone="secondary">
          Edit the code: valid changes update the preview.
        </Text>
      </div>
      <CodeEditor
        value={draft}
        onChange={onEdit}
        filename={`${fileSafe(name)}.${language}`}
        label={`Generated ${languageName} code, editable`}
        invalid={error !== null}
        {...(error ? { describedBy: errorId } : {})}
        actions={
          <>
            <Button
              size="xs"
              variant="ghost"
              tone="neutral"
              disabled={draft === generated && !error}
              onClick={() => {
                appliedFromEditor.current = null;
                setDraft(generated);
                setError(null);
              }}
            >
              Reset
            </Button>
            <Button
              size="xs"
              variant="ghost"
              tone="neutral"
              onClick={() => downloadText(`${fileSafe(name)}.${language}`, draft)}
            >
              Download
            </Button>
            <Button size="xs" variant="soft" tone="neutral" onClick={() => void copy(draft, "Code")}>
              Copy
            </Button>
          </>
        }
      />
      {error ? (
        <Alert tone="danger" title="This code cannot be read yet" id={errorId} role="alert">
          <pre className="studio-inline-error">
            {error.line ? `Line ${error.line}: ` : ""}
            {error.message}
          </pre>
          The preview still shows your last valid version.
        </Alert>
      ) : null}
      <InstallLine />
    </div>
  );
}
