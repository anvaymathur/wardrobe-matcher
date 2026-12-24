import { fabricColor } from "@/lib/fabric";

// Simple flat drawings, on a 100 by 100 square.
const SHAPES: Record<string, { body: string; lines: string }> = {
  TOP: {
    body: "M36 16 14 27l8 20 9-4v41h38V43l9 4 8-20-22-11c-3 6-8 9-14 9s-11-3-14-9Z",
    lines: "M31 43v-9M69 43v-9",
  },
  BOTTOM: {
    body: "M31 13h38l7 74H56l-6-46-6 46H24l7-74Z",
    lines: "M30 22h40M50 22v19",
  },
  OUTERWEAR: {
    body: "M36 13 14 25l5 57 12-1v6h38v-6l12 1 5-57-22-12-14 9-14-9Z",
    lines: "M50 22v65M36 13l5 19 9-10 9 10 5-19M31 81V41M69 81V41",
  },
  SHOES: {
    body: "M11 38c8 5 18 3 23-5l8 1c5 13 17 20 38 23 7 1 10 6 9 14H11V38Z",
    lines: "M11 63h78M41 45l7-4M47 52l7-5",
  },
};

/** An item without a photo, drawn by its type in the color they gave it. */
export function Garment({ category, color, className = "" }: { category: string; color?: string | null; className?: string }) {
  const { body, lines } = SHAPES[category] ?? SHAPES.TOP;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d={body} fill={fabricColor(color) ?? "var(--surface)"} stroke="#1b1f47" strokeOpacity={0.55} />
      <path d={lines} stroke="#1b1f47" strokeOpacity={0.4} />
    </svg>
  );
}
