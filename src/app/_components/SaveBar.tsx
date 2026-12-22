import type { ReactNode } from "react";
import type { ItemSummary } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";
import { button } from "./ui/styles";

/** Stays above the tab bar while you pick, showing the outfit so far. */
export function SaveBar({ items, empty, label, saving, onSave, disabled = false }: { items: ItemSummary[]; empty: ReactNode; label: string; saving: boolean; onSave: () => void; disabled?: boolean }) {
  const shown = items.slice(0, 4);
  return (
    <div className="sticky bottom-[calc(var(--spacing-tabbar)+0.75rem)] z-20 flex items-center gap-3 rounded-2xl border border-line bg-surface p-2 pl-3 shadow-lg sm:bottom-4">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {items.length === 0 && <span className="text-sm leading-snug text-muted">{empty}</span>}
        {shown.map((item) => (
          <ItemPhoto key={item.id} item={item} tiny sizes="96px" className="size-10 shrink-0 rounded-lg" />
        ))}
        {items.length > shown.length && <span className="text-sm text-muted">+{items.length - shown.length}</span>}
      </div>
      <button type="button" onClick={onSave} disabled={saving || disabled} className={button()}>
        {saving ? "Saving…" : label}
      </button>
    </div>
  );
}
