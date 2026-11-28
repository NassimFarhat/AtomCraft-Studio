import { useMemo, useRef } from "react";
import type { ReactNode, UIEvent } from "react";
import { tokenize } from "@/utils/highlight";

export interface CodeEditorProps {
  value: string;
  /** Omit for a read-only viewer. */
  onChange?: (value: string) => void;
  /** Accessible name of the text area. */
  label: string;
  /** Shown in the tab of the editor header, e.g. `Composition.tsx`. */
  filename: string;
  /** Buttons for the header (copy, download...). */
  actions?: ReactNode;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * An editor with syntax colours and line numbers. A transparent textarea sits exactly on
 * top of the highlighted code, so typing, selection, undo and screen readers stay native.
 */
export function CodeEditor({
  value,
  onChange,
  label,
  filename,
  actions,
  invalid = false,
  describedBy,
}: CodeEditorProps) {
  const tokens = useMemo(() => tokenize(value), [value]);
  const lineCount = value.split("\n").length;
  const highlight = useRef<HTMLPreElement>(null);
  const gutter = useRef<HTMLDivElement>(null);

  const syncScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = event.currentTarget;
    if (highlight.current) {
      highlight.current.scrollTop = scrollTop;
      highlight.current.scrollLeft = scrollLeft;
    }
    if (gutter.current) gutter.current.scrollTop = scrollTop;
  };

  return (
    <div className="studio-editor" data-invalid={invalid || undefined}>
      <div className="studio-editor__bar">
        <span className="studio-editor__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="studio-editor__file">{filename}</span>
        <span className="studio-editor__actions">{actions}</span>
      </div>
      <div className="studio-editor__body">
        <div ref={gutter} className="studio-editor__gutter" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <div className="studio-editor__surface">
          <pre ref={highlight} className="studio-editor__code" aria-hidden="true">
            {tokens.map((token, i) => (
              <span key={i} data-token={token.type}>
                {token.text}
              </span>
            ))}
            {"\n"}
          </pre>
          <textarea
            className="studio-editor__input"
            value={value}
            readOnly={!onChange}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={label}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            wrap="off"
            onChange={(event) => onChange?.(event.target.value)}
            onScroll={syncScroll}
          />
        </div>
      </div>
    </div>
  );
}
