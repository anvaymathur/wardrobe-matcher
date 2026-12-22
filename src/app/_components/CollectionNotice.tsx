"use client";

import { useRouter } from "next/navigation";
import { setCookie } from "@/lib/cookies";
import { button } from "./ui/styles";

/** Explains why some items are missing, with a way to show them all. */
export function CollectionNotice({ name }: { name: string }) {
  const router = useRouter();
  return (
    <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-raised py-1.5 pl-4 pr-1.5">
      <p className="min-w-0 truncate">
        Only items in <strong className="font-semibold">{name}</strong>
      </p>
      <button
        type="button"
        onClick={() => {
          setCookie("collection", "all");
          router.refresh();
        }}
        className={button("quiet", "sm")}
      >
        Show all
      </button>
    </div>
  );
}
