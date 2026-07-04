import { NextResponse } from 'next/server';
import { getGalleryByToken } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { isExpired } from '@/lib/format';

export const runtime = 'nodejs';

// Called once by the gallery on mount. A short lived cookie keeps a refresh
// from inflating the count, and the first real view flips a "sent" gallery to
// "viewed" so the photographer can see the client opened it.
export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  const gallery = await getGalleryByToken(params.token);
  if (!gallery || isExpired(gallery.expires_at)) {
    return NextResponse.json({ ok: false });
  }

  const cookieName = `pp_seen_${gallery.id}`;
  const already = request.headers.get('cookie')?.includes(`${cookieName}=1`);
  if (already) return NextResponse.json({ ok: true, counted: false });

  const supabase = createServiceClient();
  const { sessionId } = await request.json().catch(() => ({ sessionId: null }));

  await supabase.from('gallery_views').insert({
    gallery_id: gallery.id,
    session_id: sessionId ?? null,
  });

  const patch: Record<string, unknown> = {
    view_count: (gallery.view_count ?? 0) + 1,
  };
  if (gallery.status === 'sent') patch.status = 'viewed';
  await supabase.from('galleries').update(patch).eq('id', gallery.id);

  const response = NextResponse.json({ ok: true, counted: true });
  response.cookies.set(cookieName, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 6, // 6 hours
  });
  return response;
}
