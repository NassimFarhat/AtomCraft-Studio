/** Structural rules: where a component may be inserted in a composition tree. */
import { autoExample } from "./registry/index.js";
import { findNode, isNode, pathTo } from "./tree.js";
import type { CompositionNode, ExampleNode, Registry, RegistryComponent } from "./types.js";

export interface InsertCheck {
  ok: boolean;
  reason?: string;
}

/** Can `child` become a child of the node `parentId`? Mirrors what the validator enforces. */
export function canInsert(root: CompositionNode, parentId: string, child: string, registry: Registry): InsertCheck {
  const parent = findNode(root, parentId);
  const childDef = registry.byName.get(child);
  if (!parent || !childDef) return { ok: false, reason: "Unknown target." };
  const parentDef = registry.byName.get(parent.component);
  if (!parentDef?.acceptsChildren) return { ok: false, reason: `${parent.component} does not accept children.` };
  if (parentDef.childrenMode === "single" && (parent.children ?? []).length >= 1) {
    return { ok: false, reason: `${parent.component} accepts exactly one child.` };
  }
  if (parentDef.allowedChildren && !parentDef.allowedChildren.includes(child)) {
    return { ok: false, reason: `${parent.component} only accepts ${parentDef.allowedChildren.join(", ")}.` };
  }
  if (childDef.requiredParent) {
    const names = pathTo(root, parentId).map((n) => n.component);
    if (!childDef.requiredParent.some((name) => names.includes(name))) {
      return { ok: false, reason: `${child} must be inside ${childDef.requiredParent.join(" or ")}.` };
    }
  }
  return { ok: true };
}

/** The nearest node, starting at `startId` and walking up, that accepts `child`. */
export function findInsertionTarget(
  root: CompositionNode,
  startId: string,
  child: string,
  registry: Registry,
): string | undefined {
  const trail = pathTo(root, startId);
  for (let i = trail.length - 1; i >= 0; i--) {
    const node = trail[i];
    if (node && canInsert(root, node.id, child, registry).ok) return node.id;
  }
  return undefined;
}

/** What to insert when a user adds one component: a full example for roots, a bare node for parts. */
export function defaultExample(component: RegistryComponent): ExampleNode {
  return component.partOf ? autoExample(component) : component.example;
}

/** True when the node can hold at least one more child. */
export function hasRoomForChildren(node: CompositionNode, registry: Registry): boolean {
  const def = registry.byName.get(node.component);
  if (!def?.acceptsChildren) return false;
  return def.childrenMode !== "single" || (node.children ?? []).filter(isNode).length === 0;
}
