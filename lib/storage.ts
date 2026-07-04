import { createServiceClient } from './supabase/service';
import { PHOTO_BUCKET, SIGNED_URL_TTL_SECONDS } from './constants';

// The photos bucket is private, so every image the browser shows comes through
// a short lived signed URL. Signing in a batch keeps the public gallery to a
// single storage round trip instead of one per photo.

export async function signPath(path: string): Promise<string | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error || !data) return null;
  return data.signedUrl;
}

export async function signPaths(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = createServiceClient();
  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

  const map: Record<string, string> = {};
  if (error || !data) return map;
  for (const item of data) {
    if (item.signedUrl && item.path) {
      map[item.path] = item.signedUrl;
    }
  }
  return map;
}

// A signed URL that forces a download with the original filename rather than
// opening the image in the browser tab.
export async function signDownload(
  path: string,
  filename: string
): Promise<string | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS, { download: filename });
  if (error || !data) return null;
  return data.signedUrl;
}
