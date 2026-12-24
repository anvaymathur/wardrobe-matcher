"use client";

import type { ReactNode } from "react";
import { useOnline } from "./offline/useLocal";
import { StylistIcon } from "./ui/icons";

/** The one look for anything the AI stylist offers inside another page. */
export function StylistPanel({
  title,
  intro,
  action,
  error,
  children,
}: {
  title: string;
  intro?: string;
  action?: ReactNode;
  error?: string | null;
  children?: ReactNode;
}) {
  const online = useOnline();
  return (
    <section className="rounded-lg bg-raised p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <StylistIcon className="size-5" />
            {title}
          </h3>
          {(intro || !online) && <p className="mt-0.5 leading-snug text-muted">{online ? intro : "The stylist needs a connection."}</p>}
        </div>
        {online && action}
      </div>
      {error && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {error}
        </p>
      )}
      {/* Hidden rather than removed, so ideas already here come back too. */}
      <div hidden={!online} className="mt-4 empty:hidden">{children}</div>
    </section>
  );
}
