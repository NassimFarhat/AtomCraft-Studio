/**
 * Composition -> React source.
 *
 * Output uses only the published packages: `@atomscraft/css` for styles and
 * `@atomscraft/react` for components. Every prop comes from the composition,
 * which the shared validator has already checked against the real types.
 */
import { callbackSource, isNode } from "@atomcraft-studio/shared";
import type {
  Composition,
  CompositionChild,
  CompositionNode,
  Registry,
  RegistryComponent,
  TypeSchema,
} from "@atomcraft-studio/shared";

export type CodeLanguage = "tsx" | "jsx";

export interface GenerateOptions {
  language?: CodeLanguage;
  /** Name of the exported component. */
  componentName?: string;
  /** Include the `import "@atomscraft/css"` line. Leave it out when the app already imports the stylesheet once. */
  includeCssImport?: boolean;
  /** Include the AtomCraftProvider that carries the theme attributes. Default true. */
  includeProvider?: boolean;
}

export const LIBRARY_PACKAGES = { react: "@atomscraft/react", css: "@atomscraft/css" } as const;
export const INSTALL_COMMAND = `npm install ${LIBRARY_PACKAGES.react} ${LIBRARY_PACKAGES.css} react react-dom`;

/** Callback sources are keyed "ts" or "js"; the file languages are "tsx" and "jsx". */
const sourceKind = (language: CodeLanguage): "ts" | "js" => (language === "tsx" ? "ts" : "js");

const INDENT = "  ";
const MAX_LINE = 96;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const SAFE_ATTRIBUTE_TEXT = /^[^"\\\n\r{}<>&]*$/;
const SAFE_JSX_TEXT = /^[^{}<>&\n\r]*$/;

/* ----------------------------------------------------------------- literals */

/** A JavaScript literal for a value, using the schema to spot dates and required callbacks. */
function literal(value: unknown, schema: TypeSchema | undefined, language: CodeLanguage): string {
  if (schema?.kind === "date" && typeof value === "string") return `new Date(${JSON.stringify(value)})`;
  if (Array.isArray(value)) {
    const items = schema?.kind === "array" ? schema.items : undefined;
    return `[${value.map((item) => literal(item, items, language)).join(", ")}]`;
  }
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const fields = schema?.kind === "object" ? (schema.fields ?? []) : [];
    const entries = Object.entries(record).map(([key, item]) => {
      const field = fields.find((f) => f.name === key);
      const name = IDENTIFIER.test(key) ? key : JSON.stringify(key);
      return `${name}: ${literal(item, field, language)}`;
    });
    for (const field of fields) {
      if (field.required && field.kind === "function" && !(field.name in record)) {
        entries.push(`${field.name}: ${callbackSource("", field.name, sourceKind(language))}`);
      }
    }
    return entries.length ? `{ ${entries.join(", ")} }` : "{}";
  }
  return JSON.stringify(value);
}

function printAttribute(
  component: RegistryComponent | undefined,
  name: string,
  value: unknown,
  language: CodeLanguage,
): string {
  const schema = component?.props.find((p) => p.name === name);
  if (typeof value === "string" && schema?.kind !== "date") {
    return SAFE_ATTRIBUTE_TEXT.test(value) ? `${name}="${value}"` : `${name}={${JSON.stringify(value)}}`;
  }
  if (value === true) return name;
  if (typeof value === "number" || typeof value === "boolean") return `${name}={${JSON.stringify(value)}}`;
  return `${name}={${literal(value, schema, language)}}`;
}

/* --------------------------------------------------------------------- JSX */

function printText(text: string): string {
  const trimmedSafe = SAFE_JSX_TEXT.test(text) && text === text.trim() && text.length > 0;
  return trimmedSafe ? text : `{${JSON.stringify(text)}}`;
}

function printNode(node: CompositionNode, registry: Registry, depth: number, language: CodeLanguage): string[] {
  const component = registry.byName.get(node.component);
  const pad = INDENT.repeat(depth);
  const attributes = Object.entries(node.props).map(([name, value]) =>
    printAttribute(component, name, value, language),
  );
  for (const prop of component?.props ?? []) {
    if (prop.required && prop.kind === "function") {
      attributes.push(`${prop.name}={${callbackSource(node.component, prop.name, sourceKind(language))}}`);
    }
  }
  const tag = node.component;
  const children = node.children ?? [];
  const oneLine = `${pad}<${tag}${attributes.length ? ` ${attributes.join(" ")}` : ""}`;
  const multiLineAttributes = oneLine.length > MAX_LINE || attributes.some((a) => a.includes("\n"));
  const open = (selfClose: boolean): string[] =>
    multiLineAttributes
      ? [`${pad}<${tag}`, ...attributes.map((a) => `${pad}${INDENT}${a}`), `${pad}${selfClose ? "/>" : ">"}`]
      : [`${oneLine}${selfClose ? " />" : ">"}`];

  if (children.length === 0) return open(true);

  const onlyText = children.every((c): c is string => typeof c === "string");
  if (onlyText) {
    const text = (children as string[]).map(printText).join(" ");
    const inline = `${oneLine}>${text}</${tag}>`;
    if (!multiLineAttributes && inline.length <= MAX_LINE) return [inline];
    return [...open(false), `${pad}${INDENT}${text}`, `${pad}</${tag}>`];
  }
  const body = children.flatMap((child: CompositionChild) =>
    isNode(child) ? printNode(child, registry, depth + 1, language) : [`${pad}${INDENT}${printText(child)}`],
  );
  return [...open(false), ...body, `${pad}</${tag}>`];
}

/** The names imported from `@atomscraft/react`, in a stable order. */
export function importedNames(composition: Composition, registry: Registry, includeProvider = true): string[] {
  const names = new Set<string>(includeProvider ? ["AtomCraftProvider"] : []);
  const visit = (node: CompositionNode) => {
    if (registry.byName.has(node.component) && !/^[a-z]/.test(node.component)) names.add(node.component);
    (node.children ?? []).forEach((child) => isNode(child) && visit(child));
  };
  visit(composition.root);
  return [...names].sort((a, b) => a.localeCompare(b));
}

export function generateCode(composition: Composition, registry: Registry, options: GenerateOptions = {}): string {
  const {
    language = "tsx",
    componentName = "GeneratedComposition",
    includeCssImport = true,
    includeProvider = true,
  } = options;
  const names = importedNames(composition, registry, includeProvider);
  const lines: string[] = [];
  if (includeCssImport) lines.push(`import "${LIBRARY_PACKAGES.css}";`);
  lines.push(`import { ${names.join(", ")} } from "${LIBRARY_PACKAGES.react}";`, "");

  const t = composition.theme;
  const themeAttributes = `mode="${t.mode}" theme="${t.theme}" density="${t.density}" shape="${t.shape}" contrast="${t.contrast}"`;
  lines.push(`export default function ${componentName}() {`, `${INDENT}return (`);
  if (includeProvider) {
    lines.push(`${INDENT.repeat(2)}<AtomCraftProvider ${themeAttributes}>`);
    lines.push(...printNode(composition.root, registry, 3, language));
    lines.push(`${INDENT.repeat(2)}</AtomCraftProvider>`);
  } else {
    lines.push(...printNode(composition.root, registry, 2, language));
  }
  lines.push(`${INDENT});`, "}", "");
  return lines.join("\n");
}

export const toJson = (composition: Composition): string => `${JSON.stringify(composition, null, 2)}\n`;
