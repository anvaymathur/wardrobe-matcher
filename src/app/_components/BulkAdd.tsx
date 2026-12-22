"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createItem } from "@/lib/actions/items";
import { describePhotos } from "@/lib/actions/stylist";
import { resizeImage, smallPhoto } from "@/lib/resizeImage";
import { CATEGORIES, categoryLabel } from "@/lib/types";
import { uploadPhoto } from "@/lib/uploadPhoto";
import { CameraIcon, CloseIcon, StylistIcon } from "./ui/icons";
import { button, field, panel } from "./ui/styles";
import { useToast } from "./ui/Toast";

const MAX = 30;
const PER_REQUEST = 3; // photos the stylist looks at in one go

type Draft = {
  key: string;
  file: File;
  preview: string;
  name: string;
  category: string;
  subtype: string;
  color: string;
  notes: string;
  error?: string;
};

const ready = (d: Draft) => Boolean(d.name.trim() && d.category && d.subtype.trim());

/** Add many items at once: choose photos, name them (or have the stylist do
 * it), then save. Anything that fails stays in the list to try again. */
export function BulkAdd() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (key: string, change: Partial<Draft>) => setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...change } : d)));
  const drop = (key: string) => setDrafts((all) => all.filter((d) => d.key !== key));

  const choose = async (files: FileList | null) => {
    const images = [...(files ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, MAX - drafts.length);
    if (input.current) input.current.value = "";
    for (const [i, image] of images.entries()) {
      setBusy(`Reading photo ${i + 1} of ${images.length}`);
      const file = await resizeImage(image);
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      setDrafts((all) => [...all, { key: crypto.randomUUID(), file, preview, name: "", category: "", subtype: "", color: "", notes: "" }]);
    }
    setBusy(null);
  };

  const fillIn = async () => {
    setError(null);
    const blank = drafts.filter((d) => !ready(d));
    for (let i = 0; i < blank.length; i += PER_REQUEST) {
      setBusy(`Looking at ${Math.min(i + PER_REQUEST, blank.length)} of ${blank.length}`);
      const batch = blank.slice(i, i + PER_REQUEST);
      const small = await Promise.all(batch.map((d) => smallPhoto(d.file)));
      const readable = batch.filter((_, j) => small[j]);
      if (readable.length === 0) continue;
      const result = await describePhotos(small.filter((s) => s !== null)).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? "The stylist couldn't be reached. Check your connection.");
        break;
      }
      // Keep anything already typed.
      result.data.forEach((found, j) => {
        const d = readable[j];
        update(d.key, { name: d.name || found.name, category: d.category || found.category, subtype: d.subtype || found.subtype, color: found.color, notes: found.notes });
      });
    }
    setBusy(null);
  };

  const saveAll = async () => {
    setError(null);
    const todo = drafts.filter(ready);
    let saved = 0;
    for (const d of todo) {
      setBusy(`Saving ${saved + 1} of ${todo.length}`);
      try {
        const imageUrl = await uploadPhoto(d.file);
        const result = await createItem({ name: d.name, category: d.category, subtype: d.subtype, color: d.color, notes: d.notes, imageUrl });
        if (!result.ok) {
          update(d.key, { error: result.error });
          continue;
        }
        saved++;
        drop(d.key);
      } catch (err) {
        console.error(err);
        update(d.key, { error: "This one didn't upload. Try again." });
      }
    }
    setBusy(null);
    if (saved) toast({ message: `Added ${saved} ${saved === 1 ? "item" : "items"}` });
    if (saved && saved === drafts.length) router.push("/");
  };

  const readyCount = drafts.filter(ready).length;
  return (
    <div className="flex flex-col gap-5">
      <button type="button" onClick={() => input.current?.click()} disabled={busy !== null || drafts.length >= MAX} className={`flex flex-col items-center gap-1 rounded-3xl border-2 border-dashed border-line px-4 text-muted ${drafts.length ? "py-5" : "py-14"}`}>
        <CameraIcon className="size-8" />
        <span className="font-medium text-ink">{drafts.length ? "Choose more photos" : "Choose photos"}</span>
        <span className="text-sm">One item per photo, up to {MAX}</span>
      </button>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void choose(e.target.files)} />

      {drafts.length > readyCount && (
        <button type="button" onClick={() => void fillIn()} disabled={busy !== null} className={button("stylist")}>
          <StylistIcon /> Have the stylist fill these in
        </button>
      )}
      {error && (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {drafts.map((d, i) => (
          <li key={d.key} className={`${panel} flex gap-3 p-3`}>
            {/* A local preview: nothing for next/image to resize. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.preview} alt={d.name || `Photo ${i + 1}`} className="size-24 shrink-0 rounded-xl object-cover" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex gap-1">
                <input value={d.name} onChange={(e) => update(d.key, { name: e.target.value, error: undefined })} maxLength={120} placeholder="Name" aria-label={`Name of photo ${i + 1}`} className={`${field} min-w-0 !py-2`} />
                <button type="button" onClick={() => drop(d.key)} disabled={busy !== null} aria-label={`Remove photo ${i + 1}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised">
                  <CloseIcon className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={d.category} onChange={(e) => update(d.key, { category: e.target.value })} aria-label={`Category of photo ${i + 1}`} className={`${field} !px-2.5 !py-2`}>
                  <option value="">Category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {categoryLabel(c)}
                    </option>
                  ))}
                </select>
                <input value={d.subtype} onChange={(e) => update(d.key, { subtype: e.target.value })} maxLength={60} placeholder="Type" aria-label={`Type of photo ${i + 1}`} className={`${field} min-w-0 !py-2`} />
              </div>
              {d.error && <p className="text-sm font-medium text-danger">{d.error}</p>}
            </div>
          </li>
        ))}
      </ul>

      {(drafts.length > 0 || busy) && (
        <div className="sticky bottom-[calc(var(--spacing-tabbar)+0.75rem)] z-20 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-2 pl-4 shadow-lg sm:bottom-4">
          <p aria-live="polite" className="text-sm text-muted">
            {busy ?? (readyCount === drafts.length ? "All ready to save" : `${drafts.length - readyCount} still need a name, category and type`)}
          </p>
          <button type="button" onClick={() => void saveAll()} disabled={busy !== null || readyCount === 0} className={button()}>
            Save {readyCount || ""}
          </button>
        </div>
      )}
    </div>
  );
}
