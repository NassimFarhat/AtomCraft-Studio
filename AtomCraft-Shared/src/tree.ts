/**
 * Pure helpers for composition trees. Every function returns a new tree and
 * never mutates its input, so they are safe inside Redux reducers.
 */
import type {
  CompositionChild,
  CompositionNode,
  ExampleNode,
  PropValue,
} from "./types.js";

export const isNode = (child: CompositionChild): child is CompositionNode =>
  typeof child !== "string";

export const childNodes = (node: CompositionNode): CompositionNode[] =>
  (node.children ?? []).filter(isNode);

/** Creates ids of the form `n1`, `n2`, ... that are unique within one tree. */
export function createIdFactory(tree?: CompositionNode): () => string {
  let max = 0;
  if (tree) {
    walk(tree, (node) => {
      const match = /^n(\d+)$/.exec(node.id);
      if (match) max = Math.max(max, Number(match[1]));
    });
  }
  return () => `n${++max}`;
}

export function walk(
  node: CompositionNode,
  visit: (
    node: CompositionNode,
    parent: CompositionNode | undefined,
    index: number,
  ) => void,
  parent?: CompositionNode,
  index = 0,
): void {
  visit(node, parent, index);
  (node.children ?? []).forEach((child, i) => {
    if (isNode(child)) walk(child, visit, node, i);
  });
}

export function findNode(
  root: CompositionNode,
  id: string,
): CompositionNode | undefined {
  let found: CompositionNode | undefined;
  walk(root, (node) => {
    if (node.id === id) found = node;
  });
  return found;
}

export function findParent(
  root: CompositionNode,
  id: string,
): { parent: CompositionNode; index: number } | undefined {
  let result: { parent: CompositionNode; index: number } | undefined;
  walk(root, (node, parent, index) => {
    if (node.id === id && parent) result = { parent, index };
  });
  return result;
}

/** Path of ancestor ids from the root down to (and including) the node. */
export function pathTo(root: CompositionNode, id: string): CompositionNode[] {
  const trail: CompositionNode[] = [];
  const visit = (node: CompositionNode): boolean => {
    trail.push(node);
    if (node.id === id) return true;
    for (const child of node.children ?? []) {
      if (isNode(child) && visit(child)) return true;
    }
    trail.pop();
    return false;
  };
  return visit(root) ? trail : [];
}

export const countNodes = (root: CompositionNode): number => {
  let count = 0;
  walk(root, () => count++);
  return count;
};

/** Returns a copy of the tree where one node is replaced by `update(node)`. */
export function updateNode(
  root: CompositionNode,
  id: string,
  update: (node: CompositionNode) => CompositionNode,
): CompositionNode {
  if (root.id === id) return update(root);
  if (!root.children) return root;
  let changed = false;
  const children = root.children.map((child) => {
    if (!isNode(child)) return child;
    const next = updateNode(child, id, update);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...root, children } : root;
}

export function setProp(
  root: CompositionNode,
  id: string,
  name: string,
  value: PropValue | undefined,
): CompositionNode {
  return updateNode(root, id, (node) => {
    const props = { ...node.props };
    if (value === undefined) delete props[name];
    else props[name] = value;
    return { ...node, props };
  });
}

export function setChildren(
  root: CompositionNode,
  id: string,
  children: CompositionChild[],
): CompositionNode {
  return updateNode(root, id, (node) => {
    const { children: _previous, ...rest } = node;
    return children.length ? { ...rest, children } : rest;
  });
}

export function insertChild(
  root: CompositionNode,
  parentId: string,
  child: CompositionChild,
  index?: number,
): CompositionNode {
  return updateNode(root, parentId, (node) => {
    const children = [...(node.children ?? [])];
    children.splice(index ?? children.length, 0, child);
    return { ...node, children };
  });
}

/** Removes a non-root node. Returns the tree unchanged when the id is the root or unknown. */
export function removeNode(root: CompositionNode, id: string): CompositionNode {
  const location = findParent(root, id);
  if (!location) return root;
  return updateNode(root, location.parent.id, (parent) => {
    const children = (parent.children ?? []).filter(
      (child) => !(isNode(child) && child.id === id),
    );
    const { children: _previous, ...rest } = parent;
    return children.length ? { ...rest, children } : rest;
  });
}

/** Deep-clones a node, assigning fresh ids from the factory. */
export function cloneWithNewIds(
  node: CompositionNode,
  nextId: () => string,
): CompositionNode {
  return {
    ...node,
    id: nextId(),
    props: structuredCloneJson(node.props),
    ...(node.children
      ? {
          children: node.children.map((c) =>
            isNode(c) ? cloneWithNewIds(c, nextId) : c,
          ),
        }
      : {}),
  };
}

export function duplicateNode(
  root: CompositionNode,
  id: string,
): { tree: CompositionNode; newId: string } | undefined {
  const location = findParent(root, id);
  const original = findNode(root, id);
  if (!location || !original) return undefined;
  const nextId = createIdFactory(root);
  const copy = cloneWithNewIds(original, nextId);
  return {
    tree: insertChild(root, location.parent.id, copy, location.index + 1),
    newId: copy.id,
  };
}

/** Moves a sibling up or down. */
export function moveSibling(
  root: CompositionNode,
  id: string,
  direction: -1 | 1,
): CompositionNode {
  const location = findParent(root, id);
  if (!location) return root;
  const target = location.index + direction;
  const children = location.parent.children ?? [];
  if (target < 0 || target >= children.length) return root;
  return updateNode(root, location.parent.id, (parent) => {
    const next = [...(parent.children ?? [])];
    const [moved] = next.splice(location.index, 1);
    next.splice(target, 0, moved as CompositionChild);
    return { ...parent, children: next };
  });
}

export const isDescendant = (
  root: CompositionNode,
  ancestorId: string,
  id: string,
): boolean => {
  const ancestor = findNode(root, ancestorId);
  return ancestor ? findNode(ancestor, id) !== undefined : false;
};

/** Moves a node to a new parent and index. Refuses to move a node into itself. */
export function moveNode(
  root: CompositionNode,
  id: string,
  newParentId: string,
  index?: number,
): CompositionNode {
  const node = findNode(root, id);
  const location = findParent(root, id);
  if (
    !node ||
    !location ||
    id === newParentId ||
    isDescendant(root, id, newParentId)
  )
    return root;
  const without = removeNode(root, id);
  const sameParent = location.parent.id === newParentId;
  const adjusted =
    index !== undefined && sameParent && location.index < index
      ? index - 1
      : index;
  return insertChild(without, newParentId, node, adjusted);
}

/** Moves a node one level up: it becomes the following sibling of its parent. */
export function outdent(root: CompositionNode, id: string): CompositionNode {
  const location = findParent(root, id);
  const grand = location ? findParent(root, location.parent.id) : undefined;
  if (!location || !grand) return root;
  return moveNode(root, id, grand.parent.id, grand.index + 1);
}

/** Moves a node one level down: it becomes the last child of its previous sibling. */
export function indent(root: CompositionNode, id: string): CompositionNode {
  const location = findParent(root, id);
  if (!location || location.index === 0) return root;
  const previous = (location.parent.children ?? [])[location.index - 1];
  if (!previous || !isNode(previous)) return root;
  return moveNode(root, id, previous.id);
}

/** Instantiates an example tree into composition nodes with fresh ids. */
export function instantiate(
  example: ExampleNode,
  nextId: () => string,
): CompositionNode {
  return {
    id: nextId(),
    component: example.component,
    props: structuredCloneJson(example.props ?? {}),
    ...(example.children?.length
      ? {
          children: example.children.map((c) =>
            typeof c === "string" ? c : instantiate(c, nextId),
          ),
        }
      : {}),
  };
}

export function structuredCloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
