/** Structural rules: where a component may be inserted in a composition tree. */
import { autoExample } from "./registry/index.js";
import { findNode, isNode, pathTo } from "./tree.js";
import type {
  CompositionNode,
  ExampleNode,
  Registry,
  RegistryComponent,
} from "./types.js";

export interface InsertCheck {
  ok: boolean;
  reason?: string;
}

/** Can `child` become a child of the node `parentId`? Mirrors what the validator enforces. */
export function canInsert(
  root: CompositionNode,
  parentId: string,
  child: string,
  registry: Registry,
): InsertCheck {
  const parent = findNode(root, parentId);
  const childDef = registry.byName.get(child);
  if (!parent || !childDef) return { ok: false, reason: "Unknown target." };
  const parentDef = registry.byName.get(parent.component);
  if (!parentDef?.acceptsChildren)
    return {
      ok: false,
      reason: `${parent.component} does not accept children.`,
    };
  if (
    parentDef.childrenMode === "single" &&
    (parent.children ?? []).length >= 1
  ) {
    return {
      ok: false,
      reason: `${parent.component} accepts exactly one child.`,
    };
  }
  if (parentDef.allowedChildren && !parentDef.allowedChildren.includes(child)) {
    return {
      ok: false,
      reason: `${parent.component} only accepts ${parentDef.allowedChildren.join(", ")}.`,
    };
  }
  if (childDef.requiredParent) {
    const names = pathTo(root, parentId).map((n) => n.component);
    if (!childDef.requiredParent.some((name) => names.includes(name))) {
      return {
        ok: false,
        reason: `${child} must be inside ${childDef.requiredParent.join(" or ")}.`,
      };
    }
  }
  return { ok: true };
}

/** Components that hold other components even though the generator cannot tell from their types. */
const CONTAINERS = new Set([
  "Form",
  "FormSection",
  "FormActions",
  "Field",
  "InputGroup",
  "ButtonGroup",
  "AvatarGroup",
  "RadioGroup",
  "Table",
  "Sidebar",
  "SidebarProvider",
  "AppBar",
  "Header",
  "Collapsible",
  "Disclosure",
  "Alert",
  "Callout",
  "Banner",
]);

/**
 * A container is somewhere you put other components. A leaf (Button, Text, Badge) accepts
 * text children, but "add" next to it should create a sibling, not nest inside it.
 */
export const isContainer = (component: RegistryComponent): boolean =>
  component.level === "layout" ||
  component.level === "template" ||
  Boolean(component.parts?.length) ||
  Boolean(component.partOf && component.acceptsChildren) ||
  CONTAINERS.has(component.name);

export interface InsertionPoint {
  parentId: string;
  /** Position among the parent's children. Undefined means append. */
  index?: number;
}

/**
 * Where "add `child`" should go when `startId` is selected: inside it when it is a container
 * that accepts the child, otherwise right after it in the nearest ancestor that does.
 */
export function findInsertionPoint(
  root: CompositionNode,
  startId: string,
  child: string,
  registry: Registry,
): InsertionPoint | undefined {
  const trail = pathTo(root, startId);
  const start = trail[trail.length - 1];
  const startDef = start ? registry.byName.get(start.component) : undefined;
  if (
    start &&
    startDef &&
    isContainer(startDef) &&
    canInsert(root, start.id, child, registry).ok
  ) {
    return { parentId: start.id };
  }
  for (let i = trail.length - 2; i >= 0; i--) {
    const ancestor = trail[i];
    const within = trail[i + 1];
    if (
      !ancestor ||
      !within ||
      !canInsert(root, ancestor.id, child, registry).ok
    )
      continue;
    const index = (ancestor.children ?? []).findIndex(
      (c) => isNode(c) && c.id === within.id,
    );
    return { parentId: ancestor.id, index: index + 1 };
  }
  return undefined;
}

/** What to insert when a user adds one component: a full example for roots, a bare node for parts. */
export function defaultExample(component: RegistryComponent): ExampleNode {
  return component.partOf ? autoExample(component) : component.example;
}

/** True when the node can hold at least one more child. */
export function hasRoomForChildren(
  node: CompositionNode,
  registry: Registry,
): boolean {
  const def = registry.byName.get(node.component);
  if (!def?.acceptsChildren) return false;
  return (
    def.childrenMode !== "single" ||
    (node.children ?? []).filter(isNode).length === 0
  );
}
