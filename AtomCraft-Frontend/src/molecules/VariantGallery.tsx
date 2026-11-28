import { Text } from "@atomscraft/react";
import { COMPOSITION_SCHEMA, createIdFactory, instantiate, setProp } from "@atomcraft-studio/shared";
import type { Composition, CompositionTheme, PropValue, RegistryComponent } from "@atomcraft-studio/shared";
import { CompositionRenderer } from "./CompositionRenderer";
import { registry } from "@/registry";

const AXES = ["variant", "tone", "size", "orientation", "side", "level", "layout"];
const STATES = [
  "disabled",
  "loading",
  "invalid",
  "required",
  "readOnly",
  "block",
  "dot",
  "indeterminate",
  "interactive",
  "striped",
];
const MAX_OPTIONS = 8;

export interface VariantGalleryProps {
  component: RegistryComponent;
  theme: CompositionTheme;
}

function Preview({ component, theme, prop, value }: VariantGalleryProps & { prop: string; value: PropValue }) {
  const root = instantiate(component.example, createIdFactory());
  const composition: Composition = {
    schema: COMPOSITION_SCHEMA,
    package: registry.package,
    theme,
    root: setProp(root, root.id, prop, value),
  };
  return <CompositionRenderer composition={composition} />;
}

/**
 * Every value of the component's variant-like props, and each boolean state,
 * rendered live with the real component.
 */
export function VariantGallery({ component, theme }: VariantGalleryProps) {
  if (component.partOf) return null;
  const axes = component.props.filter(
    (p) => AXES.includes(p.name) && p.kind === "enum" && (p.options?.length ?? 0) <= MAX_OPTIONS,
  );
  const states = component.props.filter((p) => STATES.includes(p.name) && p.kind === "boolean");
  if (axes.length === 0 && states.length === 0) {
    return <Text tone="secondary">{component.name} has no variants, sizes or states to compare.</Text>;
  }
  return (
    <div className="studio-controls">
      {axes.map((axis) => (
        <section key={axis.name} aria-label={`${axis.name} options`}>
          <Text weight="semibold">{axis.name}</Text>
          <div className="studio-toolbar-row">
            {(axis.options ?? []).map((option) => (
              <figure key={String(option)} className="studio-figure">
                <Preview component={component} theme={theme} prop={axis.name} value={option} />
                <figcaption>
                  <Text size="xs" tone="secondary">
                    <bdi>{String(option)}</bdi>
                  </Text>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      {states.length > 0 ? (
        <section aria-label="States">
          <Text weight="semibold">states</Text>
          <div className="studio-toolbar-row">
            {states.map((state) => (
              <figure key={state.name} className="studio-figure">
                <Preview component={component} theme={theme} prop={state.name} value />
                <figcaption>
                  <Text size="xs" tone="secondary">
                    {state.name}
                  </Text>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
