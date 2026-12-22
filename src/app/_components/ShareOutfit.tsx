"use client";

import { useState } from "react";
import { useOnline } from "./offline/useLocal";
import { ShareIcon } from "./ui/icons";
import { button } from "./ui/styles";
import { useToast } from "./ui/Toast";

/** Share a picture of the outfit, or save it where sharing isn't supported. */
export function ShareOutfit({ id, name }: { id: string; name: string }) {
  const [making, setMaking] = useState(false);
  const toast = useToast();

  const online = useOnline();

  const share = async () => {
    if (!online) return toast({ message: "Sharing a picture needs a connection.", error: true });
    setMaking(true);
    try {
      const res = await fetch(`/api/outfits/${id}/picture`);
      if (!res.ok) throw new Error(await res.text());
      const file = new File([await res.blob()], `${name.replace(/[^\w -]/g, "").trim() || "outfit"}.png`, { type: "image/png" });
      // iPhones refuse to share if making the picture took too long; save it then.
      const shared =
        navigator.canShare?.({ files: [file] }) &&
        (await navigator.share({ files: [file], title: name }).then(
          () => true,
          (err: Error) => {
            if (err.name === "NotAllowedError") return false;
            throw err;
          },
        ));
      if (!shared) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
        toast({ message: "Picture saved to your downloads" });
      }
    } catch (err) {
      // Closing the share sheet counts as an error too; that one's fine.
      if (!(err instanceof Error && err.name === "AbortError")) {
        console.error(err);
        toast({ message: "The picture couldn't be made. Try again.", error: true });
      }
    } finally {
      setMaking(false);
    }
  };

  return (
    <button type="button" onClick={share} disabled={making} className={button("quiet", "sm")}>
      <ShareIcon className="size-4.5" /> {making ? "Making picture…" : "Share"}
    </button>
  );
}
