import { NextResponse } from 'next/server';
import { getGalleryByToken, isUnlocked } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { signDownload } from '@/lib/storage';
import { isExpired } from '@/lib/format';
import type { Photo } from '@/lib/types';

export const runtime = 'nodejs';

// Public single photo download. Authorised by the gallery token (plus the
// unlock cookie for protected galleries), never by a logged in user. Serves the
// original or the web preview depending on the gallery's setting, then bumps
// the download counter.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  const photoId = searchParams.get('photo');
  if (!token || !photoId) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
  }

  const gallery = await getGalleryByToken(token);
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
    .eq('id', photoId)
    .eq('gallery_id', gallery.id)
    .maybeSingle();

  const photo = data as Photo | null;
  if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 });

  const path = gallery.download_original ? photo.original_path : photo.preview_path;
  const url = await signDownload(path, photo.filename);
  if (!url) return NextResponse.json({ error: 'Could not sign URL' }, { status: 500 });

  await supabase
    .from('galleries')
    .update({ download_count: (gallery.download_count ?? 0) + 1 })
    .eq('id', gallery.id);

  return NextResponse.redirect(url);
}
