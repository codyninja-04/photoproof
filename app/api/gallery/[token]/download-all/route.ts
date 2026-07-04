import { NextResponse } from 'next/server';
import JSZip from 'jszip';
import { getGalleryByToken, isUnlocked } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { signPaths } from '@/lib/storage';
import { isExpired } from '@/lib/format';
import type { Photo } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

// Zips every photo in a gallery and streams it back as one download. Uses the
// web preview or the original per the gallery's setting. Heavy for very large
// galleries, but simple and account free for the client.
export async function GET(
  _request: Request,
  { params }: { params: { token: string } }
) {
  const gallery = await getGalleryByToken(params.token);
  if (!gallery) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (isExpired(gallery.expires_at)) {
    return NextResponse.json({ error: 'Gallery expired' }, { status: 410 });
  }
  if (!gallery.download_enabled) {
    return NextResponse.json({ error: 'Downloads disabled' }, { status: 403 });
  }
  if (!isUnlocked(gallery)) {
    return NextResponse.json({ error: 'Locked' }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data } = await supabase
    .from('photos')
    .select('*')
    .eq('gallery_id', gallery.id)
    .order('sort_order', { ascending: true });

  const photos = (data ?? []) as Photo[];
  if (photos.length === 0) {
    return NextResponse.json({ error: 'No photos' }, { status: 404 });
  }

  const useOriginal = gallery.download_original;
  const paths = photos.map((p) => (useOriginal ? p.original_path : p.preview_path));
  const signed = await signPaths(paths);

  const zip = new JSZip();
  let index = 1;
  for (const photo of photos) {
    const path = useOriginal ? photo.original_path : photo.preview_path;
    const url = signed[path];
    if (!url) continue;
    const res = await fetch(url);
    if (!res.ok) continue;
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Prefix with a running number so downloaded files keep the gallery order.
    const name = `${String(index).padStart(3, '0')}-${photo.filename.replace(/[^\w.\- ]/g, '')}`;
    zip.file(name, bytes);
    index += 1;
  }

  const content = await zip.generateAsync({ type: 'arraybuffer' });

  await supabase
    .from('galleries')
    .update({ download_count: (gallery.download_count ?? 0) + 1 })
    .eq('id', gallery.id);

  const safeTitle = gallery.title.replace(/[^\w.\- ]/g, '').trim() || 'gallery';
  return new NextResponse(content, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${safeTitle}.zip"`,
    },
  });
}
