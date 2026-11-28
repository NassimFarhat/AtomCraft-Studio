import { describe, expect, it } from "vitest";
import {
  COMPOSITION_SCHEMA,
  DEFAULT_THEME,
  buildCatalog,
  duplicateNode,
  findNode,
  getRegistry,
  indent,
  moveNode,
  moveSibling,
  outdent,
  removeNode,
  sanitizeComposition,
  validateComposition,
} from "../src/index.js";
import type { Composition, CompositionNode } from "../src/index.js";

const registry = getRegistry();

const compose = (root: CompositionNode): Composition => ({
  schema: COMPOSITION_SCHEMA,
  package: { name: "@atomscraft/react", version: "0.3.0" },
  theme: { ...DEFAULT_THEME },
  root,
});

const sample = (): Composition =>
  compose({
    id: "n1",
    component: "Stack",
    props: { gap: "3" },
    children: [
      {
        id: "n2",
        component: "Button",
        props: { variant: "solid", tone: "primary" },
        children: ["Save"],
      },
      { id: "n3", component: "Text", props: {}, children: ["Hello"] },
    ],
  });

describe("validateComposition", () => {
  it("accepts a valid composition", () => {
    expect(validateComposition(sample(), registry)).toEqual({
      ok: true,
      issues: [],
    });
  });

  it("rejects the obsolete @atomcraft package scope", () => {
    const composition = sample();
    composition.package = { name: "@atomcraft/react", version: "0.1.0" };
    expect(validateComposition(composition, registry).issues[0]?.code).toBe(
      "package",
    );
  });

  it("rejects an unknown component", () => {
    const composition = sample();
    (composition.root.children as CompositionNode[])[0] = {
      id: "n2",
      component: "Buttton",
      props: {},
    };
    expect(validateComposition(composition, registry).issues).toEqual([
      expect.objectContaining({
        code: "unknown-component",
        path: "root.children[0].component",
      }),
    ]);
  });

  it("rejects an unknown prop and a value outside the enum", () => {
    const composition = sample();
    const button = (
      composition.root.children as CompositionNode[]
    )[0] as CompositionNode;
    button.props = { colour: "red", variant: "gigantic" };
    const codes = validateComposition(composition, registry).issues.map(
      (i) => i.code,
    );
    expect(codes).toEqual(
      expect.arrayContaining(["unknown-prop", "invalid-value"]),
    );
  });

  it("rejects a wrong type", () => {
    const composition = sample();
    composition.root.props = { gap: "wide" };
    expect(validateComposition(composition, registry).issues[0]?.code).toBe(
      "invalid-value",
    );
    composition.root.props = { wrap: "yes" };
    expect(validateComposition(composition, registry).issues[0]?.code).toBe(
      "type-mismatch",
    );
  });

  it("rejects children on a component that takes none", () => {
    const composition = compose({
      id: "n1",
      component: "Input",
      props: {},
      children: ["x"],
    });
    expect(validateComposition(composition, registry).issues[0]?.code).toBe(
      "children-not-supported",
    );
  });

  it("enforces compound structure", () => {
    const lone = compose({
      id: "n1",
      component: "TabsTrigger",
      props: { value: "a" },
      children: ["A"],
    });
    expect(
      validateComposition(lone, registry).issues.some(
        (i) => i.code === "child-not-allowed",
      ),
    ).toBe(true);
    const wrongChild = compose({
      id: "n1",
      component: "Tabs",
      props: { defaultValue: "a" },
      children: [{ id: "n2", component: "Button", props: {}, children: ["x"] }],
    });
    expect(
      validateComposition(wrongChild, registry).issues.some(
        (i) => i.code === "child-not-allowed",
      ),
    ).toBe(true);
  });

  it("rejects duplicate ids and invalid themes", () => {
    const composition = sample();
    (
      (composition.root.children as CompositionNode[])[1] as CompositionNode
    ).id = "n2";
    expect(validateComposition(composition, registry).issues[0]?.code).toBe(
      "duplicate-id",
    );
    const themed = sample();
    (themed.theme as unknown as Record<string, string>).theme = "default";
    expect(validateComposition(themed, registry).issues[0]?.code).toBe("theme");
  });

  it("requires required props", () => {
    const composition = compose({ id: "n1", component: "Avatar", props: {} });
    expect(validateComposition(composition, registry).issues[0]).toEqual(
      expect.objectContaining({
        code: "required-prop",
        path: "root.props.name",
      }),
    );
  });

  it("never throws on hostile input", () => {
    for (const input of [
      null,
      42,
      "x",
      [],
      {},
      { schema: COMPOSITION_SCHEMA },
      { ...sample(), root: null },
    ]) {
      expect(validateComposition(input, registry).ok).toBe(false);
    }
  });
});

describe("sanitizeComposition", () => {
  it("strips unknown components and props, then validates", () => {
    const { composition, removed } = sanitizeComposition(
      {
        theme: { mode: "dark", theme: "default" },
        root: {
          component: "Stack",
          props: { gap: "3", sparkle: true },
          children: [
            {
              component: "Button",
              props: { variant: "neon", tone: "danger" },
              children: ["Delete"],
            },
            { component: "MagicWidget", props: {} },
            { component: "Avatar" },
          ],
        },
      },
      registry,
    );
    expect(composition).toBeDefined();
    expect(validateComposition(composition, registry).ok).toBe(true);
    expect(composition?.theme).toMatchObject({ mode: "dark", theme: "indigo" });
    expect(removed.map((r) => r.code)).toEqual(
      expect.arrayContaining([
        "unknown-prop",
        "invalid-value",
        "unknown-component",
        "theme",
      ]),
    );
    const avatar = (
      composition?.root.children as CompositionNode[]
    )[1] as CompositionNode;
    expect(avatar.props.name).toBeTypeOf("string");
  });

  it("drops parts that have no parent and returns undefined when nothing is left", () => {
    expect(
      sanitizeComposition(
        { root: { component: "TabsTrigger", props: { value: "a" } } },
        registry,
      ).composition,
    ).toBeUndefined();
    expect(
      sanitizeComposition("garbage", registry).composition,
    ).toBeUndefined();
  });
});

describe("tree operations", () => {
  const tree = sample().root;
  it("duplicates with fresh ids", () => {
    const result = duplicateNode(tree, "n2");
    expect(result?.newId).toBe("n4");
    expect(result?.tree.children).toHaveLength(3);
  });
  it("moves siblings, indents and outdents", () => {
    const moved = moveSibling(tree, "n3", -1);
    expect((moved.children?.[0] as CompositionNode).id).toBe("n3");
    const indented = indent(tree, "n3");
    expect(findNode(indented, "n2")?.children).toHaveLength(2);
    const back = outdent(indented, "n3");
    expect(back.children).toHaveLength(2);
  });
  it("refuses to move a node into itself and removes nodes", () => {
    expect(moveNode(tree, "n1", "n2")).toBe(tree);
    expect(removeNode(tree, "n2").children).toHaveLength(1);
    expect(removeNode(tree, "n1")).toBe(tree);
  });
});

describe("buildCatalog", () => {
  it("lists real components with their enum values", () => {
    const catalog = buildCatalog(registry);
    expect(catalog).toContain("Button (");
    expect(catalog).toContain("variant=link|soft|outline|solid|ghost");
    expect(catalog).not.toContain("AtomCraftProvider");
    expect(catalog.length).toBeLessThan(40_000);
  });
});
