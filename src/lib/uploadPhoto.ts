import { upload } from "@vercel/blob/client";

/** Send a photo straight from the browser to Blob storage. */
export async function uploadPhoto(photo: File, abortSignal?: AbortSignal): Promise<string> {
  const { url } = await upload(`items/${photo.name}`, photo, {
    access: "public",
    handleUploadUrl: "/api/blob/upload",
    contentType: photo.type,
    abortSignal,
  });
  return url;
}
