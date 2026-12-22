"use client";

import { useState, useTransition } from "react";
import { getLocal, leave as leavePhone } from "@/lib/offline/store";
import { ConfirmSheet } from "../ui/Sheet";
import { button } from "../ui/styles";
import { useToast } from "../ui/Toast";
import { useLocal } from "./useLocal";

/** Sign out, taking this person's things off the phone as they go. */
export function SignOutButton({ signOut }: { /** Left out when only the phone's copy is available. */ signOut?: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [leaving, startLeaving] = useTransition();
  const waiting = useLocal((l) => l.waiting);
  const toast = useToast();

  const leave = () =>
    startLeaving(async () => {
      if (!signOut || !getLocal().online || !navigator.onLine) return toast({ message: "Signing out needs a connection.", error: true });
      await leavePhone().catch((err) => console.warn("[offline]", err));
      await signOut();
    });

  return (
    <>
      <button type="button" disabled={leaving} onClick={() => (waiting ? setAsking(true) : leave())} className={button("soft", "sm")}>
        {leaving ? "Signing out…" : "Sign out"}
      </button>
      <ConfirmSheet open={asking} onClose={() => setAsking(false)} onConfirm={leave} pending={leaving} title="Sign out and lose changes?" confirmLabel="Sign out" keepLabel="Stay" pendingLabel="Signing out…">
        {waiting === 1 ? "1 change hasn't" : `${waiting} changes haven't`} been saved to your account yet. Connect first to keep {waiting === 1 ? "it" : "them"}.
      </ConfirmSheet>
    </>
  );
}
