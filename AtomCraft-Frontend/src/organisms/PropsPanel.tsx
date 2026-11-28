import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Field,
  Input,
  Select,
  Text,
} from "@atomscraft/react";
import { HIDDEN_PROPS, childNodes, findNode, isSerializableProp, walk } from "@atomcraft-studio/shared";
import type { CompositionChild, CompositionNode, PropValue } from "@atomcraft-studio/shared";
import { ControlField } from "@/molecules/ControlField";
import { registry } from "@/registry";

export interface PropsPanelProps {
  root: CompositionNode;
  selectedId: string | null;
  onSelect?: (id: string) => void;
  onPropChange: (id: string, name: string, value: PropValue | undefined) => void;
  onChildrenChange: (id: string, children: CompositionChild[]) => void;
  /** Show a selector for every node of the tree (the playground has no outline). */
  showNodePicker?: boolean;
  idPrefix?: string;
}

const isTextOnly = (node: CompositionNode): boolean =>
  (node.children ?? []).every((child) => typeof child === "string");

/** Controls for the props of the selected node, generated from its registry entry. */
export function PropsPanel({
  root,
  selectedId,
  onSelect,
  onPropChange,
  onChildrenChange,
  showNodePicker = false,
  idPrefix = "props",
}: PropsPanelProps) {
  const node = (selectedId ? findNode(root, selectedId) : undefined) ?? root;
  const def = registry.byName.get(node.component);

  const nodes: { node: CompositionNode; depth: number }[] = [];
  const depths = new Map<string, number>();
  walk(root, (current, parent) => {
    const depth = parent ? (depths.get(parent.id) ?? 0) + 1 : 0;
    depths.set(current.id, depth);
    nodes.push({ node: current, depth });
  });

  if (!def) {
    return (
      <Alert tone="warning" title="Unknown component">
        {node.component} is not part of the installed package.
      </Alert>
    );
  }

  const library = def.props.filter(
    (p) => p.origin === "library" && !HIDDEN_PROPS.includes(p.name) && isSerializableProp(p),
  );
  const native = def.props.filter((p) => p.origin === "native" && isSerializableProp(p));
  const elementChildren = childNodes(node).length;

  return (
    <div className="studio-controls" role="group" aria-label={`Props of ${node.component}`}>
      {showNodePicker && nodes.length > 1 ? (
        <Field label="Component to edit" description="Compound components have several parts.">
          <Select value={node.id} onChange={(event) => onSelect?.(event.target.value)}>
            {nodes.map(({ node: item, depth }) => (
              <option key={item.id} value={item.id}>
                {"  ".repeat(depth)}
                {item.component}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      {def.acceptsChildren && def.childrenMode === "many" ? (
        isTextOnly(node) ? (
          <Field label="Text content" description="The children of the component.">
            <Input
              value={(node.children as string[] | undefined)?.join(" ") ?? ""}
              onChange={(event) => onChildrenChange(node.id, event.target.value ? [event.target.value] : [])}
            />
          </Field>
        ) : (
          <Text size="sm" tone="secondary">
            Contains {elementChildren} child component{elementChildren === 1 ? "" : "s"}. Edit them from the outline or
            the component picker.
          </Text>
        )
      ) : null}

      {library.length === 0 && native.length === 0 ? (
        <Text size="sm" tone="secondary">
          {def.name} has no props you can set here.
        </Text>
      ) : null}

      {library.map((prop) => (
        <ControlField
          key={`${node.id}-${prop.name}`}
          prop={prop}
          value={node.props[prop.name]}
          idPrefix={`${idPrefix}-${node.id}`}
          onChange={(value) => onPropChange(node.id, prop.name, value)}
        />
      ))}

      {native.length > 0 ? (
        <Accordion type="single" collapsible>
          <AccordionItem value="native">
            <AccordionTrigger>Native attributes ({native.length})</AccordionTrigger>
            <AccordionContent>
              <div className="studio-controls">
                {native.map((prop) => (
                  <ControlField
                    key={`${node.id}-${prop.name}`}
                    prop={prop}
                    value={node.props[prop.name]}
                    idPrefix={`${idPrefix}-${node.id}`}
                    onChange={(value) => onPropChange(node.id, prop.name, value)}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      ) : null}
    </div>
  );
}
