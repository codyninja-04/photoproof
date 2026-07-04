'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrCreatePhotographer } from '@/lib/photographer';
import { hashPassword } from '@/lib/gallery-access';
import { sendGalleryLink } from '@/lib/email/send-gallery';
import { formatEventDate } from '@/lib/format';
import { FREE_PLAN } from '@/lib/constants';

// All photographer mutations live here. Each one re-checks the signed in user
// and leans on RLS, so a stray gallery id can never touch someone else's rows.

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  return { supabase, user };
}

export async function createGallery(formData: FormData) {
  const { supabase, user } = await requireUser();
  const photographer = await getOrCreatePhotographer();

  // Soft free-plan ceiling on gallery count.
  const { count } = await supabase
    .from('galleries')
    .select('id', { count: 'exact', head: true })
    .eq('photographer_id', user.id)
    .neq('status', 'archived');
  if ((count ?? 0) >= FREE_PLAN.maxGalleries) {
    // In a real billing flow this would route to upgrade; for now we simply
    // stop the create and send them back.
    redirect('/dashboard?limit=galleries');
  }

  const title = String(formData.get('title') || '').trim();
  const clientName = String(formData.get('client_name') || '').trim();
  if (!title || !clientName) redirect('/galleries/new?error=missing');

  const password = String(formData.get('password') || '').trim();
  const eventDate = String(formData.get('event_date') || '').trim();
  const eventType = String(formData.get('event_type') || '').trim();

  const expiryDays = photographer?.default_gallery_expiry_days ?? 90;
  const expiresAt =
    expiryDays > 0
      ? new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const { data, error } = await supabase
    .from('galleries')
    .insert({
      photographer_id: user.id,
      title,
      client_name: clientName,
      client_email: String(formData.get('client_email') || '').trim() || null,
      event_date: eventDate || null,
      event_type: eventType || null,
      description: String(formData.get('description') || '').trim() || null,
      password_hash: password ? hashPassword(password) : null,
      download_enabled: photographer?.default_download_enabled ?? true,
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (error || !data) redirect('/galleries/new?error=save');

  revalidatePath('/dashboard');
  redirect(`/galleries/${data.id}`);
}

export async function updateGallerySettings(formData: FormData) {
  const { supabase, user } = await requireUser();
  const galleryId = String(formData.get('gallery_id'));

  const password = String(formData.get('password') || '');
  const clearPassword = formData.get('clear_password') === 'on';

  const patch: Record<string, unknown> = {
    title: String(formData.get('title') || '').trim(),
    client_name: String(formData.get('client_name') || '').trim(),
    client_email: String(formData.get('client_email') || '').trim() || null,
    event_date: String(formData.get('event_date') || '').trim() || null,
    event_type: String(formData.get('event_type') || '').trim() || null,
    description: String(formData.get('description') || '').trim() || null,
    download_enabled: formData.get('download_enabled') === 'on',
    download_original: formData.get('download_original') === 'on',
    comments_enabled: formData.get('comments_enabled') === 'on',
    updated_at: new Date().toISOString(),
  };

  if (clearPassword) {
    patch.password_hash = null;
  } else if (password.trim()) {
    patch.password_hash = hashPassword(password.trim());
  }

  await supabase
    .from('galleries')
    .update(patch)
    .eq('id', galleryId)
    .eq('photographer_id', user.id);

  revalidatePath(`/galleries/${galleryId}`);
}

export async function setCoverPhoto(galleryId: string, photoId: string) {
  const { supabase, user } = await requireUser();
  // Only one cover per gallery, so clear the rest first.
  await supabase
    .from('photos')
    .update({ is_cover: false })
    .eq('gallery_id', galleryId)
    .eq('photographer_id', user.id);
  await supabase
    .from('photos')
    .update({ is_cover: true })
    .eq('id', photoId)
    .eq('photographer_id', user.id);
  revalidatePath(`/galleries/${galleryId}`);
}

export async function deletePhoto(galleryId: string, photoId: string) {
  const { supabase, user } = await requireUser();
  await supabase
    .from('photos')
    .delete()
    .eq('id', photoId)
    .eq('photographer_id', user.id);

  const { count } = await supabase
    .from('photos')
    .select('id', { count: 'exact', head: true })
    .eq('gallery_id', galleryId);
  await supabase
    .from('galleries')
    .update({ photo_count: count ?? 0, updated_at: new Date().toISOString() })
    .eq('id', galleryId)
    .eq('photographer_id', user.id);

  revalidatePath(`/galleries/${galleryId}`);
}

export async function reorderPhotos(galleryId: string, orderedIds: string[]) {
  const { supabase, user } = await requireUser();
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from('photos')
        .update({ sort_order: index })
        .eq('id', id)
        .eq('photographer_id', user.id)
    )
  );
  revalidatePath(`/galleries/${galleryId}`);
}

export async function sendGallery(formData: FormData) {
  const { supabase, user } = await requireUser();
  const galleryId = String(formData.get('gallery_id'));
  const includedPassword = String(formData.get('password') || '').trim() || null;

  const photographer = await getOrCreatePhotographer();
  const { data: gallery } = await supabase
    .from('galleries')
    .select('*')
    .eq('id', galleryId)
    .eq('photographer_id', user.id)
    .single();

  if (!gallery || !photographer) redirect(`/galleries/${galleryId}?error=notfound`);
  if (!gallery.client_email) redirect(`/galleries/${galleryId}?error=noemail`);
  if ((gallery.photo_count ?? 0) < 1) redirect(`/galleries/${galleryId}?error=nophotos`);

  const galleryUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/gallery/${gallery.access_token}`;

  try {
    await sendGalleryLink({
      clientName: gallery.client_name,
      clientEmail: gallery.client_email,
      galleryTitle: gallery.title,
      eventDate: formatEventDate(gallery.event_date),
      galleryUrl,
      photographerName: photographer.display_name,
      studioName: photographer.studio_name,
      logoUrl: photographer.logo_url,
      photoCount: gallery.photo_count ?? 0,
      expiresAt: gallery.expires_at,
      password: includedPassword,
    });
  } catch (e) {
    console.error('Gallery email failed', e);
    redirect(`/galleries/${galleryId}?error=email`);
  }

  await supabase
    .from('galleries')
    .update({ status: 'sent', updated_at: new Date().toISOString() })
    .eq('id', galleryId)
    .eq('photographer_id', user.id);

  revalidatePath(`/galleries/${galleryId}`);
  redirect(`/galleries/${galleryId}?sent=1`);
}

export async function archiveGallery(galleryId: string) {
  const { supabase, user } = await requireUser();
  await supabase
    .from('galleries')
    .update({ status: 'archived', updated_at: new Date().toISOString() })
    .eq('id', galleryId)
    .eq('photographer_id', user.id);
  revalidatePath('/dashboard');
}

export async function deleteGallery(galleryId: string) {
  const { supabase, user } = await requireUser();
  await supabase
    .from('galleries')
    .delete()
    .eq('id', galleryId)
    .eq('photographer_id', user.id);
  revalidatePath('/dashboard');
  redirect('/dashboard');
}

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from('photographers')
    .update({
      display_name: String(formData.get('display_name') || '').trim(),
      studio_name: String(formData.get('studio_name') || '').trim() || null,
      phone: String(formData.get('phone') || '').trim() || null,
      website: String(formData.get('website') || '').trim() || null,
      logo_url: String(formData.get('logo_url') || '').trim() || null,
      brand_color: String(formData.get('brand_color') || '#1D4ED8'),
      watermark_enabled: formData.get('watermark_enabled') === 'on',
      watermark_text: String(formData.get('watermark_text') || '').trim() || null,
      watermark_position: String(formData.get('watermark_position') || 'bottom_right'),
      default_gallery_expiry_days: Number(formData.get('default_gallery_expiry_days') || 90),
      default_download_enabled: formData.get('default_download_enabled') === 'on',
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id);
  revalidatePath('/settings');
}
