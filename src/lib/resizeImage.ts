const MAX_SIDE = 1600;

/**
 * Shrink a photo in the browser before uploading. Phone photos are several MB;
 * this also bakes in the rotation and turns iPhone HEIC into JPEG. If the
 * browser can't read the format, the original is used.
 */
export async function resizeImage(file: File, maxSide = MAX_SIDE): Promise<File> {
  if (file.type === "image/gif" && maxSide === MAX_SIDE) return file; // would lose its animation
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no transparency; cut-out product shots would turn black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob || (blob.size >= file.size && file.type === "image/jpeg")) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** A small copy as a data: address, for the stylist to look at. Enough to tell
 * what something is, at a fraction of the size. Null if it can't be read. */
export async function smallPhoto(file: File): Promise<string | null> {
  const small = await resizeImage(file, 640);
  if (small.type !== "image/jpeg") return null;
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => done(null);
    reader.readAsDataURL(small);
  });
}

/** Turn a data: address back into a file. */
export async function fileFromDataUrl(dataUrl: string, name: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], `${name}.${blob.type.split("/")[1] ?? "jpg"}`, { type: blob.type });
}
