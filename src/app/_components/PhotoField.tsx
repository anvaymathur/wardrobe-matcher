"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { resizeImage } from "@/lib/resizeImage";
import { CameraIcon } from "./ui/icons";
import { button } from "./ui/styles";

/** A new photo, "remove", or null to leave things as they are. */
export type PhotoChange = File | "remove" | null;

/** Pick, paste or drop a photo. */
export function PhotoField({ current, preview: given, onChange }: { current: string | null; /** A new photo the form already has, to show at first. */ preview?: string; onChange: (photo: PhotoChange) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const [preview, setPreview] = useState(given ?? current);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);

  const release = () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  };

  const use = async (file: File | null | undefined) => {
    if (!file?.type.startsWith("image/")) return;
    setReading(true);
    const photo = await resizeImage(file);
    setReading(false);
    release();
    objectUrl.current = URL.createObjectURL(photo);
    setPreview(objectUrl.current);
    onChange(photo);
  };

  const remove = () => {
    release();
    if (input.current) input.current.value = "";
    setPreview(null);
    onChange(current ? "remove" : null);
  };

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const image = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
    if (!image) return;
    e.preventDefault();
    void use(image);
  });
  useEffect(() => {
    const listener = (e: ClipboardEvent) => onPaste(e);
    window.addEventListener("paste", listener);
    return () => window.removeEventListener("paste", listener);
  }, []);
  useEffect(() => release, []);

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void use(e.dataTransfer.files[0]);
        }}
        className={`relative mx-auto grid aspect-square w-full max-w-64 place-items-center overflow-hidden rounded-lg transition ${
          preview ? "" : `border-2 border-dashed bg-raised ${dragging ? "border-ink" : "border-muted/50"}`
        }`}
      >
        {preview ? (
          // A local preview: nothing for next/image to resize.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="The item's photo" className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-4 text-muted">
            <CameraIcon className="mb-1 size-8" />
            <span className="text-lg font-semibold text-ink">{reading ? "Reading photo…" : "Add a photo"}</span>
            <span className="text-sm max-sm:hidden">or paste or drop one here</span>
          </span>
        )}
      </button>
      {preview && (
        <div className="mt-2 flex justify-center gap-1">
          <button type="button" onClick={() => input.current?.click()} className={button("quiet", "sm")}>
            {reading ? "Reading…" : "Change photo"}
          </button>
          <button type="button" onClick={remove} className={button("danger", "sm")}>
            Remove
          </button>
        </div>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void use(e.target.files?.[0])} />
    </div>
  );
}
