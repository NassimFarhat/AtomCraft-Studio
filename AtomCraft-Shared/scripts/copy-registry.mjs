// tsc does not copy JSON that is only imported with an import attribute in every setup; make it explicit.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("dist/registry", { recursive: true });
copyFileSync(
  "src/registry/components.generated.json",
  "dist/registry/components.generated.json",
);
