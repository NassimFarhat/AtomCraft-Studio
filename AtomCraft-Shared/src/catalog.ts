/**
 * Compact text catalog of the registry, used in the AI prompt so the model only
 * knows real components, real props and real enum values.
 */
import { NOT_IN_PALETTE } from "./registry/index.js";
import { isSerializableProp } from "./validator.js";
import type { Registry, RegistryComponent, RegistryProp } from "./types.js";

/** Native attributes worth telling the model about. */
const NATIVE_HINTS = new Set([
  "disabled",
  "placeholder",
  "type",
  "name",
  "href",
  "required",
  "rows",
  "aria-label",
]);

function describeProp(prop: RegistryProp): string {
  const star = prop.required ? "*" : "";
  switch (prop.kind) {
    case "enum":
      return `${star}${prop.name}=${(prop.options ?? []).join("|")}`;
    case "array": {
      const fields =
        prop.items?.kind === "object"
          ? (prop.items.fields ?? [])
              .map(
                (f) =>
                  `${f.required ? "*" : ""}${f.name}:${f.kind === "enum" ? (f.options ?? []).join("/") : f.kind}`,
              )
              .join(",")
          : (prop.items?.kind ?? "any");
      return `${star}${prop.name}=[{${fields}}]`;
    }
    case "object":
      return `${star}${prop.name}={${(prop.fields ?? []).map((f) => `${f.required ? "*" : ""}${f.name}:${f.kind === "enum" ? (f.options ?? []).join("/") : f.kind}`).join(",")}}`;
    default:
      return `${star}${prop.name}:${prop.kind === "node" ? "text" : prop.kind}`;
  }
}

function describeComponent(component: RegistryComponent): string {
  const props = component.props
    .filter(
      (p) =>
        isSerializableProp(p) &&
        (p.origin === "library" || NATIVE_HINTS.has(p.name)),
    )
    .filter((p) => p.name !== "asChild" && p.name !== "className")
    .map(describeProp)
    .join(" ");
  const rules: string[] = [];
  if (!component.acceptsChildren) rules.push("no children");
  else if (component.allowedChildren)
    rules.push(`children only: ${component.allowedChildren.join("|")}`);
  else if (component.childrenMode === "single")
    rules.push("exactly one element child");
  else rules.push("children: text or components");
  if (component.requiredParent)
    rules.push(`inside: ${component.requiredParent.join("|")}`);
  return `${component.name} (${rules.join("; ")})${props ? ` ${props}` : ""}`;
}

export interface CatalogOptions {
  /** Restrict to these names (plus the parts they need). Default: every component. */
  only?: string[];
}

/** One line per component. `*` marks required props, `=a|b` lists enum values. */
export function buildCatalog(
  registry: Registry,
  options: CatalogOptions = {},
): string {
  const icons = registry.components
    .filter((c) => /^Icon[A-Z]/.test(c.name) && c.name !== "IconButton")
    .map((c) => c.name);
  const lines = registry.components
    .filter(
      (c) =>
        !icons.includes(c.name) &&
        !NOT_IN_PALETTE.includes(c.name) &&
        !c.codeOnly,
    )
    .filter((c) => !options.only || options.only.includes(c.name))
    .map(describeComponent);
  if (icons.length) {
    lines.push(
      `Icons (props: label:string size=xs|sm|md|lg|xl; no children): ${icons.join(", ")}`,
    );
  }
  return lines.join("\n");
}
