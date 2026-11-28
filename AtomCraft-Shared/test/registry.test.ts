import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import * as library from "@atomscraft/react";
import { describe, expect, it } from "vitest";
import {
  COMPOSITION_SCHEMA,
  CONTRASTS,
  DEFAULT_THEME,
  DENSITIES,
  SHAPES,
  THEME_MODES,
  THEME_NAMES,
  getRegistry,
  generatedRegistry,
  instantiate,
  createIdFactory,
  validateComposition,
} from "../src/index.js";
import type { Composition } from "../src/index.js";

const require = createRequire(import.meta.url);
const registry = getRegistry();

/** Runtime exports that are React components, found without any list of names. */
const isComponentExport = (name: string, value: unknown): boolean =>
  /^[A-Z][A-Za-z0-9]*$/.test(name) &&
  (typeof value === "function" ||
    (typeof value === "object" && value !== null && "$$typeof" in value));

describe("registry discovery", () => {
  const realComponents = Object.entries(library)
    .filter(([name, value]) => isComponentExport(name, value))
    .map(([name]) => name)
    .sort();

  it("contains every component the installed package exports, and nothing else", () => {
    const discovered = generatedRegistry.components.map((c) => c.name).sort();
    expect(discovered).toEqual(realComponents);
  });

  it("is generated from the installed package version", () => {
    const pkg = JSON.parse(
      readFileSync(require.resolve("@atomscraft/react/package.json"), "utf8"),
    ) as { version: string };
    expect(generatedRegistry.package).toEqual({
      name: "@atomscraft/react",
      version: pkg.version,
    });
  });

  it("classifies every component by Atomic level and category", () => {
    const unclassified = registry.components
      .filter((c) => c.level === "other")
      .map((c) => c.name);
    const uncategorized = registry.components
      .filter((c) => c.category === "Other")
      .map((c) => c.name);
    expect(
      unclassified.filter(
        (name) =>
          ![
            "AtomCraftProvider",
            "Portal",
            "Slot",
            "ListboxContent",
            "ListboxItems",
            "SidebarTrigger",
          ].includes(name),
      ),
    ).toEqual([]);
    expect(uncategorized).toEqual([]);
  });

  it("groups compound parts under their root", () => {
    expect(registry.byName.get("Tabs")?.parts).toEqual(
      expect.arrayContaining(["TabsList", "TabsTrigger", "TabsContent"]),
    );
    expect(registry.byName.get("TabsTrigger")?.partOf).toBe("Tabs");
    expect(registry.byName.get("ButtonGroup")?.partOf).toBeUndefined();
  });

  it("never lists a prop that is not in the real declarations", () => {
    const button = registry.byName.get("Button");
    const names = button?.props.map((p) => p.name) ?? [];
    expect(names).toEqual(
      expect.arrayContaining(["variant", "tone", "size", "loading"]),
    );
    expect(names).not.toContain("colour");
    expect(button?.props.find((p) => p.name === "variant")?.options).toEqual([
      "link",
      "soft",
      "outline",
      "solid",
      "ghost",
    ]);
  });
});

describe("examples", () => {
  it("every component example is a valid composition (real props, real enums, allowed children)", () => {
    const failures: string[] = [];
    for (const component of registry.components) {
      if (/^Icon[A-Z]/.test(component.name) && component.name !== "IconButton")
        continue;
      // Compound parts and intrinsic elements are exercised through their root's example.
      if (component.partOf || component.codeOnly) continue;
      const composition: Composition = {
        schema: COMPOSITION_SCHEMA,
        package: registry.package,
        theme: { ...DEFAULT_THEME },
        root: instantiate(component.example, createIdFactory()),
      };
      const result = validateComposition(composition, registry);
      if (!result.ok)
        failures.push(
          `${component.name}: ${result.issues.map((i) => `${i.path} ${i.message}`).join("; ")}`,
        );
    }
    expect(failures).toEqual([]);
  });
});

describe("theme axes", () => {
  it("match the attribute values defined by the installed CSS", () => {
    const css = readFileSync(
      join(
        dirname(require.resolve("@atomscraft/css/package.json")),
        "dist",
        "tokens.css",
      ),
      "utf8",
    );
    const valuesOf = (attribute: string): string[] =>
      [
        ...new Set(
          [
            ...css.matchAll(
              new RegExp(`\\[data-ac-${attribute}="([a-z-]+)"\\]`, "g"),
            ),
          ].map((m) => m[1] as string),
        ),
      ].sort();
    expect(valuesOf("mode")).toEqual([...THEME_MODES].sort());
    expect(valuesOf("theme")).toEqual([...THEME_NAMES].sort());
    expect(valuesOf("density")).toEqual([...DENSITIES].sort());
    expect(valuesOf("shape")).toEqual([...SHAPES].sort());
    expect(valuesOf("contrast")).toEqual([...CONTRASTS].sort());
  });
});
