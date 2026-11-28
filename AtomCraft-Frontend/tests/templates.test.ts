import { describe, expect, it } from "vitest";
import { formatIssues, getRegistry, validateComposition } from "@atomcraft-studio/shared";
import { TEMPLATES, templateComposition } from "@/features/templates/templates";

describe("templates", () => {
  it.each(TEMPLATES.map((t) => [t.id, t] as const))("%s uses only real components and props", (_id, template) => {
    const result = validateComposition(templateComposition(template), getRegistry());
    expect(formatIssues(result.issues)).toBe("");
  });
});
