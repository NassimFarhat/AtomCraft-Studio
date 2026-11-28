/**
 * Code -> composition: the reverse of `generateCode`, for the editable code view.
 *
 * It understands the JSX subset the generator writes (elements, string, number,
 * boolean, array, object and `new Date(...)` attributes, text children). It never
 * evaluates user code. Functions are recognised and skipped. Anything else is a
 * reported error, never an exception.
 */
import {
  COMPOSITION_SCHEMA,
  DEFAULT_THEME,
  createIdFactory,
  formatIssues,
  isNode,
  validateComposition,
} from "@atomcraft-studio/shared";
import type {
  Composition,
  CompositionChild,
  CompositionNode,
  CompositionTheme,
  PropValue,
  Registry,
} from "@atomcraft-studio/shared";

export type ParseResult =
  { ok: true; composition: Composition } | { ok: false; error: string; line?: number; column?: number };

class ParseError extends Error {
  readonly index: number;
  constructor(message: string, index: number) {
    super(message);
    this.index = index;
  }
}

/** Marks an attribute value that was a function; it is dropped from the composition. */
const FUNCTION = Symbol("function");
type Value = PropValue | typeof FUNCTION;

interface ElementAst {
  tag: string;
  index: number;
  attributes: { name: string; value: Value; index: number }[];
  children: (ElementAst | string)[];
}

class Parser {
  private i = 0;
  private readonly src: string;
  constructor(src: string) {
    this.src = src;
  }

  fail(message: string, at = this.i): never {
    throw new ParseError(message, at);
  }

  private peek(offset = 0): string {
    return this.src[this.i + offset] ?? "";
  }

  private startsWith(text: string): boolean {
    return this.src.startsWith(text, this.i);
  }

  private skipSpace(): void {
    while (/\s/.test(this.peek())) this.i++;
  }

  private expect(text: string): void {
    if (!this.startsWith(text)) this.fail(`Expected "${text}"`);
    this.i += text.length;
  }

  private identifier(pattern = /[\w$.-]/): string {
    const start = this.i;
    while (this.i < this.src.length && pattern.test(this.peek())) this.i++;
    if (start === this.i) this.fail("Expected a name");
    return this.src.slice(start, this.i);
  }

  /** Finds the JSX returned by the component, or the first element when the source is only JSX. */
  parseRoot(): ElementAst {
    const match = /return\s*\(?\s*</.exec(this.src);
    const start = match ? match.index + match[0].length - 1 : this.src.indexOf("<");
    if (start < 0) this.fail("No JSX element found. Write a return ( <Component /> ) block.", 0);
    this.i = start;
    const element = this.element();
    return element;
  }

  private element(): ElementAst {
    const index = this.i;
    this.expect("<");
    const tag = this.identifier();
    const attributes: ElementAst["attributes"] = [];
    for (;;) {
      this.skipSpace();
      if (this.startsWith("/>")) {
        this.i += 2;
        return { tag, index, attributes, children: [] };
      }
      if (this.peek() === ">") {
        this.i++;
        break;
      }
      if (!this.peek()) this.fail(`<${tag}> is not closed`, index);
      const attrIndex = this.i;
      const name = this.identifier(/[\w$:-]/);
      this.skipSpace();
      let value: Value = true;
      if (this.peek() === "=") {
        this.i++;
        this.skipSpace();
        value = this.attributeValue();
      }
      attributes.push({ name, value, index: attrIndex });
    }
    const children = this.children(tag);
    return { tag, index, attributes, children };
  }

  private attributeValue(): Value {
    const quote = this.peek();
    if (quote === '"' || quote === "'") return this.string();
    if (quote === "{") {
      this.i++;
      this.skipSpace();
      const value = this.expression();
      this.skipSpace();
      this.expect("}");
      return value;
    }
    return this.fail("Attribute values must be quoted text or {expressions}");
  }

  private children(tag: string): (ElementAst | string)[] {
    const result: (ElementAst | string)[] = [];
    let text = "";
    const flush = () => {
      // JSX whitespace rules: multi-line text is trimmed per line and joined with single spaces.
      const cleaned = text.includes("\n")
        ? text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
            .join(" ")
        : text;
      if (cleaned.trim().length > 0) result.push(cleaned);
      text = "";
    };
    for (;;) {
      const ch = this.peek();
      if (!ch) this.fail(`<${tag}> is not closed`);
      if (this.startsWith("</")) {
        flush();
        this.i += 2;
        const closing = this.identifier();
        if (closing !== tag) this.fail(`Expected </${tag}> but found </${closing}>`);
        this.skipSpace();
        this.expect(">");
        return result;
      }
      if (ch === "<") {
        flush();
        result.push(this.element());
      } else if (ch === "{") {
        flush();
        this.i++;
        this.skipSpace();
        if (this.startsWith("/*")) {
          const end = this.src.indexOf("*/", this.i);
          if (end < 0) this.fail("Unterminated comment");
          this.i = end + 2;
          this.skipSpace();
          this.expect("}");
          continue;
        }
        const value = this.expression();
        this.skipSpace();
        this.expect("}");
        if (typeof value === "string" || typeof value === "number") result.push(String(value));
        else this.fail("Only text can be written between braces");
      } else {
        text += ch;
        this.i++;
      }
    }
  }

  private string(): string {
    const quote = this.peek();
    const start = this.i;
    this.i++;
    let out = "";
    while (this.i < this.src.length && this.peek() !== quote) {
      if (this.peek() === "\\") {
        const next = this.src[this.i + 1] ?? "";
        const map: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "0": "\0" };
        if (next === "u") {
          out += String.fromCharCode(parseInt(this.src.slice(this.i + 2, this.i + 6), 16));
          this.i += 6;
          continue;
        }
        out += map[next] ?? next;
        this.i += 2;
        continue;
      }
      out += this.peek();
      this.i++;
    }
    if (this.peek() !== quote) this.fail("Unterminated string", start);
    this.i++;
    return out;
  }

  private expression(): Value {
    this.skipSpace();
    const ch = this.peek();
    if (ch === '"' || ch === "'") return this.string();
    if (ch === "[") return this.array();
    if (ch === "{") return this.object();
    if (ch === "`") return this.skipTemplate();
    if (/[-\d.]/.test(ch)) return this.number();
    if (this.startsWith("new Date(")) return this.date();
    if (this.startsWith("true") && !/[\w$]/.test(this.peek(4))) return ((this.i += 4), true);
    if (this.startsWith("false") && !/[\w$]/.test(this.peek(5))) return ((this.i += 5), false);
    if (this.startsWith("null") && !/[\w$]/.test(this.peek(4))) return ((this.i += 4), null);
    if (this.looksLikeFunction()) return this.skipFunction();
    return this.fail("Unsupported expression. Use text, numbers, booleans, arrays, objects or new Date(...)");
  }

  private number(): number {
    const match = /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(this.src.slice(this.i));
    if (!match) this.fail("Invalid number");
    this.i += match[0].length;
    return Number(match[0]);
  }

  private date(): string {
    this.expect("new Date(");
    this.skipSpace();
    const value = this.string();
    this.skipSpace();
    this.expect(")");
    if (Number.isNaN(Date.parse(value))) this.fail(`"${value}" is not a valid date`);
    return value;
  }

  private array(): PropValue[] {
    this.expect("[");
    const items: PropValue[] = [];
    for (;;) {
      this.skipSpace();
      if (this.peek() === "]") break;
      const value = this.expression();
      if (value !== FUNCTION) items.push(value);
      this.skipSpace();
      if (this.peek() === ",") this.i++;
      else if (this.peek() !== "]") this.fail("Expected , or ]");
    }
    this.expect("]");
    return items;
  }

  private object(): { [key: string]: PropValue } {
    this.expect("{");
    const result: { [key: string]: PropValue } = {};
    for (;;) {
      this.skipSpace();
      if (this.peek() === "}") break;
      const quote = this.peek();
      const key = quote === '"' || quote === "'" ? this.string() : this.identifier(/[\w$]/);
      this.skipSpace();
      this.expect(":");
      const value = this.expression();
      if (value !== FUNCTION) result[key] = value;
      this.skipSpace();
      if (this.peek() === ",") this.i++;
      else if (this.peek() !== "}") this.fail("Expected , or }");
    }
    this.expect("}");
    return result;
  }

  private skipTemplate(): Value {
    this.fail("Template literals are not supported here. Use a quoted string");
  }

  private looksLikeFunction(): boolean {
    const rest = this.src.slice(this.i);
    return /^(async\s+)?(function\b|\([^)]*\)\s*(:[^=]+)?=>|[\w$]+\s*=>)/.test(rest);
  }

  /** Skips a function expression by balancing brackets; its value is not evaluated. */
  private skipFunction(): typeof FUNCTION {
    let depth = 0;
    let sawArrow = false;
    for (; this.i < this.src.length; this.i++) {
      const ch = this.peek();
      if (ch === '"' || ch === "'" || ch === "`") {
        this.string();
        this.i--;
        continue;
      }
      if (this.startsWith("=>")) sawArrow = true;
      if ("([{".includes(ch)) depth++;
      else if (")]}".includes(ch)) {
        if (depth === 0) break;
        depth--;
        if (depth === 0 && ch === "}" && sawArrow) {
          this.i++;
          break;
        }
      } else if (ch === "," && depth === 0) break;
    }
    return FUNCTION;
  }
}

/* ------------------------------------------------------------ AST -> tree */

function toNode(element: ElementAst, nextId: () => string, registry: Registry): CompositionNode {
  const props: Record<string, PropValue> = {};
  for (const { name, value } of element.attributes) {
    if (value === FUNCTION) continue;
    props[name] = value;
  }
  const children: CompositionChild[] = element.children.map((child) =>
    typeof child === "string" ? child : toNode(child, nextId, registry),
  );
  const node: CompositionNode = { id: nextId(), component: element.tag, props };
  if (children.length) node.children = children;
  return node;
}

/** Keeps the ids of nodes that did not move, so selection survives an edit. */
function reuseIds(previous: CompositionNode | undefined, next: CompositionNode): CompositionNode {
  const children = next.children?.map((child, index) => {
    if (!isNode(child)) return child;
    const before = previous?.children?.[index];
    return reuseIds(before && isNode(before) && before.component === child.component ? before : undefined, child);
  });
  const id = previous && previous.component === next.component ? previous.id : next.id;
  return { ...next, id, ...(children ? { children } : {}) };
}

const THEME_KEYS: (keyof CompositionTheme)[] = ["mode", "theme", "density", "shape", "contrast"];

export function parseCode(source: string, registry: Registry, previous?: Composition): ParseResult {
  const location = (index: number) => {
    const before = source.slice(0, index);
    const line = before.split("\n").length;
    return { line, column: index - before.lastIndexOf("\n") };
  };
  try {
    const ast = new Parser(source).parseRoot();
    const theme: CompositionTheme = { ...(previous?.theme ?? DEFAULT_THEME) };
    let rootElement = ast;
    if (ast.tag === "AtomCraftProvider") {
      for (const { name, value } of ast.attributes) {
        if ((THEME_KEYS as string[]).includes(name) && typeof value === "string") {
          (theme as unknown as Record<string, string>)[name] = value;
        }
      }
      const elements = ast.children.filter((c): c is ElementAst => typeof c !== "string");
      if (elements.length !== 1 || ast.children.length !== 1) {
        return { ok: false, error: "Put exactly one root element inside AtomCraftProvider (for example a Stack)." };
      }
      rootElement = elements[0] as ElementAst;
    }
    const nextId = createIdFactory();
    const root = reuseIds(previous?.root, toNode(rootElement, nextId, registry));
    const composition: Composition = {
      schema: COMPOSITION_SCHEMA,
      package: registry.package,
      theme,
      root,
    };
    const result = validateComposition(composition, registry);
    if (!result.ok) {
      return { ok: false, error: formatIssues(result.issues.slice(0, 4)) };
    }
    return { ok: true, composition };
  } catch (error) {
    if (error instanceof ParseError) return { ok: false, error: error.message, ...location(error.index) };
    return { ok: false, error: "The code could not be read." };
  }
}
