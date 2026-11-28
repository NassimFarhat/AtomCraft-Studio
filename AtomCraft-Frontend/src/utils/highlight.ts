/**
 * A small syntax highlighter for the code the Studio shows: TSX, JSX and JSON.
 * It returns tokens (never HTML), so React escapes everything it renders.
 */
export type TokenType = "comment" | "string" | "key" | "keyword" | "tag" | "attr" | "number" | "punct" | "plain";

export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = "import|from|export|default|function|return|const|let|new|true|false|null|undefined|as|type";

const PATTERN = new RegExp(
  [
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/)`, // 1 comment
    String.raw`("(?:\\.|[^"\\\n])*"(?=\s*:))`, // 2 JSON key
    String.raw`("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\`(?:\\.|[^\`\\])*\`)`, // 3 string
    String.raw`(<\/?)([A-Za-z][\w.]*)`, // 4 bracket, 5 tag name
    String.raw`\b(${KEYWORDS})\b`, // 6 keyword
    String.raw`([A-Za-z_$][\w$-]*)(?==)`, // 7 attribute name
    String.raw`(\b\d+(?:\.\d+)?\b)`, // 8 number
    String.raw`([{}()[\]<>/=;,:])`, // 9 punctuation
  ].join("|"),
  "g",
);

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  const push = (type: TokenType, text: string) => {
    if (text) tokens.push({ type, text });
  };
  for (const match of source.matchAll(PATTERN)) {
    push("plain", source.slice(last, match.index));
    const [whole, comment, key, string, bracket, tag, keyword, attr, number, punct] = match;
    if (comment) push("comment", comment);
    else if (key) push("key", key);
    else if (string) push("string", string);
    else if (bracket !== undefined && tag) {
      push("punct", bracket);
      push("tag", tag);
    } else if (keyword) push("keyword", keyword);
    else if (attr) push("attr", attr);
    else if (number) push("number", number);
    else if (punct) push("punct", punct);
    else push("plain", whole);
    last = (match.index ?? 0) + whole.length;
  }
  push("plain", source.slice(last));
  return tokens;
}
