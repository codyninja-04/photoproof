import { NextResponse } from 'next/server';
import { getGalleryByToken, isUnlocked } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { isExpired } from '@/lib/format';

export const runtime = 'nodejs';

// Records a client's comment on a photo. No account, just a name and a note.
export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  const { photoId, authorName, comment } = await request.json();
  if (!photoId || !authorName?.trim() || !comment?.trim()) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
  }

  const gallery = await getGalleryByToken(params.token);
  if (!gallery) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (isExpired(gallery.expires_at)) {
    return NextResponse.json({ error: 'Gallery expired' }, { status: 410 });
  }
  if (!gallery.comments_enabled) {
    return NextResponse.json({ error: 'Comments disabled' }, { status: 403 });
  }
  if (!isUnlocked(gallery)) {
    return NextResponse.json({ error: 'Locked' }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data: photo } = await supabase
    .from('photos')
    .select('id')
    .eq('id', photoId)
    .eq('gallery_id', gallery.id)
    .maybeSingle();
  if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 });

  const { data, error } = await supabase
    .from('photo_comments')
    .insert({
      photo_id: photoId,
      gallery_id: gallery.id,
      author_name: String(authorName).trim().slice(0, 80),
      comment: String(comment).trim().slice(0, 1000),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  return NextResponse.json({ ok: true, comment: data });
}
