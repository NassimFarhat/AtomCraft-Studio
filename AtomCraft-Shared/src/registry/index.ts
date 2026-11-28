import generatedJson from "./components.generated.json" with { type: "json" };
import type {
  AtomicLevel,
  ExampleNode,
  GeneratedComponent,
  GeneratedRegistry,
  PropValue,
  Registry,
  RegistryComponent,
  RegistryProp,
  TypeSchema,
} from "../types.js";
import {
  ALLOWED_CHILDREN,
  CATEGORIES,
  EXAMPLES,
  EXTRA_PARENTS,
  INTRINSIC_COMPONENTS,
  LEVELS,
  PART_ROLES,
  SUMMARIES,
} from "./overrides.js";

export * from "./overrides.js";

const generated = generatedJson as unknown as GeneratedRegistry;

const humanize = (name: string): string => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
};

/** A plausible value for a schema, used to satisfy required props automatically. */
export function defaultValueFor(
  schema: TypeSchema,
  name = "value",
  depth = 0,
): PropValue | undefined {
  switch (schema.kind) {
    case "string":
      if (/^href$/.test(name)) return "#";
      if (/^src$/.test(name))
        return "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180'%3E%3Crect width='320' height='180' fill='%23e2e8f0'/%3E%3C/svg%3E";
      if (/color/i.test(name)) return "#6366f1";
      if (/currency/i.test(name)) return "USD";
      if (/^alt$/.test(name)) return "Placeholder image";
      if (/code/i.test(name)) return "const answer = 42;";
      if (/^id$|key$/i.test(name)) return "item-1";
      return humanize(name);
    case "number":
      return /page|step|index/i.test(name) ? 1 : 10;
    case "boolean":
      return false;
    case "enum":
      return schema.options?.[0];
    case "node":
      return humanize(name);
    case "date":
      return "2026-03-12T10:00:00.000Z";
    case "json":
      return {};
    case "array": {
      if (!schema.items || depth > 1) return [];
      const item = defaultValueFor(
        schema.items,
        name.replace(/s$/, ""),
        depth + 1,
      );
      return item === undefined ? [] : [item];
    }
    case "object": {
      const result: Record<string, PropValue> = {};
      for (const field of schema.fields ?? []) {
        if (!field.required) continue;
        const value = defaultValueFor(field, field.name, depth + 1);
        if (value !== undefined) result[field.name] = value;
      }
      return result;
    }
    default:
      return undefined;
  }
}

const isRenderableProp = (prop: RegistryProp): boolean =>
  prop.kind !== "function" &&
  prop.kind !== "unsupported" &&
  prop.kind !== "element" &&
  prop.name !== "children";

/** Required, serializable library props that need a value before the component can render. */
export const requiredProps = (component: GeneratedComponent): RegistryProp[] =>
  component.props.filter(
    (p) => p.required && p.name !== "children" && isRenderableProp(p),
  );

/** Required callbacks cannot be stored in JSON; codegen and the preview supply no-ops. */
export const requiredCallbacks = (
  component: GeneratedComponent,
): RegistryProp[] =>
  component.props.filter((p) => p.required && p.kind === "function");

export function autoExample(component: GeneratedComponent): ExampleNode {
  const props: Record<string, PropValue> = {};
  for (const prop of requiredProps(component)) {
    const value = defaultValueFor(prop, prop.name);
    if (value !== undefined) props[prop.name] = value;
  }
  const node: ExampleNode = { component: component.name };
  if (Object.keys(props).length) node.props = props;
  if (component.acceptsChildren) {
    node.children =
      component.childrenMode === "single"
        ? [{ component: "Button", children: ["Child"] }]
        : [humanize(component.name)];
  }
  return node;
}

const levelOf = (name: string): AtomicLevel => {
  for (const [level, names] of Object.entries(LEVELS)) {
    if (names.includes(name)) return level as AtomicLevel;
  }
  return "other";
};

const categoryOf = (name: string): string => {
  for (const [category, names] of Object.entries(CATEGORIES)) {
    if (names.includes(name)) return category;
  }
  return "Other";
};

/** "The header area of Card." for `CardHeader`, when nothing better is written. */
function partSummary(component: GeneratedComponent): string | undefined {
  if (!component.partOf || SUMMARIES[component.name] || component.description)
    return undefined;
  const role = PART_ROLES[component.name.slice(component.partOf.length)];
  return role
    ? `${role} ${component.partOf}.`
    : `A part of ${component.partOf}.`;
}

/** Merges the generated component list with the hand-written overrides. */
export function buildRegistry(source: GeneratedRegistry = generated): Registry {
  const byGeneratedName = new Map(source.components.map((c) => [c.name, c]));

  const components: RegistryComponent[] = source.components.map((component) => {
    let root = component.partOf
      ? byGeneratedName.get(component.partOf)
      : undefined;
    while (root?.partOf) root = byGeneratedName.get(root.partOf) ?? undefined;
    const rootName = root?.name ?? component.name;
    const icon =
      /^Icon[A-Z]/.test(component.name) && component.name !== "IconButton";
    const level: AtomicLevel = icon ? "atom" : levelOf(rootName);
    const category = icon ? "Icons" : categoryOf(rootName);
    const exampleBase = EXAMPLES[component.name] ?? autoExample(component);
    const allowedChildren = ALLOWED_CHILDREN[component.name];
    const requiredParent = component.partOf
      ? [
          ...new Set([
            component.partOf,
            ...(EXTRA_PARENTS[component.name] ?? []),
          ]),
        ]
      : EXTRA_PARENTS[component.name]
        ? [...EXTRA_PARENTS[component.name]!]
        : undefined;
    return {
      ...component,
      level,
      category,
      summary:
        partSummary(component) ??
        SUMMARIES[component.name] ??
        (component.description?.trim() ||
          `${component.name} from ${source.package.name}.`),
      example:
        component.partOf && root
          ? (EXAMPLES[root.name] ?? autoExample(root))
          : exampleBase,
      codeOnly: component.props.some(
        (p) => p.required && p.origin === "library" && p.kind === "unsupported",
      ),
      ...(allowedChildren ? { allowedChildren: [...allowedChildren] } : {}),
      ...(requiredParent ? { requiredParent } : {}),
    };
  });

  for (const intrinsic of INTRINSIC_COMPONENTS) {
    components.push({
      name: intrinsic.name,
      summary: intrinsic.summary,
      level: "atom",
      category: "Forms",
      acceptsChildren:
        intrinsic.name === "optgroup" || intrinsic.name === "option",
      childrenMode: "many",
      childrenRequired: false,
      acceptsAsChild: false,
      acceptsRef: false,
      codeOnly: false,
      props: intrinsic.props.map((p) => ({
        name: p.name,
        origin: "library",
        required: p.required,
        type: p.kind,
        kind: p.kind,
      })),
      partOf: intrinsic.requiredParent[0],
      requiredParent: [...intrinsic.requiredParent],
      ...("allowedChildren" in intrinsic
        ? { allowedChildren: [...intrinsic.allowedChildren] }
        : {}),
      example: {
        component: intrinsic.name,
        props:
          intrinsic.name === "option" ? { value: "one" } : { label: "Group" },
        children: intrinsic.name === "option" ? ["Option"] : [],
      },
    });
  }

  return {
    schema: source.schema,
    package: source.package,
    components,
    byName: new Map(components.map((c) => [c.name, c])),
  };
}

let cached: Registry | undefined;

/** The registry built from the generated JSON. Memoized. */
export function getRegistry(): Registry {
  cached ??= buildRegistry();
  return cached;
}

export const isIntrinsic = (name: string): boolean => /^[a-z]/.test(name);
export const generatedRegistry = generated;
