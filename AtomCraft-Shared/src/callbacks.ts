/**
 * Required callback props cannot be stored in a JSON composition. Most are
 * fine as no-ops, but a few must return a value, so those get a real source
 * text here. The frontend pairs each source with an equivalent runtime function.
 */
export const CALLBACK_SOURCES: Record<string, { ts: string; js: string }> = {
  "DataTable.getRowId": {
    ts: "(row) => String((row as { id?: unknown }).id)",
    js: "(row) => String(row.id)",
  },
  "Carousel.slideLabel": {
    ts: "(index, total) => `Slide ${index + 1} of ${total}`",
    js: "(index, total) => `Slide ${index + 1} of ${total}`",
  },
  "OnboardingTour.stepLabel": {
    ts: "(step, total) => `Step ${step + 1} of ${total}`",
    js: "(step, total) => `Step ${step + 1} of ${total}`",
  },
};

export const NOOP_SOURCE = "() => undefined";

/** Source text for the placeholder passed to a required callback prop. */
export function callbackSource(
  component: string,
  prop: string,
  language: "ts" | "js",
): string {
  return CALLBACK_SOURCES[`${component}.${prop}`]?.[language] ?? NOOP_SOURCE;
}
