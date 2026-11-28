import { describe, expect, it } from "vitest";
import { tokenize } from "@/utils/highlight";

describe("tokenize", () => {
  it("colours JSX tags, attributes, strings and keywords without losing text", () => {
    const source = 'import { Button } from "@atomscraft/react";\n<Button tone="primary" size={2}>Save</Button>';
    const tokens = tokenize(source);
    expect(tokens.map((t) => t.text).join("")).toBe(source);
    expect(tokens).toEqual(
      expect.arrayContaining([
        { type: "keyword", text: "import" },
        { type: "tag", text: "Button" },
        { type: "attr", text: "tone" },
        { type: "string", text: '"primary"' },
        { type: "number", text: "2" },
      ]),
    );
  });

  it("tells JSON keys from string values", () => {
    const tokens = tokenize('{ "mode": "dark" }');
    expect(tokens).toContainEqual({ type: "key", text: '"mode"' });
    expect(tokens).toContainEqual({ type: "string", text: '"dark"' });
  });
});
