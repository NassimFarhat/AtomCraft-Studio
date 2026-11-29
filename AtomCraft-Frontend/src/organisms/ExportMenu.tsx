import { useRef } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconChevronDown,
  toast,
} from "@atomscraft/react";
import { formatIssues, validateComposition } from "@atomcraft-studio/shared";
import type { Composition } from "@atomcraft-studio/shared";
import { INSTALL_COMMAND, generateCode, toJson } from "@/codegen/generate";
import { STUDIO_CONFIG } from "@/config/studio-config";
import type { StudioExportFormat } from "@/config/studio-config";
import { useCopy } from "@/hooks/useCopy";
import { registry } from "@/registry";
import { downloadText, fileSafe } from "@/utils/download";

export interface ExportMenuProps {
  composition: Composition;
  /** Used for file names. */
  name: string;
  /** Called with a validated composition read from a JSON file. */
  onImport?: (composition: Composition) => void;
}

/** The two export formats (React code and composition JSON), plus JSON import. */
export function ExportMenu({ composition, name, onImport }: ExportMenuProps) {
  const { copy } = useCopy();
  const fileInput = useRef<HTMLInputElement>(null);
  const base = fileSafe(name);
  const code = (language: StudioExportFormat) => generateCode(composition, registry, { language });

  const importFile = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const result = validateComposition(parsed, registry);
      if (!result.ok) {
        toast.error("That file is not a valid AtomCraft composition", {
          description: formatIssues(result.issues.slice(0, 3)),
        });
        return;
      }
      onImport?.(parsed as Composition);
      toast.success("Composition imported");
    } catch {
      toast.error("That file is not valid JSON");
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="outline" tone="neutral" size="sm">
            Export <IconChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>React</DropdownMenuLabel>
          {STUDIO_CONFIG.exportFormats.map((format) => (
            <DropdownMenuItem
              key={`copy-${format.id}`}
              onSelect={() => void copy(code(format.id), `${format.label} code`)}
            >
              Copy {format.id.toUpperCase()}
            </DropdownMenuItem>
          ))}
          {STUDIO_CONFIG.exportFormats.map((format) => (
            <DropdownMenuItem
              key={`download-${format.id}`}
              onSelect={() => downloadText(`${base}.${format.extension}`, code(format.id))}
            >
              Download .{format.extension}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Composition JSON</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => downloadText(`${base}.json`, toJson(composition), "application/json")}>
            Download .json
          </DropdownMenuItem>
          {onImport ? (
            <DropdownMenuItem onSelect={() => fileInput.current?.click()}>Import .json</DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void copy(INSTALL_COMMAND, "Install command")}>
            Copy install command
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Import a composition JSON file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void importFile(file);
        }}
      />
    </>
  );
}
