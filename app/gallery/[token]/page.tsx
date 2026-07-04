import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getGalleryByToken, isUnlocked } from '@/lib/gallery-access';
import { createServiceClient } from '@/lib/supabase/service';
import { signPaths } from '@/lib/storage';
import { formatEventDate, isExpired } from '@/lib/format';
import type { Photo, Photographer } from '@/lib/types';
import PasswordGate from '@/components/gallery/PasswordGate';
import GalleryClient, { type GalleryPhoto } from '@/components/gallery/GalleryClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { token: string };
}): Promise<Metadata> {
  const gallery = await getGalleryByToken(params.token);
  if (!gallery) return { title: 'Gallery not found — PhotoProof' };
  return {
    title: `${gallery.title} — PhotoProof`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicGalleryPage({
  params,
}: {
  params: { token: string };
}) {
  const gallery = await getGalleryByToken(params.token);
  if (!gallery) notFound();

  const supabase = createServiceClient();
  const { data: profileRow } = await supabase
    .from('photographers')
    .select('display_name, studio_name')
    .eq('user_id', gallery.photographer_id)
    .maybeSingle();
  const profile = profileRow as Pick<Photographer, 'display_name' | 'studio_name'> | null;
  const studioName =
    profile?.studio_name || profile?.display_name || 'Your Photographer';
  const photographerName = profile?.display_name || 'Your Photographer';

  // Expired galleries show a gentle notice rather than the photos.
  if (isExpired(gallery.expires_at)) {
    return (
      <div className="gallery-root flex min-h-screen items-center justify-center px-6 text-center text-ink">
        <div>
          <h1 className="font-serif text-4xl font-light">{gallery.title}</h1>
          <p className="mt-3 text-white/60">
            This gallery has expired. Please reach out to {studioName} if you
            still need your photos.
          </p>
        </div>
      </div>
    );
  }

  // Password wall for protected galleries the browser has not cleared.
  if (!isUnlocked(gallery)) {
    return (
      <PasswordGate
        token={params.token}
        title={gallery.title}
        studioName={studioName}
      />
    );
  }

  const { data: photoRows } = await supabase
    .from('photos')
    .select('*')
    .eq('gallery_id', gallery.id)
    .order('sort_order', { ascending: true })
    .order('uploaded_at', { ascending: true });

  const photos = (photoRows ?? []) as Photo[];

  // Sign previews and thumbnails together in one batch.
  const signed = await signPaths([
    ...photos.map((p) => p.preview_path),
    ...photos.map((p) => p.thumbnail_path),
  ]);

  const cover = photos.find((p) => p.is_cover) ?? photos[0];
  const coverUrl = cover ? signed[cover.preview_path] ?? null : null;

  const galleryPhotos: GalleryPhoto[] = photos.map((p) => ({
    id: p.id,
    previewUrl: signed[p.preview_path] ?? null,
    thumbnailUrl: signed[p.thumbnail_path] ?? null,
    width: p.width,
    height: p.height,
    filename: p.filename,
    favorite_count: p.favorite_count,
  }));

  return (
    <GalleryClient
      token={params.token}
      gallery={{
        id: gallery.id,
        title: gallery.title,
        eventDate: formatEventDate(gallery.event_date),
        description: gallery.description,
        commentsEnabled: gallery.comments_enabled,
        downloadEnabled: gallery.download_enabled,
      }}
      photographerName={photographerName}
      studioName={studioName}
      coverUrl={coverUrl}
      photos={galleryPhotos}
    />
  );
}
