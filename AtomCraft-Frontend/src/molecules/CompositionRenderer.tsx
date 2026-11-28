import { createElement } from "react";
import type { ElementType, ReactNode } from "react";
import * as AtomCraft from "@atomscraft/react";
import { AtomCraftProvider } from "@atomscraft/react";
import { isNode } from "@atomcraft-studio/shared";
import type { Composition, CompositionNode } from "@atomcraft-studio/shared";
import { registry } from "@/registry";
import { runtimeProps } from "@/registry/runtime";
import { PreviewBoundary } from "./PreviewBoundary";

/** Every runtime export of the package, looked up by the name stored in the composition. */
const library = AtomCraft as unknown as Record<string, ElementType | undefined>;

export interface CompositionRendererProps {
  composition: Composition;
  /** Adds `data-node-id` to every element so the canvas can map clicks back to nodes. */
  markNodes?: boolean;
  /** Called when the preview throws, for example to show a message elsewhere. */
  onError?: (error: Error) => void;
}

function Unsupported({ name }: { name: string }) {
  return (
    <span role="note" data-slot="studio-unsupported">
      Unsupported component: {name}
    </span>
  );
}

function renderNode(node: CompositionNode, markNodes: boolean): ReactNode {
  const def = registry.byName.get(node.component);
  const children = (node.children ?? []).map((child) => (isNode(child) ? renderNode(child, markNodes) : child));
  const marker = markNodes ? { "data-node-id": node.id } : {};

  if (/^[a-z]/.test(node.component)) {
    return createElement(node.component, { key: node.id, ...node.props, ...marker }, ...children);
  }
  const Component = library[node.component];
  if (!def || !Component || def.codeOnly) return <Unsupported key={node.id} name={node.component} />;
  return createElement(Component, { key: node.id, ...runtimeProps(def, node.props), ...marker }, ...children);
}

/** Renders a composition with the real library components, inside a scoped provider. */
export function CompositionRenderer({ composition, markNodes = false, onError }: CompositionRendererProps) {
  const { theme } = composition;
  return (
    <AtomCraftProvider
      mode={theme.mode}
      theme={theme.theme}
      density={theme.density}
      shape={theme.shape}
      contrast={theme.contrast}
    >
      <PreviewBoundary resetKey={composition} {...(onError ? { onError } : {})}>
        {renderNode(composition.root, markNodes)}
      </PreviewBoundary>
    </AtomCraftProvider>
  );
}
