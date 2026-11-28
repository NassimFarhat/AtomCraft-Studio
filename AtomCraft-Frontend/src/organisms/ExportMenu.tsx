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
import { createShareLink } from "@/codegen/share";
import { buildStarterZip } from "@/codegen/starter";
import { useCopy } from "@/hooks/useCopy";
import { registry } from "@/registry";
import { downloadBlob, downloadText, fileSafe } from "@/utils/download";

export interface ExportMenuProps {
  composition: Composition;
  /** Used for file names. */
  name: string;
  /** Called with a validated composition read from a JSON file. */
  onImport?: (composition: Composition) => void;
  /** Link to a saved project, preferred over an encoded link when set. */
  savedLink?: string;
}

/** Every way to get a composition out (and back in) from one menu. */
export function ExportMenu({ composition, name, onImport, savedLink }: ExportMenuProps) {
  const { copy } = useCopy();
  const fileInput = useRef<HTMLInputElement>(null);
  const base = fileSafe(name);

  const code = (language: "tsx" | "jsx") => generateCode(composition, registry, { language });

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

  const share = () => {
    if (savedLink) return void copy(savedLink, "Project link");
    const link = createShareLink(composition, window.location.origin);
    if (link.tooLong) {
      toast.warning("This composition is too large for a link", {
        description: "Sign in and save it, or download the JSON.",
      });
      return;
    }
    void copy(link.url, "Share link");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="outline" size="sm">
            Export <IconChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Code</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => void copy(code("tsx"), "TypeScript code")}>
            Copy code (React + TypeScript)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copy(code("jsx"), "JavaScript code")}>
            Copy code (React + JavaScript)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => downloadText(`${base}.tsx`, code("tsx"), "text/plain")}>
            Download .tsx file
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => downloadText(`${base}.jsx`, code("jsx"), "text/plain")}>
            Download .jsx file
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Composition</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => downloadText(`${base}.atomcraft.json`, toJson(composition), "application/json")}
          >
            Download composition (.json)
          </DropdownMenuItem>
          {onImport ? (
            <DropdownMenuItem onSelect={() => fileInput.current?.click()}>Import composition (.json)</DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={share}>{savedLink ? "Copy project link" : "Copy share link"}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Runnable project</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() =>
              void buildStarterZip(composition, registry, "tsx").then((blob) =>
                downloadBlob(`${base}-starter-ts.zip`, blob),
              )
            }
          >
            Download starter (Vite + TypeScript)
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              void buildStarterZip(composition, registry, "jsx").then((blob) =>
                downloadBlob(`${base}-starter-js.zip`, blob),
              )
            }
          >
            Download starter (Vite + JavaScript)
          </DropdownMenuItem>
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
