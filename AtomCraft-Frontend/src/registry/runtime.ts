/**
 * Turns JSON composition props into the values React components expect:
 * ISO strings become Dates and required callbacks get working placeholders.
 */
import type { PropValue, RegistryComponent, TypeSchema } from "@atomcraft-studio/shared";

const noop = (): undefined => undefined;

/** Runtime twins of the sources in `CALLBACK_SOURCES` (shared). */
const CALLBACK_IMPLEMENTATIONS: Record<string, (...args: never[]) => unknown> = {
  "DataTable.getRowId": ((row: { id?: unknown }) => String(row.id)) as (...args: never[]) => unknown,
  "Carousel.slideLabel": ((index: number, total: number) => `Slide ${index + 1} of ${total}`) as (
    ...args: never[]
  ) => unknown,
  "OnboardingTour.stepLabel": ((step: number, total: number) => `Step ${step + 1} of ${total}`) as (
    ...args: never[]
  ) => unknown,
};

export const callbackFor = (component: string, prop: string): ((...args: never[]) => unknown) =>
  CALLBACK_IMPLEMENTATIONS[`${component}.${prop}`] ?? noop;

function convert(value: PropValue | undefined, schema: TypeSchema | undefined): unknown {
  if (value === undefined || schema === undefined) return value;
  if (schema.kind === "date" && typeof value === "string") return new Date(value);
  if (schema.kind === "array" && Array.isArray(value)) return value.map((item) => convert(item, schema.items));
  if (schema.kind === "object" && typeof value === "object" && value !== null && !Array.isArray(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = convert(
        item,
        schema.fields?.find((f) => f.name === key),
      );
    }
    for (const field of schema.fields ?? []) {
      if (field.required && field.kind === "function" && !(field.name in result)) result[field.name] = noop;
    }
    return result;
  }
  return value;
}

export function runtimeProps(component: RegistryComponent, props: Record<string, PropValue>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    result[name] = convert(
      value,
      component.props.find((p) => p.name === name),
    );
  }
  for (const prop of component.props) {
    if (prop.required && prop.kind === "function") result[prop.name] = callbackFor(component.name, prop.name);
  }
  return result;
}
