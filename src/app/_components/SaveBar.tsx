import type { ReactNode } from "react";
import type { ItemSummary } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";
import { button, floating } from "./ui/styles";

/** Stays above the tab bar while you pick, showing the outfit so far. */
export function SaveBar({ items, empty, label, saving, onSave, disabled = false }: { items: ItemSummary[]; empty: ReactNode; label: string; saving: boolean; onSave: () => void; disabled?: boolean }) {
  const shown = items.slice(0, 4);
  return (
    <div className={`sticky z-20 flex items-center gap-3 p-2 pl-3 ${floating}`}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {items.length === 0 && <span className="leading-snug text-muted">{empty}</span>}
        {shown.map((item) => (
          <ItemPhoto key={item.id} item={item} tiny sizes="96px" className="aspect-[4/5] h-12 shrink-0 rounded" />
        ))}
        {items.length > shown.length && <span className="font-medium text-muted">+{items.length - shown.length}</span>}
      </div>
      <button type="button" onClick={onSave} disabled={saving || disabled} className={button()}>
        {saving ? "Saving…" : label}
      </button>
    </div>
  );
}
