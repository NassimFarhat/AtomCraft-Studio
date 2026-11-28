/**
 * Shared types: the registry (what the library offers) and the composition
 * (what a user builds). The frontend, the backend and the AI all speak these.
 */

/* ----------------------------------------------------------------- registry */

export type PropKind =
  | "string"
  | "number"
  | "boolean"
  | "enum"
  | "node"
  | "element"
  | "date"
  | "json"
  | "array"
  | "object"
  | "function"
  | "unsupported";

export type EnumOption = string | number;

export interface FieldSchema extends TypeSchema {
  name: string;
  required: boolean;
}

/** A serializable description of a TypeScript type. */
export interface TypeSchema {
  kind: PropKind;
  /** Allowed values when `kind` is `enum`. */
  options?: EnumOption[];
  /** Literal hints for open string types. */
  suggestions?: EnumOption[];
  /** Element schema when `kind` is `array`. */
  items?: TypeSchema;
  /** Field schemas when `kind` is `object`. */
  fields?: FieldSchema[];
}

export interface RegistryProp extends TypeSchema {
  name: string;
  /** `library` props are declared by AtomCraft, `native` ones come from the DOM element. */
  origin: "library" | "native";
  required: boolean;
  /** The TypeScript type as written in the declarations. */
  type: string;
  description?: string;
}

export interface GeneratedComponent {
  name: string;
  description?: string;
  acceptsChildren: boolean;
  childrenMode: "single" | "many";
  childrenRequired: boolean;
  acceptsAsChild: boolean;
  acceptsRef: boolean;
  props: RegistryProp[];
  /** Compound parts, for example `Tabs` -> `TabsTrigger`. */
  parts?: string[];
  /** The compound root this component belongs to. */
  partOf?: string;
}

export interface GeneratedRegistry {
  schema: "atomcraft.registry/1";
  package: { name: string; version: string };
  componentCount: number;
  components: GeneratedComponent[];
}

export type AtomicLevel =
  "atom" | "molecule" | "organism" | "layout" | "template" | "other";

/** A component example: the same shape as a composition node, without ids. */
export interface ExampleNode {
  component: string;
  props?: Record<string, PropValue>;
  children?: (ExampleNode | string)[];
}

export interface RegistryComponent extends GeneratedComponent {
  level: AtomicLevel;
  category: string;
  /** Friendly description: override first, JSDoc second. */
  summary: string;
  example: ExampleNode;
  /** When set, only these components can be children (structural rules for compound parts). */
  allowedChildren?: string[];
  /** True when a required prop cannot be written as JSON (it needs a hook or a function), so the component is code-only. */
  codeOnly: boolean;
  /** Components that must be used inside this one, for example `TabsTrigger` in `TabsList`. */
  requiredParent?: string[];
}

export interface Registry {
  schema: "atomcraft.registry/1";
  package: { name: string; version: string };
  components: RegistryComponent[];
  byName: ReadonlyMap<string, RegistryComponent>;
}

/* -------------------------------------------------------------- composition */

export type PropValue =
  string | number | boolean | null | PropValue[] | { [key: string]: PropValue };

export interface CompositionNode {
  id: string;
  component: string;
  props: Record<string, PropValue>;
  children?: CompositionChild[];
}

export type CompositionChild = CompositionNode | string;

export const THEME_MODES = ["light", "dark"] as const;
export const THEME_NAMES = [
  "indigo",
  "blue",
  "cyan",
  "emerald",
  "fuchsia",
  "mono",
  "orange",
  "rose",
  "teal",
  "violet",
] as const;
export const DENSITIES = ["compact", "comfortable", "spacious"] as const;
export const SHAPES = ["rounded", "sharp", "pill"] as const;
export const CONTRASTS = ["normal", "more"] as const;

export interface CompositionTheme {
  mode: (typeof THEME_MODES)[number];
  theme: (typeof THEME_NAMES)[number];
  density: (typeof DENSITIES)[number];
  shape: (typeof SHAPES)[number];
  contrast: (typeof CONTRASTS)[number];
}

export const COMPOSITION_SCHEMA = "atomcraft.composition/1" as const;

export interface Composition {
  schema: typeof COMPOSITION_SCHEMA;
  package: { name: string; version: string };
  theme: CompositionTheme;
  root: CompositionNode;
}

export const DEFAULT_THEME: CompositionTheme = {
  mode: "light",
  theme: "indigo",
  density: "comfortable",
  shape: "rounded",
  contrast: "normal",
};

/* --------------------------------------------------------------- validation */

export type IssueCode =
  | "schema"
  | "package"
  | "theme"
  | "unknown-component"
  | "unknown-prop"
  | "invalid-value"
  | "type-mismatch"
  | "required-prop"
  | "child-not-allowed"
  | "children-not-supported"
  | "too-many-children"
  | "duplicate-id"
  | "invalid-id"
  | "depth";

export interface ValidationIssue {
  /** JSON-pointer-like path, e.g. `root.children[1].props.variant`. */
  path: string;
  code: IssueCode;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
}
