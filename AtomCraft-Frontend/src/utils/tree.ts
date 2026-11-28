import { isNode } from "@atomcraft-studio/shared";
import type { CompositionNode } from "@atomcraft-studio/shared";

export interface FlatNode {
  node: CompositionNode;
  depth: number;
  parentId: string | null;
  index: number;
}

/** Pre-order list of every node, in the order a screen reader would read the outline. */
export function flattenTree(root: CompositionNode): FlatNode[] {
  const result: FlatNode[] = [];
  const visit = (node: CompositionNode, depth: number, parentId: string | null, index: number) => {
    result.push({ node, depth, parentId, index });
    (node.children ?? []).forEach((child, i) => {
      if (isNode(child)) visit(child, depth + 1, node.id, i);
    });
  };
  visit(root, 0, null, 0);
  return result;
}

/** A short text label for an outline row: the first text child, trimmed. */
export function nodeSnippet(node: CompositionNode): string {
  const text = (node.children ?? []).find((child): child is string => typeof child === "string");
  if (text) return text.length > 24 ? `${text.slice(0, 24)}…` : text;
  for (const key of ["label", "title", "name", "placeholder"]) {
    const value = node.props[key];
    if (typeof value === "string" && value) return value.length > 24 ? `${value.slice(0, 24)}…` : value;
  }
  return "";
}
