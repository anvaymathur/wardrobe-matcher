// The color to draw an item in when it has no photo, from the words someone
// typed: "light blue", "Navy", "charcoal gray".

const FABRICS: Record<string, string> = {
  navy: "#2a3563", charcoal: "#454a57", denim: "#4a6a9b", indigo: "#38467c", burgundy: "#732b3f", maroon: "#732b3f", wine: "#732b3f",
  olive: "#767749", khaki: "#b5a67c", camel: "#bf925d", tan: "#c9a67a", beige: "#d8c6a5", stone: "#cbc0a9", cream: "#efe6cf", ivory: "#f1ead8",
  mustard: "#d3a02f", rust: "#b2572f", teal: "#2f7f80", turquoise: "#49b3b1", lavender: "#b7a6dc", lilac: "#c1ade0", coral: "#ee8069", salmon: "#ee9b88",
  silver: "#bcc1ca", gold: "#cda349", white: "#fafafa", black: "#26272d", gray: "#9398a3", grey: "#9398a3", brown: "#7c5237", blue: "#4b78bd",
  green: "#467b57", red: "#bf3a3a", pink: "#e79ab2", purple: "#7a559f", orange: "#e08a3c", yellow: "#ecc94b",
};

export function fabricColor(words: string | null | undefined): string | null {
  const text = words?.toLowerCase() ?? "";
  const name = Object.keys(FABRICS).find((n) => new RegExp(`\\b${n}\\b`).test(text));
  if (!name) return null;
  if (/\b(light|pale|baby|sky)\b/.test(text)) return `color-mix(in oklab, ${FABRICS[name]} 55%, white)`;
  if (/\b(dark|deep|forest)\b/.test(text)) return `color-mix(in oklab, ${FABRICS[name]} 70%, black)`;
  return FABRICS[name];
}
