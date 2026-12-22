"use client";

import { useState, useTransition } from "react";
import { checkStylist, type StylistCheckResult } from "@/lib/actions/stylist";
import { button } from "./ui/styles";

/** Ask each connected AI service for one word, and say what came back. */
export function StylistCheck() {
  const [results, setResults] = useState<StylistCheckResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, startChecking] = useTransition();

  const check = () =>
    startChecking(async () => {
      setError(null);
      const result = await checkStylist().catch(() => null);
      if (result?.ok) setResults(result.data);
      else setError(result?.error ?? "Couldn't check. Look at your connection.");
    });

  return (
    <div className="border-t border-line py-2">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <span>Is it working?</span>
        <button type="button" onClick={check} disabled={checking} className={button("soft", "sm")}>
          {checking ? "Checking…" : "Check"}
        </button>
      </div>
      {error && <p role="alert" className="pb-1 text-sm font-medium text-danger">{error}</p>}
      <ul aria-live="polite" className="text-sm">
        {results?.map((r) => (
          <li key={r.name} className="flex justify-between gap-3 py-1">
            <span className="text-muted">{r.name}</span>
            <span className={r.problem ? "text-right font-medium text-danger" : "font-medium text-accent"}>{r.problem ?? "Working"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
