import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  COMPOSITION_SCHEMA,
  DEFAULT_THEME,
  createIdFactory,
  getRegistry,
  instantiate,
  validateComposition,
} from "@atomcraft-studio/shared";
import type { Composition, CompositionChild, CompositionNode } from "@atomcraft-studio/shared";
import { generateCode, INSTALL_COMMAND } from "@/codegen/generate";
import { parseCode } from "@/codegen/parse";
import { decodeComposition, encodeComposition } from "@/codegen/share";
import { buildStarterFiles } from "@/codegen/starter";

const registry = getRegistry();

const stripIds = (node: CompositionChild): unknown =>
  typeof node === "string"
    ? node
    : { component: node.component, props: node.props, children: node.children?.map(stripIds) };

const compositionFor = (name: string): Composition => {
  const def = registry.byName.get(name);
  if (!def) throw new Error(`unknown component ${name}`);
  return {
    schema: COMPOSITION_SCHEMA,
    package: registry.package,
    theme: { ...DEFAULT_THEME },
    root: instantiate(def.example, createIdFactory()),
  };
};

const exampleNames = registry.components
  .filter((c) => !c.partOf && !c.codeOnly && !(/^Icon[A-Z]/.test(c.name) && c.name !== "IconButton"))
  .map((c) => c.name);

const sample: Composition = {
  schema: COMPOSITION_SCHEMA,
  package: registry.package,
  theme: { mode: "dark", theme: "violet", density: "compact", shape: "pill", contrast: "more" },
  root: {
    id: "n1",
    component: "Stack",
    props: { gap: "4", align: "stretch" },
    children: [
      { id: "n2", component: "Heading", props: { level: 2 }, children: ['Say "hello" {world}'] },
      {
        id: "n3",
        component: "Button",
        props: { variant: "solid", tone: "primary", loading: true },
        children: ["Save"],
      },
    ],
  },
};

describe("generateCode", () => {
  it("imports only from the published packages and writes real props", () => {
    const code = generateCode(sample, registry);
    expect(code).toContain('import "@atomscraft/css";');
    expect(code).toContain('import { AtomCraftProvider, Button, Heading, Stack } from "@atomscraft/react";');
    expect(code).toContain('mode="dark" theme="violet" density="compact" shape="pill" contrast="more"');
    expect(code).toContain('<Button variant="solid" tone="primary" loading>Save</Button>');
    expect(code).toContain('{"Say \\"hello\\" {world}"}');
    expect(code).not.toMatch(/from "(?!@atomscraft\/|react)/);
    expect(code).not.toContain("@atomcraft/");
  });

  it("can omit the provider and the css import", () => {
    const code = generateCode(sample, registry, { includeProvider: false, includeCssImport: false });
    expect(code).not.toContain("AtomCraftProvider");
    expect(code).not.toContain('import "@atomscraft/css"');
  });

  it("the install line names the scoped packages", () => {
    expect(INSTALL_COMMAND).toBe("npm install @atomscraft/react @atomscraft/css react react-dom");
  });
});

describe("parseCode round trip", () => {
  it("parses generated code back into the same composition for every component example", () => {
    const failures: string[] = [];
    for (const name of exampleNames) {
      const original = compositionFor(name);
      const parsed = parseCode(generateCode(original, registry), registry, original);
      if (!parsed.ok) failures.push(`${name}: ${parsed.error}`);
      else if (JSON.stringify(stripIds(parsed.composition.root)) !== JSON.stringify(stripIds(original.root))) {
        failures.push(`${name}: round trip changed the tree`);
      }
    }
    expect(failures).toEqual([]);
  });

  it("keeps the ids of unchanged nodes and reads the theme from the provider", () => {
    const edited = generateCode(sample, registry)
      .replace('tone="primary"', 'tone="danger"')
      .replace('theme="violet"', 'theme="teal"');
    const parsed = parseCode(edited, registry, sample);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.composition.theme.theme).toBe("teal");
    const button = (parsed.composition.root.children as CompositionNode[])[1] as CompositionNode;
    expect(button.id).toBe("n3");
    expect(button.props.tone).toBe("danger");
  });

  it("reports unparsable and invalid code without throwing", () => {
    const code = generateCode(sample, registry);
    const broken = parseCode(code.replace("</Stack>", ""), registry, sample);
    expect(broken.ok).toBe(false);
    const invalid = parseCode(code.replace('tone="primary"', 'tone="neon"'), registry, sample);
    expect(invalid).toEqual({ ok: false, error: expect.stringContaining("tone") });
    const unknown = parseCode(code.replace(/Button/g, "Buttton"), registry, sample);
    expect(unknown.ok).toBe(false);
    expect(parseCode("", registry).ok).toBe(false);
    expect(parseCode("const x = <div onClick={window.alert('x')} />", registry).ok).toBe(false);
  });
});

describe("share links and starter", () => {
  it("round-trips a composition through the encoded link", () => {
    expect(decodeComposition(encodeComposition(sample))).toEqual(sample);
    expect(decodeComposition("not-a-composition")).toBeUndefined();
  });

  it("builds a runnable starter with the correct dependencies and imports", () => {
    const files = buildStarterFiles(sample, registry, "tsx");
    const pkg = JSON.parse(files["package.json"] as string) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).sort()).toEqual([
      "@atomscraft/css",
      "@atomscraft/react",
      "react",
      "react-dom",
    ]);
    expect(files["src/main.tsx"]).toContain('import "@atomscraft/css";');
    expect(files["src/Composition.tsx"]).toContain('from "@atomscraft/react"');
    expect(Object.keys(buildStarterFiles(sample, registry, "jsx"))).toContain("src/main.jsx");
  });
});

describe("generated TypeScript compiles", () => {
  it("type-checks every component example plus the sample against the real package types", () => {
    const dir = join(process.cwd(), ".tmp-codegen");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const compositions: [string, Composition][] = [
      ["Sample", sample],
      ...exampleNames.map((n): [string, Composition] => [n, compositionFor(n)]),
    ];
    for (const [name, composition] of compositions) {
      expect(validateComposition(composition, registry).ok).toBe(true);
      writeFileSync(join(dir, `${name}.tsx`), generateCode(composition, registry, { componentName: `Example${name}` }));
    }
    writeFileSync(
      join(dir, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          target: "ES2023",
          module: "ESNext",
          moduleResolution: "Bundler",
          jsx: "react-jsx",
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          lib: ["ES2023", "DOM"],
          types: [],
          allowArbitraryExtensions: true,
        },
        include: ["*.tsx", "*.d.ts"],
      }),
    );
    writeFileSync(join(dir, "css.d.ts"), 'declare module "@atomscraft/css";\n');
    const result = spawnSync("npx", ["tsc", "-p", join(dir, "tsconfig.json")], { encoding: "utf8", shell: true });
    rmSync(dir, { recursive: true, force: true });
    expect(`${result.stdout}${result.stderr}`.trim()).toBe("");
    expect(result.status).toBe(0);
  }, 240_000);
});
