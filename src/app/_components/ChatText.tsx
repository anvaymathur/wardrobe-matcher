import type { ReactNode } from "react";

/** **bold**, and [label](address) shown as just its label. */
function inline(text: string): ReactNode[] {
  return text
    .replace(/\[([^\]\n]+)\]\(https?:\/\/[^\s)]+\)/g, "$1")
    .split(/(\*\*[^*\n]+\*\*)/)
    .map((chunk, i) => (chunk.startsWith("**") && chunk.endsWith("**") ? <strong key={i}>{chunk.slice(2, -2)}</strong> : chunk));
}

type Block = { kind: "p" | "ul" | "ol"; lines: string[] };

/** Paragraphs and lists from the stylist's plain-text reply. Built from React
 * elements, never raw HTML, so a reply can't add markup to the page. */
export function ChatText({ text }: { text: string }) {
  const blocks: Block[] = [];
  let fresh = true; // a blank line ends the block above it
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      fresh = true;
      continue;
    }
    const item = line.match(/^(?:[-*•]|(\d+)[.)])\s+(.*)$/);
    const kind = item ? (item[1] ? "ol" : "ul") : "p";
    if (fresh || blocks.at(-1)?.kind !== kind) blocks.push({ kind, lines: [] });
    fresh = false;
    blocks.at(-1)!.lines.push(item ? item[2] : line.replace(/^#{1,4}\s+/, ""));
  }

  return (
    <div className="max-w-prose space-y-2.5 leading-relaxed">
      {blocks.map(({ kind: Tag, lines }, i) =>
        Tag === "p" ? (
          <p key={i}>{inline(lines.join(" "))}</p>
        ) : (
          <Tag key={i} className={`space-y-1 pl-5 ${Tag === "ol" ? "list-decimal" : "list-disc"}`}>
            {lines.map((line, j) => (
              <li key={j}>{inline(line)}</li>
            ))}
          </Tag>
        ),
      )}
    </div>
  );
}
