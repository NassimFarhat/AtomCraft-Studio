import {
  Badge,
  Code,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from "@atomscraft/react";
import type { RegistryComponent } from "@atomcraft-studio/shared";

export interface PropsTableProps {
  component: RegistryComponent;
  /** Include native DOM attributes the component forwards. Default false. */
  includeNative?: boolean;
}

const kindLabel = (kind: string): string => (kind === "node" ? "text / node" : kind);

/** Props, types, requirements and options, generated from the real type declarations. */
export function PropsTable({ component, includeNative = false }: PropsTableProps) {
  const props = component.props.filter((p) => p.name !== "children" && (includeNative || p.origin === "library"));
  return (
    <div className="studio-props-table" role="region" tabIndex={0} aria-label={`Properties for ${component.name}`}>
      <Table density="compact">
        <TableCaption hidden>{`Props of ${component.name}`}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Prop</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Default</TableHead>
            <TableHead>Required</TableHead>
            <TableHead>Description</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {component.acceptsChildren ? (
            <TableRow>
              <TableCell>
                <Code>children</Code>
              </TableCell>
              <TableCell>{component.childrenMode === "single" ? "one element" : "text / nodes"}</TableCell>
              <TableCell>
                <bdi>none</bdi>
              </TableCell>
              <TableCell>{component.childrenRequired ? "yes" : "no"}</TableCell>
              <TableCell>Content rendered inside the component.</TableCell>
            </TableRow>
          ) : null}
          {props.map((prop) => (
            <TableRow key={prop.name}>
              <TableCell>
                <Code>{prop.name}</Code>
              </TableCell>
              <TableCell>
                {prop.kind === "enum" ? (
                  <span className="studio-toolbar-row">
                    {(prop.options ?? []).map((option) => (
                      <Badge key={String(option)} variant="outline" size="sm">
                        <bdi>{String(option)}</bdi>
                      </Badge>
                    ))}
                  </span>
                ) : (
                  <Text size="sm">
                    <bdi>{kindLabel(prop.kind)}</bdi>
                  </Text>
                )}
              </TableCell>
              <TableCell>
                <Text size="sm" tone="secondary">
                  not declared
                </Text>
              </TableCell>
              <TableCell>{prop.required ? "yes" : "no"}</TableCell>
              <TableCell>
                {prop.description ??
                  (prop.kind === "function" ? "Callback. Written in code, not in compositions." : "")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
