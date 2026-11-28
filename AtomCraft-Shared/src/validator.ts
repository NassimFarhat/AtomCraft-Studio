/**
 * The one composition validator.
 *
 * The canvas, imports, saved projects, the shareable link and the Gemini output
 * all go through these functions, and everything they check comes from the
 * registry: the component exists, the prop exists, the value is in the enum,
 * the type matches and the child is allowed.
 */
import { defaultValueFor, requiredProps } from "./registry/index.js";
import { childNodes, isNode } from "./tree.js";
import {
  COMPOSITION_SCHEMA,
  CONTRASTS,
  DEFAULT_THEME,
  DENSITIES,
  SHAPES,
  THEME_MODES,
  THEME_NAMES,
} from "./types.js";
import type {
  Composition,
  CompositionChild,
  CompositionNode,
  CompositionTheme,
  IssueCode,
  PropValue,
  Registry,
  RegistryComponent,
  RegistryProp,
  TypeSchema,
  ValidationIssue,
  ValidationResult,
} from "./types.js";

export const LIMITS = {
  maxDepth: 14,
  maxNodes: 400,
  maxTextLength: 2000,
} as const;
export const OFFICIAL_PACKAGE = "@atomscraft/react";

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const describeValue = (value: unknown): string =>
  Array.isArray(value) ? "array" : value === null ? "null" : typeof value;

/* ------------------------------------------------------------ value checking */

/** Checks one value against a schema node and appends an issue per problem. */
export function checkValue(
  value: unknown,
  schema: TypeSchema,
  path: string,
  issues: ValidationIssue[],
): void {
  const add = (code: IssueCode, message: string) =>
    issues.push({ path, code, message });
  switch (schema.kind) {
    case "string":
      if (typeof value !== "string")
        add(
          "type-mismatch",
          `Expected a string, received ${describeValue(value)}.`,
        );
      else if (value.length > LIMITS.maxTextLength)
        add("invalid-value", "Text is too long.");
      return;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        add(
          "type-mismatch",
          `Expected a number, received ${describeValue(value)}.`,
        );
      }
      return;
    case "boolean":
      if (typeof value !== "boolean")
        add(
          "type-mismatch",
          `Expected a boolean, received ${describeValue(value)}.`,
        );
      return;
    case "date":
      if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
        add(
          "type-mismatch",
          "Expected an ISO date string such as 2026-03-12T10:00:00.000Z.",
        );
      }
      return;
    case "json":
      if (value === undefined || typeof value === "function")
        add("type-mismatch", "Expected a JSON value.");
      return;
    case "enum":
      if (!schema.options?.includes(value as string | number)) {
        add(
          "invalid-value",
          `Expected one of ${(schema.options ?? []).map(String).join(", ")}; received ${JSON.stringify(value)}.`,
        );
      }
      return;
    case "node":
      if (typeof value !== "string" && typeof value !== "number") {
        add(
          "type-mismatch",
          `Expected text, received ${describeValue(value)}.`,
        );
      } else if (
        typeof value === "string" &&
        value.length > LIMITS.maxTextLength
      ) {
        add("invalid-value", "Text is too long.");
      }
      return;
    case "array": {
      if (!Array.isArray(value)) {
        add(
          "type-mismatch",
          `Expected an array, received ${describeValue(value)}.`,
        );
        return;
      }
      const items = schema.items;
      if (items)
        value.forEach((item, index) =>
          checkValue(item, items, `${path}[${index}]`, issues),
        );
      return;
    }
    case "object": {
      if (!isRecord(value)) {
        add(
          "type-mismatch",
          `Expected an object, received ${describeValue(value)}.`,
        );
        return;
      }
      const fields = schema.fields ?? [];
      for (const key of Object.keys(value)) {
        const field = fields.find((f) => f.name === key);
        if (!field) {
          issues.push({
            path: `${path}.${key}`,
            code: "unknown-prop",
            message: `"${key}" is not a field of this value.`,
          });
        } else if (field.kind !== "unsupported") {
          checkValue(value[key], field, `${path}.${key}`, issues);
        }
      }
      for (const field of fields) {
        if (
          field.required &&
          field.kind !== "function" &&
          !(field.name in value)
        ) {
          issues.push({
            path: `${path}.${field.name}`,
            code: "required-prop",
            message: `"${field.name}" is required.`,
          });
        }
      }
      return;
    }
    default:
      add(
        "type-mismatch",
        "This prop cannot be set from a composition (functions and objects are code-only).",
      );
  }
}

/** A prop can appear in a composition only when its value can be written as JSON. */
export const isSerializableProp = (prop: RegistryProp): boolean =>
  prop.kind !== "function" &&
  prop.kind !== "unsupported" &&
  prop.kind !== "element" &&
  prop.name !== "children";

/* ----------------------------------------------------------- tree validation */

function validateNode(
  node: unknown,
  path: string,
  registry: Registry,
  ancestors: string[],
  seen: Set<string>,
  issues: ValidationIssue[],
  counter: { nodes: number },
): void {
  const add = (code: IssueCode, message: string, at = path) =>
    issues.push({ path: at, code, message });
  if (!isRecord(node)) {
    add("schema", "A node must be an object.");
    return;
  }
  counter.nodes += 1;
  if (counter.nodes > LIMITS.maxNodes) {
    if (counter.nodes === LIMITS.maxNodes + 1)
      add("depth", `A composition can hold at most ${LIMITS.maxNodes} nodes.`);
    return;
  }
  if (ancestors.length >= LIMITS.maxDepth) {
    add("depth", `Nesting is limited to ${LIMITS.maxDepth} levels.`);
    return;
  }

  if (typeof node.id !== "string" || !ID_PATTERN.test(node.id))
    add("invalid-id", "Every node needs a short id.", `${path}.id`);
  else if (seen.has(node.id))
    add(
      "duplicate-id",
      `Id "${node.id}" is used more than once.`,
      `${path}.id`,
    );
  else seen.add(node.id);

  if (typeof node.component !== "string") {
    add("schema", "A node needs a component name.", `${path}.component`);
    return;
  }
  const component = registry.byName.get(node.component);
  if (!component) {
    add(
      "unknown-component",
      `"${node.component}" is not a component of ${registry.package.name}.`,
      `${path}.component`,
    );
    return;
  }

  if (component.codeOnly) {
    add(
      "unknown-component",
      `${component.name} needs a hook or function value and can only be used in code.`,
      `${path}.component`,
    );
    return;
  }
  validateProps(node.props, component, path, issues);
  validateChildren(
    node.children,
    component,
    path,
    registry,
    ancestors,
    seen,
    issues,
    counter,
  );

  if (
    component.requiredParent &&
    !component.requiredParent.some((parent) => ancestors.includes(parent))
  ) {
    add(
      "child-not-allowed",
      `${component.name} must be used inside ${component.requiredParent.join(" or ")}.`,
      `${path}.component`,
    );
  }
}

function validateProps(
  props: unknown,
  component: RegistryComponent,
  path: string,
  issues: ValidationIssue[],
): void {
  if (props === undefined || props === null) {
    if (requiredProps(component).length)
      issues.push({
        path: `${path}.props`,
        code: "required-prop",
        message: "props is required.",
      });
    return;
  }
  if (!isRecord(props)) {
    issues.push({
      path: `${path}.props`,
      code: "schema",
      message: "props must be an object.",
    });
    return;
  }
  for (const [name, value] of Object.entries(props)) {
    const at = `${path}.props.${name}`;
    if (name === "children") {
      issues.push({
        path: at,
        code: "unknown-prop",
        message: "Use the node's children list instead of a children prop.",
      });
      continue;
    }
    const prop = component.props.find((p) => p.name === name);
    if (!prop) {
      issues.push({
        path: at,
        code: "unknown-prop",
        message: `${component.name} has no prop "${name}".`,
      });
      continue;
    }
    checkValue(value, prop, at, issues);
  }
  for (const prop of requiredProps(component)) {
    if (!(prop.name in props)) {
      issues.push({
        path: `${path}.props.${prop.name}`,
        code: "required-prop",
        message: `${component.name} requires "${prop.name}".`,
      });
    }
  }
}

function validateChildren(
  children: unknown,
  component: RegistryComponent,
  path: string,
  registry: Registry,
  ancestors: string[],
  seen: Set<string>,
  issues: ValidationIssue[],
  counter: { nodes: number },
): void {
  const add = (code: IssueCode, message: string, at = `${path}.children`) =>
    issues.push({ path: at, code, message });
  if (children === undefined) {
    if (component.childrenRequired && component.acceptsChildren)
      add("required-prop", `${component.name} requires children.`);
    return;
  }
  if (!Array.isArray(children)) {
    add("schema", "children must be an array.");
    return;
  }
  if (children.length === 0) return;
  if (!component.acceptsChildren) {
    add(
      "children-not-supported",
      `${component.name} does not accept children.`,
    );
    return;
  }
  if (component.childrenMode === "single" && children.length > 1) {
    add(
      "too-many-children",
      `${component.name} accepts exactly one child element.`,
    );
  }
  children.forEach((child, index) => {
    const at = `${path}.children[${index}]`;
    if (typeof child === "string") {
      if (component.childrenMode === "single" || component.allowedChildren) {
        add(
          "child-not-allowed",
          `${component.name} accepts element children only, not text.`,
          at,
        );
      } else if (child.length > LIMITS.maxTextLength) {
        add("invalid-value", "Text is too long.", at);
      }
      return;
    }
    if (
      isRecord(child) &&
      typeof child.component === "string" &&
      component.allowedChildren &&
      !component.allowedChildren.includes(child.component)
    ) {
      add(
        "child-not-allowed",
        `${component.name} accepts only ${component.allowedChildren.join(", ")} as children.`,
        at,
      );
    }
    validateNode(
      child,
      at,
      registry,
      [...ancestors, component.name],
      seen,
      issues,
      counter,
    );
  });
}

export function validateComposition(
  input: unknown,
  registry: Registry,
): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isRecord(input)) {
    return {
      ok: false,
      issues: [
        {
          path: "",
          code: "schema",
          message: "A composition must be a JSON object.",
        },
      ],
    };
  }
  if (input.schema !== COMPOSITION_SCHEMA) {
    issues.push({
      path: "schema",
      code: "schema",
      message: `schema must be "${COMPOSITION_SCHEMA}".`,
    });
  }
  const pkg = input.package;
  if (
    !isRecord(pkg) ||
    pkg.name !== OFFICIAL_PACKAGE ||
    typeof pkg.version !== "string"
  ) {
    issues.push({
      path: "package",
      code: "package",
      message: `package must name ${OFFICIAL_PACKAGE} and a version.`,
    });
  }
  validateTheme(input.theme, issues);
  if (!("root" in input))
    issues.push({
      path: "root",
      code: "schema",
      message: "A composition needs a root node.",
    });
  else
    validateNode(input.root, "root", registry, [], new Set(), issues, {
      nodes: 0,
    });
  return { ok: issues.length === 0, issues };
}

function validateTheme(theme: unknown, issues: ValidationIssue[]): void {
  if (!isRecord(theme)) {
    issues.push({
      path: "theme",
      code: "theme",
      message: "theme must be an object.",
    });
    return;
  }
  const axes: [keyof CompositionTheme, readonly string[]][] = [
    ["mode", THEME_MODES],
    ["theme", THEME_NAMES],
    ["density", DENSITIES],
    ["shape", SHAPES],
    ["contrast", CONTRASTS],
  ];
  for (const [axis, allowed] of axes) {
    if (!allowed.includes(theme[axis] as string)) {
      issues.push({
        path: `theme.${axis}`,
        code: "theme",
        message: `theme.${axis} must be one of ${allowed.join(", ")}.`,
      });
    }
  }
}

export const isComposition = (
  input: unknown,
  registry: Registry,
): input is Composition => validateComposition(input, registry).ok;

export const formatIssues = (issues: ValidationIssue[]): string =>
  issues
    .map((issue) => `${issue.path || "(root)"}: ${issue.message}`)
    .join("\n");

/* ---------------------------------------------------------------- sanitizing */

export interface SanitizeResult {
  composition: Composition | undefined;
  /** What was stripped or repaired. Empty when the input was already clean. */
  removed: ValidationIssue[];
}

/**
 * Turns untrusted, possibly messy output (an AI answer) into a composition the
 * validator accepts. Unknown components and props are stripped rather than
 * rendered, invalid values are dropped, required props are filled with sensible
 * defaults and every node receives a fresh id.
 */
export function sanitizeComposition(
  input: unknown,
  registry: Registry,
): SanitizeResult {
  const removed: ValidationIssue[] = [];
  const source = isRecord(input) ? input : {};
  const theme = sanitizeTheme(source.theme, removed);
  let counter = 0;
  const nextId = () => `n${++counter}`;
  const root = sanitizeNode(
    source.root,
    "root",
    registry,
    [],
    nextId,
    removed,
    { nodes: 0 },
  );
  if (!root) return { composition: undefined, removed };
  return {
    composition: {
      schema: COMPOSITION_SCHEMA,
      package: registry.package,
      theme,
      root,
    },
    removed,
  };
}

function sanitizeTheme(
  theme: unknown,
  removed: ValidationIssue[],
): CompositionTheme {
  const source = isRecord(theme) ? theme : {};
  const result: CompositionTheme = { ...DEFAULT_THEME };
  const axes: [keyof CompositionTheme, readonly string[]][] = [
    ["mode", THEME_MODES],
    ["theme", THEME_NAMES],
    ["density", DENSITIES],
    ["shape", SHAPES],
    ["contrast", CONTRASTS],
  ];
  for (const [axis, allowed] of axes) {
    const value = source[axis];
    if (value === undefined) continue;
    if (allowed.includes(value as string))
      (result as unknown as Record<string, string>)[axis] = value as string;
    else
      removed.push({
        path: `theme.${axis}`,
        code: "theme",
        message: `Unknown ${axis} "${String(value)}" replaced by the default.`,
      });
  }
  return result;
}

function sanitizeNode(
  raw: unknown,
  path: string,
  registry: Registry,
  ancestors: string[],
  nextId: () => string,
  removed: ValidationIssue[],
  counter: { nodes: number },
): CompositionNode | undefined {
  if (!isRecord(raw) || typeof raw.component !== "string") {
    removed.push({
      path,
      code: "schema",
      message: "Dropped a node without a component.",
    });
    return undefined;
  }
  const component = registry.byName.get(raw.component);
  if (!component) {
    removed.push({
      path,
      code: "unknown-component",
      message: `Dropped unknown component "${raw.component}".`,
    });
    return undefined;
  }
  if (ancestors.length >= LIMITS.maxDepth || counter.nodes >= LIMITS.maxNodes) {
    removed.push({
      path,
      code: "depth",
      message: `Dropped ${component.name}: composition too large.`,
    });
    return undefined;
  }
  if (component.codeOnly) {
    removed.push({
      path,
      code: "unknown-component",
      message: `Dropped ${component.name}: it can only be used in code.`,
    });
    return undefined;
  }
  if (
    component.requiredParent &&
    !component.requiredParent.some((parent) => ancestors.includes(parent))
  ) {
    removed.push({
      path,
      code: "child-not-allowed",
      message: `Dropped ${component.name}: it must be inside ${component.requiredParent.join(" or ")}.`,
    });
    return undefined;
  }
  counter.nodes += 1;

  const props: Record<string, PropValue> = {};
  const rawProps = isRecord(raw.props) ? raw.props : {};
  for (const [name, value] of Object.entries(rawProps)) {
    const prop = component.props.find((p) => p.name === name);
    const at = `${path}.props.${name}`;
    if (!prop || !isSerializableProp(prop)) {
      removed.push({
        path: at,
        code: "unknown-prop",
        message: `Dropped unknown prop "${name}" of ${component.name}.`,
      });
      continue;
    }
    const issues: ValidationIssue[] = [];
    checkValue(value, prop, at, issues);
    if (issues.length)
      removed.push(
        ...issues.map((i) => ({
          ...i,
          message: `Dropped "${name}": ${i.message}`,
        })),
      );
    else props[name] = value as PropValue;
  }
  for (const prop of requiredProps(component)) {
    if (prop.name in props) continue;
    const fallback = defaultValueFor(prop, prop.name);
    if (fallback !== undefined) props[prop.name] = fallback;
  }

  const id = nextId();
  const node: CompositionNode = { id, component: component.name, props };
  const children = sanitizeChildren(
    raw.children,
    component,
    path,
    registry,
    ancestors,
    nextId,
    removed,
    counter,
  );
  if (children.length) node.children = children;
  else if (
    component.childrenRequired &&
    component.acceptsChildren &&
    component.childrenMode === "many"
  ) {
    node.children = [component.name];
  }
  return node;
}

function sanitizeChildren(
  rawChildren: unknown,
  component: RegistryComponent,
  path: string,
  registry: Registry,
  ancestors: string[],
  nextId: () => string,
  removed: ValidationIssue[],
  counter: { nodes: number },
): CompositionChild[] {
  if (!Array.isArray(rawChildren) || rawChildren.length === 0) return [];
  if (!component.acceptsChildren) {
    removed.push({
      path: `${path}.children`,
      code: "children-not-supported",
      message: `${component.name} does not accept children; dropped them.`,
    });
    return [];
  }
  const result: CompositionChild[] = [];
  rawChildren.forEach((child, index) => {
    const at = `${path}.children[${index}]`;
    if (typeof child === "string" || typeof child === "number") {
      if (component.childrenMode === "single" || component.allowedChildren) {
        removed.push({
          path: at,
          code: "child-not-allowed",
          message: `${component.name} accepts element children only; dropped text.`,
        });
      } else result.push(String(child).slice(0, LIMITS.maxTextLength));
      return;
    }
    if (
      isRecord(child) &&
      typeof child.component === "string" &&
      component.allowedChildren &&
      !component.allowedChildren.includes(child.component)
    ) {
      removed.push({
        path: at,
        code: "child-not-allowed",
        message: `Dropped ${child.component}: ${component.name} accepts only ${component.allowedChildren.join(", ")}.`,
      });
      return;
    }
    if (component.childrenMode === "single" && result.length >= 1) {
      removed.push({
        path: at,
        code: "too-many-children",
        message: `${component.name} accepts one child; dropped the extra.`,
      });
      return;
    }
    const sanitized = sanitizeNode(
      child,
      at,
      registry,
      [...ancestors, component.name],
      nextId,
      removed,
      counter,
    );
    if (sanitized) result.push(sanitized);
  });
  return result;
}

/** Distinct component names used by a composition, in tree order. */
export function usedComponents(root: CompositionNode): string[] {
  const names: string[] = [];
  const visit = (node: CompositionNode) => {
    if (!names.includes(node.component)) names.push(node.component);
    childNodes(node).forEach(visit);
  };
  visit(root);
  return names;
}

export { isNode };
