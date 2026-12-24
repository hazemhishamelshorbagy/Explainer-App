export type TokenKind = "comment" | "string" | "keyword" | "number" | "plain";
export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS =
  "async|await|break|case|catch|class|const|def|else|export|false|finally|for|from|function|if|import|in|interface|let|new|None|not|null|return|throw|true|try|type|undefined|while";

const PATTERN = new RegExp(
  [
    String.raw`(?<comment>\/\/.*|#.*)`,
    String.raw`(?<string>"[^"]*"?|'[^']*'?|\x60[^\x60]*\x60?)`,
    String.raw`(?<keyword>\b(?:${KEYWORDS})\b)`,
    String.raw`(?<number>\b\d[\d_.]*\b)`,
  ].join("|"),
  "g",
);

/** Small highlighter for JS, TS and Python snippets. Works one line at a time. */
export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  let cursor = 0;
  for (const match of line.matchAll(PATTERN)) {
    if (match.index > cursor) tokens.push({ kind: "plain", text: line.slice(cursor, match.index) });
    const kind = (Object.entries(match.groups ?? {}).find(([, text]) => text !== undefined)?.[0] ??
      "plain") as TokenKind;
    tokens.push({ kind, text: match[0] });
    cursor = match.index + match[0].length;
  }
  if (cursor < line.length) tokens.push({ kind: "plain", text: line.slice(cursor) });
  return tokens;
}
