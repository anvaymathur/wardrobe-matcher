/** Send a photo straight from the browser to Blob storage. */
export async function uploadPhoto(photo: File, abortSignal?: AbortSignal): Promise<string> {
  // Fetched when it's first needed: it's big, and most visits add no photos.
  const { upload } = await import("@vercel/blob/client");
  const { url } = await upload(`items/${photo.name}`, photo, {
    access: "public",
    handleUploadUrl: "/api/blob/upload",
    contentType: photo.type,
    abortSignal,
  });
  return url;
}
