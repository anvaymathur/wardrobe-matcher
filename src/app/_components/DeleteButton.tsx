"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteCollection } from "@/lib/actions/collections";
import { deleteItem } from "@/lib/actions/items";
import { deleteOutfit } from "@/lib/actions/outfits";
import { deleteChatThread } from "@/lib/actions/stylist";
import { TrashIcon } from "./ui/icons";
import { ConfirmSheet } from "./ui/Sheet";
import { button } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

const KINDS = {
  item: { run: deleteItem, warning: "It also comes off any outfits and planned days. This can't be undone." },
  outfit: { run: deleteOutfit, warning: "The items stay in your closet. This can't be undone." },
  collection: { run: deleteCollection, warning: "The items stay in your closet." },
  chat: { run: deleteChatThread, warning: "The whole conversation goes. This can't be undone." },
} as const;

/** Delete something after confirming, then go to `then` (or stay put). */
export function DeleteButton({ kind, id, name, then, iconOnly = false }: { kind: keyof typeof KINDS; id: string; name: string; then?: string; iconOnly?: boolean }) {
  const [asking, setAsking] = useState(false);
  const { save, saving } = useSave();
  const toast = useToast();
  const router = useRouter();
  const { run, warning } = KINDS[kind];

  return (
    <>
      <button type="button" onClick={() => setAsking(true)} aria-label={iconOnly ? `Delete ${name}` : undefined} className={iconOnly ? "grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger" : button("danger", "sm")}>
        <TrashIcon className="size-4.5" />
        {!iconOnly && "Delete"}
      </button>
      <ConfirmSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={`Delete ${name}?`}
        confirmLabel={`Delete ${kind}`}
        pending={saving}
        onConfirm={() =>
          save(() => run(id), {
            onSuccess: () => {
              setAsking(false);
              toast({ message: `Deleted ${name}` });
              if (then) router.replace(then);
              else router.refresh();
            },
          })
        }
      >
        {warning}
      </ConfirmSheet>
    </>
  );
}
