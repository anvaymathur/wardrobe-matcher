"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { createItem, updateItem, type ItemInput } from "@/lib/actions/items";
import type { ActionResult } from "@/lib/result";
import { CATEGORIES, categoryLabel, COMMON_TYPES, isCategory } from "@/lib/types";
import { PhotoField, type PhotoChange } from "./PhotoField";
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
            const { url } = await upload(`items/${photo.name}`, photo, {
              access: "public",
              handleUploadUrl: "/api/blob/upload",
              contentType: photo.type,
            });
            input.imageUrl = url;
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

  const types = isCategory(values.category) ? COMMON_TYPES[values.category] : [];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="flex flex-col gap-6"
    >
      <PhotoField key={round} current={item?.imagePath ?? null} onChange={setPhoto} />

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
