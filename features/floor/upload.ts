"use client";
import { failure, type Result, success } from "@/lib/errors";
import { pickupPhoto } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";

/** Uploads one photo. A file that already arrived counts as success, so retries are safe. */
export async function uploadPhoto(bucket: "item-photos" | "issue-photos", folder: string, photoId: string, file: File): Promise<Result> {
  const photo = await pickupPhoto(file);
  if (!photo) return failure("bad_image");
  const { error } = await createClient().storage.from(bucket)
    .upload(`${folder}/${photoId}.jpg`, photo, { contentType: "image/jpeg" });
  if (error && !/exists|duplicate/i.test(error.message)) return failure("upload_failed");
  return success(null);
}
