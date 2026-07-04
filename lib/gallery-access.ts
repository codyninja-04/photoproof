import 'server-only';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { createServiceClient } from './supabase/service';
import { GALLERY_UNLOCK_COOKIE_PREFIX } from './constants';
import type { Gallery } from './types';

// Everything to do with letting an account-less client into a gallery lives
// here: looking the gallery up by its token, checking a password, and
// remembering that a browser has already cleared the password gate.

export async function getGalleryByToken(token: string): Promise<Gallery | null> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from('galleries')
    .select('*')
    .eq('access_token', token)
    .maybeSingle();
  return (data as Gallery | null) ?? null;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

// Once a client types the right password we drop an httpOnly cookie keyed to
// the gallery id, so they are not prompted again on every navigation. It holds
// no secret, only a marker that this browser passed the gate.
export function unlockCookieName(galleryId: string): string {
  return `${GALLERY_UNLOCK_COOKIE_PREFIX}${galleryId}`;
}

export function isUnlocked(gallery: Gallery): boolean {
  if (!gallery.password_hash) return true;
  const cookie = cookies().get(unlockCookieName(gallery.id));
  return cookie?.value === '1';
}
