// Class recipes shared by buttons, links and fields.

const BUTTON = {
  primary: "bg-accent text-accent-ink hover:opacity-90",
  stylist: "bg-stitch text-stitch-ink hover:opacity-90",
  soft: "bg-raised text-ink hover:bg-line",
  quiet: "text-muted hover:bg-raised hover:text-ink",
  danger: "text-danger hover:bg-danger/10",
} as const;

const SIZE = {
  md: "min-h-11 px-4 text-[0.9375rem]",
  sm: "min-h-9 px-3 text-sm",
} as const;

export function button(variant: keyof typeof BUTTON = "primary", size: keyof typeof SIZE = "md") {
  return `inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl font-medium transition disabled:opacity-50 ${SIZE[size]} ${BUTTON[variant]}`;
}

export function chip(active: boolean) {
  return `inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition ${
    active ? "bg-accent text-accent-ink" : "bg-raised text-ink hover:bg-line"
  }`;
}

export const field =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink outline-none placeholder:text-muted/70 focus:border-accent";

export const panel = "rounded-2xl border border-line bg-surface";
