// Class recipes shared by buttons, links and fields.

const BUTTON = {
  primary: "bg-ink text-bg hover:opacity-85",
  soft: "bg-raised text-ink hover:bg-line",
  /** For use on a raised panel, and anything the stylist does. */
  line: "border border-ink/35 text-ink hover:border-ink",
  quiet: "text-muted hover:bg-raised hover:text-ink",
  danger: "text-danger hover:bg-danger/10",
} as const;

const SIZE = {
  md: "min-h-12 px-5",
  sm: "min-h-10 px-4 text-[0.9375rem]",
} as const;

export function button(variant: keyof typeof BUTTON = "primary", size: keyof typeof SIZE = "md") {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition disabled:opacity-50 ${SIZE[size]} ${BUTTON[variant]}`;
}

/** A round button with just an icon in it. */
export const iconButton = "grid size-11 shrink-0 place-items-center rounded-full text-ink transition hover:bg-raised disabled:opacity-50";

export function chip(active: boolean) {
  return `inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[0.9375rem] font-medium transition ${
    active ? "bg-ink text-bg" : "bg-raised text-ink hover:bg-line"
  }`;
}

export const field =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-ink outline-none placeholder:text-muted/75 focus:border-ink";

export const textLink = "font-semibold underline decoration-1 underline-offset-4 hover:decoration-2";

/** Something that floats above the page: over the tab bar on phones. */
export const floating = "bottom-[calc(var(--spacing-tabbar)+0.75rem)] rounded-2xl border border-line bg-surface shadow-[0_6px_24px_rgb(12_14_34/0.18)] sm:bottom-5";
