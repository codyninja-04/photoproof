import { NextResponse } from 'next/server';
import { getGalleryByToken, isUnlocked } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { isExpired } from '@/lib/format';

export const runtime = 'nodejs';

// Toggles a client's favourite on a photo. The client is identified only by a
// browser session id they generate locally, so favouriting needs no account.
export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  const { photoId, sessionId, favorited } = await request.json();
  if (!photoId || !sessionId) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
  }

  const gallery = await getGalleryByToken(params.token);
  if (!gallery) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (isExpired(gallery.expires_at)) {
    return NextResponse.json({ error: 'Gallery expired' }, { status: 410 });
  }
  if (!isUnlocked(gallery)) {
    return NextResponse.json({ error: 'Locked' }, { status: 401 });
  }

  const supabase = createServiceClient();

  // Guard against a favourite for a photo that is not in this gallery.
  const { data: photo } = await supabase
    .from('photos')
    .select('id, favorite_count')
    .eq('id', photoId)
    .eq('gallery_id', gallery.id)
    .maybeSingle();
  if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 });

  if (favorited) {
    await supabase
      .from('photo_favorites')
      .upsert(
        { photo_id: photoId, gallery_id: gallery.id, session_id: sessionId },
        { onConflict: 'photo_id,session_id', ignoreDuplicates: true }
      );
  } else {
    await supabase
      .from('photo_favorites')
      .delete()
      .eq('photo_id', photoId)
      .eq('session_id', sessionId);
  }

  // Recompute the count from the source of truth so it can never drift.
  const { count } = await supabase
    .from('photo_favorites')
    .select('id', { count: 'exact', head: true })
    .eq('photo_id', photoId);
  await supabase
    .from('photos')
    .update({ favorite_count: count ?? 0 })
    .eq('id', photoId);

  return NextResponse.json({ ok: true, favorite_count: count ?? 0 });
}
