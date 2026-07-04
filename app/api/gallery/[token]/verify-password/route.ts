import { NextResponse } from 'next/server';
import {
  getGalleryByToken,
  verifyPassword,
  unlockCookieName,
} from '@/lib/gallery-access';
import { isExpired } from '@/lib/format';

export const runtime = 'nodejs';

// Checks a client's password attempt. On success we set an httpOnly cookie
// keyed to the gallery so they are not asked again on this browser.
export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  const { password } = await request.json();
  const gallery = await getGalleryByToken(params.token);

  if (!gallery) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (isExpired(gallery.expires_at)) {
    return NextResponse.json({ error: 'Gallery expired' }, { status: 410 });
  }
  if (!gallery.password_hash) {
    return NextResponse.json({ ok: true });
  }
  if (!password || !verifyPassword(String(password), gallery.password_hash)) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(unlockCookieName(gallery.id), '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return response;
}
