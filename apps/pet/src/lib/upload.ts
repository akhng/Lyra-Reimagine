"use client";
import { createSupabaseBrowserClient } from "@lyra/platform/supabase/browser";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const PHOTO_ACCEPT = Object.keys(EXT).join(",");
export const MAX_PHOTO_MB = 8;

/** Why a file can't be uploaded ("type" or "size"), or null when it's fine. */
export function photoIssue(file: File): "type" | "size" | null {
  if (!EXT[file.type]) return "type";
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) return "size";
  return null;
}

/** The same check as English text, for salon screens that aren't translated yet. */
export function photoProblem(file: File): string | null {
  const issue = photoIssue(file);
  if (issue === "type") return `${file.name}: use a JPEG, PNG or WebP photo.`;
  if (issue === "size") return `${file.name}: photos must be ${MAX_PHOTO_MB} MB or smaller.`;
  return null;
}

/**
 * Uploads straight from the browser to the private media bucket (avoids the
 * server body-size limit). Storage RLS only accepts paths under a business
 * the user belongs to. Returns the stored path, or null on failure.
 */
export async function uploadPhoto(folder: string, file: File, bucket: "media" | "owner-media" = "media"): Promise<string | null> {
  const path = `${folder}/${crypto.randomUUID()}.${EXT[file.type] ?? "jpg"}`;
  const { error } = await createSupabaseBrowserClient().storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  return error ? null : path;
}
