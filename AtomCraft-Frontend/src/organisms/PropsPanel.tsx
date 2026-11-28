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
import type { CompositionChild, CompositionNode, PropValue, RegistryComponent } from "@atomcraft-studio/shared";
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

/** DOM attributes worth offering. Everything else a component forwards is noise in a builder. */
const USEFUL_NATIVE = new Set([
  "disabled",
  "placeholder",
  "type",
  "href",
  "target",
  "name",
  "value",
  "defaultValue",
  "checked",
  "defaultChecked",
  "required",
  "readOnly",
  "min",
  "max",
  "step",
  "rows",
  "alt",
  "src",
  "aria-label",
  "title",
]);

const isTextOnly = (node: CompositionNode): boolean =>
  (node.children ?? []).every((child) => typeof child === "string");

/** Text content makes sense when the component declares children itself or its example uses text. */
function takesText(def: RegistryComponent, node: CompositionNode): boolean {
  if (!def.acceptsChildren || def.childrenMode === "single" || def.allowedChildren || !isTextOnly(node)) return false;
  const declared = def.props.some((p) => p.name === "children" && p.origin === "library");
  const exampleHasText = (def.partOf ? [] : (def.example.children ?? [])).some((c) => typeof c === "string");
  return declared || exampleHasText || (node.children ?? []).length > 0;
}

function treeOptions(root: CompositionNode): { node: CompositionNode; depth: number }[] {
  const result: { node: CompositionNode; depth: number }[] = [];
  const depths = new Map<string, number>();
  walk(root, (current, parent) => {
    const depth = parent ? (depths.get(parent.id) ?? 0) + 1 : 0;
    depths.set(current.id, depth);
    result.push({ node: current, depth });
  });
  return result;
}

/** Controls for the real props of the selected node, generated from its registry entry. */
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
  if (!def) {
    return (
      <Alert tone="warning" title="Unknown component">
        {node.component} is not part of the installed package.
      </Alert>
    );
  }

  const library = def.props
    .filter((p) => p.origin === "library" && !HIDDEN_PROPS.includes(p.name) && isSerializableProp(p))
    .sort((a, b) => Number(b.required) - Number(a.required));
  const native = def.props.filter((p) => p.origin === "native" && USEFUL_NATIVE.has(p.name) && isSerializableProp(p));
  const nested = childNodes(node).length;
  const nodes = showNodePicker ? treeOptions(root) : [];

  const control = (prop: (typeof library)[number]) => (
    <ControlField
      key={`${node.id}-${prop.name}`}
      prop={prop}
      value={node.props[prop.name]}
      idPrefix={`${idPrefix}-${node.id}`}
      onChange={(value) => onPropChange(node.id, prop.name, value)}
    />
  );

  return (
    <div className="studio-controls" role="group" aria-label={`Props of ${node.component}`}>
      {nodes.length > 1 ? (
        <Field label="Part to edit">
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

      {takesText(def, node) ? (
        <Field label="Text">
          <Input
            value={(node.children as string[] | undefined)?.join(" ") ?? ""}
            onChange={(event) => onChildrenChange(node.id, event.target.value ? [event.target.value] : [])}
          />
        </Field>
      ) : null}
      {nested > 0 ? (
        <Text size="sm" tone="secondary">
          Contains {nested} component{nested === 1 ? "" : "s"}.
        </Text>
      ) : null}

      {library.map(control)}
      {library.length === 0 && native.length === 0 ? (
        <Text size="sm" tone="secondary">
          {def.name} has no settings.
        </Text>
      ) : null}

      {native.length > 0 ? (
        <Accordion type="single" collapsible>
          <AccordionItem value="native">
            <AccordionTrigger>More attributes ({native.length})</AccordionTrigger>
            <AccordionContent>
              <div className="studio-controls">{native.map(control)}</div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      ) : null}
    </div>
  );
}
