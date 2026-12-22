"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import type { ImportResult } from "@/app/api/import/route";
import { createItem, updateItem, type ItemInput } from "@/lib/actions/items";
import { describePhotos } from "@/lib/actions/stylist";
import { fileFromDataUrl, resizeImage, smallPhoto } from "@/lib/resizeImage";
import type { ActionResult } from "@/lib/result";
import { CATEGORIES, categoryLabel, COMMON_TYPES, isCategory } from "@/lib/types";
import { uploadPhoto } from "@/lib/uploadPhoto";
import { PhotoField, type PhotoChange } from "./PhotoField";
import { StylistIcon } from "./ui/icons";
import { button, chip, field } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

export type EditableItem = {
  id: string;
  name: string;
  category: string;
  subtype: string;
  color: string | null;
  notes: string | null;
  sourceUrl: string | null;
  imagePath: string | null;
};

const BLANK = { name: "", category: "", subtype: "", color: "", notes: "", sourceUrl: "" };

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** Add an item, or edit `item`. The photo goes straight from the browser to
 * Blob storage; the server action only receives its address. */
export function ItemForm({ item }: { item?: EditableItem }) {
  const [values, setValues] = useState(() =>
    item
      ? { ...BLANK, name: item.name, category: item.category, subtype: item.subtype, color: item.color ?? "", notes: item.notes ?? "", sourceUrl: item.sourceUrl ?? "" }
      : BLANK,
  );
  const [photo, setPhoto] = useState<PhotoChange>(null);
  const [imported, setImported] = useState<string>(); // preview of a photo from a shop
  const [round, setRound] = useState(0); // remounts the photo field after "add another"
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();
  const { save, saving } = useSave();

  const set = (change: Partial<typeof BLANK>) => {
    setValues((v) => ({ ...v, ...change }));
    setError(null);
  };

  const submit = (another: boolean) => {
    if (!values.name.trim()) return setError("Give the item a name.");
    if (!values.category) return setError("Choose a category.");
    if (!values.subtype.trim()) return setError("Say what type it is.");

    save(
      async (): Promise<ActionResult<{ id: string }>> => {
        const input: ItemInput = { ...values, removeImage: photo === "remove" };
        if (photo instanceof File) {
          try {
            input.imageUrl = await uploadPhoto(photo);
          } catch (err) {
            console.error(err);
            return { ok: false, error: "The photo didn't upload. Try again, or save without it." };
          }
        }
        return item ? updateItem(item.id, input) : createItem(input);
      },
      {
        onSuccess: ({ id }) => {
          if (another) {
            toast({ message: `Added ${values.name.trim()}`, link: { href: `/items/${id}`, label: "Match it" } });
            // Same category next: people add their tops, then their bottoms.
            setValues({ ...BLANK, category: values.category });
            setPhoto(null);
            setImported(undefined);
            setRound((r) => r + 1);
            window.scrollTo({ top: 0 });
          } else {
            toast({ message: item ? "Changes saved" : `Added ${values.name.trim()}` });
            router.push(`/items/${id}`);
          }
        },
      },
    );
  };

  /** Take suggested details without overwriting anything already typed. */
  const fill = (details: Partial<typeof BLANK>) =>
    set(Object.fromEntries(Object.entries(details).filter(([key, value]) => value && !values[key as keyof typeof BLANK].trim())));

  const [looking, startLooking] = useTransition();
  const fillFromPhoto = () =>
    startLooking(async () => {
      const small = photo instanceof File ? await smallPhoto(photo) : null;
      const result = small ? await describePhotos([small]).catch(() => null) : null;
      if (result?.ok) fill(result.data[0]);
      else setError(result?.error ?? "The stylist couldn't read that photo. Fill it in by hand.");
    });

  const types = isCategory(values.category) ? COMMON_TYPES[values.category] : [];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="flex flex-col gap-6"
    >
      {!item && (
        <LinkImport
          onImport={(details, picture) => {
            fill(details);
            if (picture) {
              setPhoto(picture.file);
              setImported(picture.preview);
              setRound((r) => r + 1);
            }
          }}
        />
      )}
      <div>
        <PhotoField key={round} current={item?.imagePath ?? null} preview={imported} onChange={setPhoto} />
        {photo instanceof File && (
          <div className="mt-2 flex justify-center">
            <button type="button" onClick={fillFromPhoto} disabled={looking} className={button("stylist", "sm")}>
              <StylistIcon className="size-4.5" /> {looking ? "Looking…" : "Fill in from the photo"}
            </button>
          </div>
        )}
      </div>

      <Field label="Name">
        <input value={values.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} placeholder="Blue Oxford shirt" className={field} />
      </Field>

      <fieldset>
        <legend className="mb-1.5 font-medium">Category</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={values.category === c} onClick={() => set({ category: c })} className={`${chip(values.category === c)} min-h-11 justify-center`}>
              {categoryLabel(c)}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <Field label="Type">
          <input value={values.subtype} onChange={(e) => set({ subtype: e.target.value })} maxLength={60} placeholder={types.length ? `${types[0]}, ${types[1]}…` : "jeans, hoodie, boots…"} className={field} />
        </Field>
        {types.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {types.map((t) => (
              <button key={t} type="button" aria-pressed={values.subtype === t} onClick={() => set({ subtype: t })} className={chip(values.subtype === t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <Field label="Color">
        <input value={values.color} onChange={(e) => set({ color: e.target.value })} maxLength={60} placeholder="light blue" className={field} />
      </Field>

      <Field label="Description" hint="Fabric, fit and pattern help the stylist suggest better matches.">
        <textarea value={values.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={1000} rows={3} placeholder="Heavyweight cotton, relaxed fit" className={`${field} resize-y`} />
      </Field>

      <Field label="Product link">
        <input type="url" inputMode="url" value={values.sourceUrl} onChange={(e) => set({ sourceUrl: e.target.value })} placeholder="https://store.com/product" className={field} />
      </Field>

      {error && (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="submit" disabled={saving} className={`${button()} sm:min-w-40`}>
          {saving ? "Saving…" : item ? "Save changes" : "Add item"}
        </button>
        {!item && (
          <button type="button" disabled={saving} onClick={() => submit(true)} className={button("soft")}>
            Add and start another
          </button>
        )}
      </div>
    </form>
  );
}

/** Other ways in: a shop's product page, or a whole batch of photos. */
function LinkImport({ onImport }: { onImport: (details: Partial<typeof BLANK>, picture: { file: File; preview: string } | null) => void }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reading, startReading] = useTransition();

  const read = () =>
    startReading(async () => {
      setError(null);
      const result = await fetch("/api/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) })
        .then((res) => res.json() as Promise<ImportResult>)
        .catch(() => null);
      if (!result?.ok) return setError(result?.error ?? "That page couldn't be reached. Check your connection.");
      const { product, sourceUrl, photo } = result;
      const picture = photo && { file: await resizeImage(await fileFromDataUrl(photo, "product")), preview: photo };
      onImport({ ...product, category: product.category ?? "", sourceUrl }, picture || null);
      setOpen(false);
      setLink("");
    });

  if (!open) {
    return (
      <div className="-mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(true)} className={button("soft", "sm")}>
          Start from a shop link
        </button>
        <Link href="/items/import" className={button("soft", "sm")}>
          Add several photos
        </Link>
      </div>
    );
  }
  return (
    <div className="-mt-2">
      <label className="block">
        <span className="mb-1.5 block font-medium">Shop link</span>
        <span className="flex gap-2">
          <input
            type="url"
            inputMode="url"
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // would submit the whole form
              if (link.trim() && !reading) read();
            }}
            placeholder="https://store.com/product"
            className={`${field} min-w-0`}
          />
          <button type="button" onClick={read} disabled={reading || !link.trim()} className={button("soft")}>
            {reading ? "Reading…" : "Fill in"}
          </button>
        </span>
      </label>
      <p role={error ? "alert" : undefined} className={`mt-1.5 text-sm ${error ? "font-medium text-danger" : "text-muted"}`}>
        {error ?? "Takes the name, photo and details from the product page."}
      </p>
    </div>
  );
}
