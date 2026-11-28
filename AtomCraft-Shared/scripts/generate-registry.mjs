/**
 * Build-time registry generator.
 *
 * Reads the type declarations of the installed `@atomscraft/react` package with
 * the TypeScript compiler API and writes `src/registry/components.generated.json`:
 * every exported React component with its props, enum options, children rules
 * and compound parts. Nothing about the component list is hardcoded here, so a
 * newer package version shows up simply by re-running `npm run generate:registry`.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgJsonPath = require.resolve("@atomscraft/react/package.json");
const pkg = JSON.parse(readFileSync(pkgJsonPath, "utf8"));
const entry = join(dirname(pkgJsonPath), "dist", "index.d.ts");

const program = ts.createProgram([entry], {
  strict: true,
  skipLibCheck: true,
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2023,
});
const checker = program.getTypeChecker();
const entryFile = program.getSourceFile(entry);
const exportsOfModule = checker.getExportsOfModule(
  checker.getSymbolAtLocation(entryFile),
);

/** Native DOM attributes worth exposing as controls, when the component's real type has them. */
const NATIVE_KEEP = new Set([
  "children",
  "id",
  "className",
  "title",
  "lang",
  "dir",
  "hidden",
  "role",
  "tabIndex",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "disabled",
  "name",
  "placeholder",
  "readOnly",
  "required",
  "type",
  "href",
  "target",
  "rel",
  "value",
  "defaultValue",
  "checked",
  "defaultChecked",
  "min",
  "max",
  "step",
  "rows",
  "cols",
  "maxLength",
  "minLength",
  "low",
  "high",
  "optimum",
  "autoComplete",
  "autoFocus",
  "htmlFor",
  "alt",
  "src",
  "multiple",
  "pattern",
  "inputMode",
  "open",
]);
const UNSUPPORTED_NAMES = new Set([
  "CSSProperties",
  "ReactElement",
  "ReactPortal",
  "RefObject",
  "MutableRefObject",
  "HTMLElement",
  "Element",
  "Map",
  "Set",
  "File",
  "FileList",
  "Blob",
  "Intl",
  "Promise",
  "Function",
  "RegExp",
  "Iterable",
  "Ref",
  "LegacyRef",
  "ComponentType",
  "ElementType",
]);

const text = (type) =>
  checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
const isLiteral = (t) =>
  (t.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral)) !== 0;
const isBooleanLiteral = (t) => (t.flags & ts.TypeFlags.BooleanLiteral) !== 0;

/** Describes a type as a small serializable schema node. */
function describe(type, depth = 0) {
  // An unconstrained generic (T) is any JSON value as far as a composition is concerned.
  if (type.flags & ts.TypeFlags.TypeParameter) return { kind: "json" };
  const t = checker.getNonNullableType(type);
  if (
    t.flags & ts.TypeFlags.Intersection &&
    t.types.some((x) => x.flags & ts.TypeFlags.TypeParameter)
  )
    return { kind: "json" };
  const label = text(t);
  const name = t.aliasSymbol?.name ?? t.symbol?.name;
  if (label.startsWith("ReactNode") || name === "ReactNode")
    return { kind: "node" };
  if (
    t.flags & ts.TypeFlags.Any ||
    t.flags & ts.TypeFlags.Unknown ||
    t.flags & ts.TypeFlags.TypeParameter
  ) {
    return { kind: "json" };
  }
  if (t.flags & ts.TypeFlags.BooleanLike) return { kind: "boolean" };
  if (
    t.flags & ts.TypeFlags.StringLiteral ||
    t.flags & ts.TypeFlags.NumberLiteral
  ) {
    return { kind: "enum", options: [t.value] };
  }
  if (t.flags & ts.TypeFlags.String) return { kind: "string" };
  if (t.flags & ts.TypeFlags.Number) return { kind: "number" };
  if (name === "ReactElement") return { kind: "element" };
  if (name === "Date") return { kind: "date" };
  if (name && UNSUPPORTED_NAMES.has(name)) return { kind: "unsupported" };

  if (t.isUnion()) {
    const members = t.types;
    // ReactNode flattened into a larger union: recognise by its characteristic members.
    if (
      members.some((m) =>
        ["ReactElement", "ReactPortal", "Iterable"].includes(
          m.symbol?.name ?? "",
        ),
      )
    ) {
      return { kind: "node" };
    }
    if (members.every(isBooleanLiteral)) return { kind: "boolean" };
    // A single JSX element (trigger-style children), possibly typed with generics.
    if (members.length === 1 && members[0].symbol?.name === "ReactElement")
      return { kind: "element" };
    // Responsive<"a" | "b">: the literal options are representable, breakpoint objects are not.
    const objectMembers = members.filter((m) => m.flags & ts.TypeFlags.Object);
    const literalMembers = members.filter(isLiteral);
    if (
      objectMembers.length > 0 &&
      literalMembers.length > 0 &&
      objectMembers.length + literalMembers.length === members.length
    ) {
      return { kind: "enum", options: literalMembers.map((m) => m.value) };
    }
    const isStringish = (m) =>
      (m.flags & ts.TypeFlags.String) !== 0 ||
      ((m.flags & ts.TypeFlags.Intersection) !== 0 &&
        m.types.some((x) => x.flags & ts.TypeFlags.String));
    const hasString = members.some(isStringish);
    const hasNumber = members.some((m) => m.flags & ts.TypeFlags.Number);
    const literals = members.filter((m) => isLiteral(m)).map((m) => m.value);
    const bools = members.filter(isBooleanLiteral).length;
    if (
      members.every(
        (m) =>
          isLiteral(m) || isBooleanLiteral(m) || m.flags & ts.TypeFlags.Boolean,
      )
    ) {
      return { kind: "enum", options: [...literals] };
    }
    if (
      hasString &&
      members.every(
        (m) =>
          isLiteral(m) ||
          isStringish(m) ||
          m.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection),
      )
    ) {
      return { kind: "string", suggestions: literals };
    }
    if (
      hasNumber &&
      hasString === false &&
      members.every((m) => isLiteral(m) || m.flags & ts.TypeFlags.Number)
    ) {
      return { kind: "number" };
    }
    if (bools === 0 && members.every((m) => m.flags & ts.TypeFlags.Object))
      return objectOrArray(t, depth);
    return { kind: "unsupported" };
  }
  if (t.getCallSignatures().length > 0) return { kind: "function" };
  return objectOrArray(t, depth);
}

function objectOrArray(t, depth) {
  const symName = t.symbol?.name;
  if (symName === "Array" || symName === "ReadonlyArray") {
    const [element] = checker.getTypeArguments(t);
    return {
      kind: "array",
      items: element ? describe(element, depth + 1) : { kind: "unsupported" },
    };
  }
  if (t.flags & ts.TypeFlags.Object && depth < 3) {
    if (symName && UNSUPPORTED_NAMES.has(symName))
      return { kind: "unsupported" };
    const props = checker.getPropertiesOfType(t);
    if (props.length === 0) return { kind: "json" };
    if (props.length > 14) return { kind: "unsupported" };
    const fields = props.map((p) => {
      const decl = p.valueDeclaration ?? p.declarations?.[0];
      const pt = decl
        ? checker.getTypeOfSymbolAtLocation(p, decl)
        : checker.getTypeOfSymbol(p);
      return {
        name: p.name,
        required: !(p.flags & ts.SymbolFlags.Optional),
        ...describe(pt, depth + 1),
      };
    });
    return { kind: "object", fields };
  }
  // Recursive or very deep types stop here: accept any JSON rather than reject real data.
  if (t.flags & ts.TypeFlags.Object && depth >= 3) return { kind: "json" };
  return { kind: "unsupported" };
}

const isLibrarySymbol = (sym) =>
  (sym.declarations ?? []).some((d) =>
    d
      .getSourceFile()
      .fileName.replace(/\\/g, "/")
      .includes("@atomscraft/react"),
  );

/** Elements that cannot take children: components built on them must not receive any. */
const VOID_ELEMENTS = new Set([
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLImageElement",
  "HTMLHRElement",
]);
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/;
const components = [];

for (const exported of exportsOfModule) {
  if (!COMPONENT_NAME.test(exported.name)) continue;
  const symbol =
    exported.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(exported)
      : exported;
  const decl = symbol.valueDeclaration ?? symbol.declarations?.[0];
  if (
    !decl ||
    !(symbol.flags & (ts.SymbolFlags.Variable | ts.SymbolFlags.Function))
  )
    continue;
  const type = checker.getTypeOfSymbolAtLocation(symbol, decl);
  const [signature] = type.getCallSignatures();
  if (!signature) continue;
  const returnText = text(signature.getReturnType());
  if (!/ReactNode|Element|ReactPortal/.test(returnText)) continue;

  const propsParam = signature.getParameters()[0];
  const propsType = propsParam
    ? checker.getTypeOfSymbolAtLocation(
        propsParam,
        propsParam.valueDeclaration ?? decl,
      )
    : undefined;
  const propSymbols = propsType ? checker.getPropertiesOfType(propsType) : [];
  const props = [];
  let acceptsRef = false;
  let baseElement;
  const refSymbol = propSymbols.find((p) => p.name === "ref");
  if (refSymbol) {
    acceptsRef = true;
    const refDecl = refSymbol.valueDeclaration ?? refSymbol.declarations?.[0];
    const refText = text(
      refDecl
        ? checker.getTypeOfSymbolAtLocation(refSymbol, refDecl)
        : checker.getTypeOfSymbol(refSymbol),
    );
    baseElement = refText.match(/HTML\w*Element|SVGSVGElement/)?.[0];
  }
  for (const p of propSymbols) {
    if (p.name === "ref") continue;
    if (p.name === "key") continue;
    const library = isLibrarySymbol(p);
    if (!library && !NATIVE_KEEP.has(p.name)) continue;
    const pdecl = p.valueDeclaration ?? p.declarations?.[0];
    const ptype = pdecl
      ? checker.getTypeOfSymbolAtLocation(p, pdecl)
      : checker.getTypeOfSymbol(p);
    let described = describe(ptype);
    // <meter> and <progress> declare their numeric attributes as string | number | string[].
    if (
      !library &&
      ["HTMLMeterElement", "HTMLProgressElement"].includes(baseElement ?? "") &&
      ["value", "min", "max", "low", "high", "optimum"].includes(p.name)
    ) {
      described = { kind: "number" };
    }
    if (
      !library &&
      p.name !== "children" &&
      !["string", "number", "boolean", "enum"].includes(described.kind)
    )
      continue;
    props.push({
      name: p.name,
      origin: library ? "library" : "native",
      required: !(p.flags & ts.SymbolFlags.Optional),
      type: text(checker.getNonNullableType(ptype)).slice(0, 160),
      ...described,
      ...(ts.displayPartsToString(p.getDocumentationComment(checker))
        ? {
            description: ts.displayPartsToString(
              p.getDocumentationComment(checker),
            ),
          }
        : {}),
    });
  }
  props.sort((a, b) =>
    a.origin === b.origin
      ? a.name.localeCompare(b.name)
      : a.origin === "library"
        ? -1
        : 1,
  );
  const children = props.find((p) => p.name === "children");
  components.push({
    name: exported.name,
    description:
      ts.displayPartsToString(symbol.getDocumentationComment(checker)) ||
      undefined,
    acceptsChildren:
      Boolean(
        children && ["node", "string", "element"].includes(children.kind),
      ) && !(children?.origin === "native" && VOID_ELEMENTS.has(baseElement)),
    baseElement,
    childrenMode: children?.kind === "element" ? "single" : "many",
    childrenRequired: Boolean(children?.required),
    acceptsAsChild: props.some((p) => p.name === "asChild"),
    acceptsRef,
    props,
  });
}

components.sort((a, b) => a.name.localeCompare(b.name));

/**
 * Compound parts: `TabsTrigger` is a part of `Tabs` when its name is an exported
 * component name followed by a structural suffix. Standalone look-alikes are excluded.
 */
const PART_SUFFIXES = [
  "Trigger",
  "Content",
  "Item",
  "List",
  "Header",
  "Footer",
  "Title",
  "Description",
  "Body",
  "Close",
  "Action",
  "Label",
  "Separator",
  "Group",
  "Caption",
  "Row",
  "Cell",
  "Head",
  "Link",
  "Page",
  "Range",
  "RadioItem",
  "CheckboxItem",
  "Actions",
  "Section",
  "Items",
  "Controls",
  "Toolbar",
  "ColumnVisibility",
  "EmptyState",
];
const STANDALONE = new Set([
  "ButtonGroup",
  "ToggleGroup",
  "CheckboxGroup",
  "RadioGroup",
  "AvatarGroup",
  "ColorSwatch",
  "ListItem",
  "NavItem",
  "TableToolbar",
  "DataTableToolbar",
  "PaginationControls",
  "ConfirmationDialog",
  "AlertDialog",
  "FormActions",
  "FormSection",
  "FormDescription",
  "CardAction",
]);
const names = new Set(components.map((c) => c.name));
for (const c of components) {
  if (STANDALONE.has(c.name)) continue;
  const root = [...names]
    .filter(
      (n) =>
        n !== c.name &&
        c.name.startsWith(n) &&
        PART_SUFFIXES.includes(c.name.slice(n.length)),
    )
    .sort((a, b) => b.length - a.length)[0];
  if (root) c.partOf = root;
}
for (const c of components) {
  const parts = components
    .filter((p) => p.partOf === c.name)
    .map((p) => p.name);
  if (parts.length) c.parts = parts;
}

const output = {
  schema: "atomcraft.registry/1",
  package: { name: pkg.name, version: pkg.version },
  componentCount: components.length,
  components,
};
const outDir = join(root, "src", "registry");
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "components.generated.json"),
  `${JSON.stringify(output, null, 2)}\n`,
);
console.log(
  `Registry: ${components.length} components from ${pkg.name}@${pkg.version}`,
);
