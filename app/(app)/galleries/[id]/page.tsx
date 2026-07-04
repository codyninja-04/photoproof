import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { signPaths } from '@/lib/storage';
import { formatEventDate, statusLabel } from '@/lib/format';
import type { Gallery, Photo } from '@/lib/types';
import PhotoUploader from '@/components/upload/PhotoUploader';
import PhotoGrid, { type GridPhoto } from '@/components/dashboard/PhotoGrid';
import GallerySettings from '@/components/dashboard/GallerySettings';
import SendPanel from '@/components/dashboard/SendPanel';

export const dynamic = 'force-dynamic';

export default async function GalleryManagePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { sent?: string; error?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: gallery } = await supabase
    .from('galleries')
    .select('*')
    .eq('id', params.id)
    .eq('photographer_id', user!.id)
    .maybeSingle();

  if (!gallery) notFound();
  const g = gallery as Gallery;

  const { data: photoRows } = await supabase
    .from('photos')
    .select('*')
    .eq('gallery_id', g.id)
    .order('sort_order', { ascending: true })
    .order('uploaded_at', { ascending: true });

  const photos = (photoRows ?? []) as Photo[];
  const signed = await signPaths(photos.map((p) => p.thumbnail_path));

  const gridPhotos: GridPhoto[] = photos.map((p) => ({
    id: p.id,
    filename: p.filename,
    thumbnailUrl: signed[p.thumbnail_path] ?? null,
    is_cover: p.is_cover,
    favorite_count: p.favorite_count,
  }));

  const galleryUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/gallery/${g.access_token}`;

  const errorMessages: Record<string, string> = {
    noemail: 'Add a client email in settings before sending.',
    nophotos: 'Add at least one photo before sending.',
    email: 'The email could not be sent. Check your Resend configuration.',
    notfound: 'Gallery not found.',
  };

  return (
    <div>
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
        ← Back to galleries
      </Link>

      {searchParams.sent && (
        <p className="mt-4 rounded-lg border border-green-500/40 bg-green-500/10 p-4 text-sm text-green-400">
          Gallery email sent to {g.client_name}.
        </p>
      )}
      {searchParams.error && (
        <p className="mt-4 rounded-lg border border-favorite/40 bg-favorite/10 p-4 text-sm text-favorite">
          {errorMessages[searchParams.error] ?? 'Something went wrong.'}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl">{g.title}</h1>
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
              {statusLabel(g.status)}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {g.client_name} · {formatEventDate(g.event_date)} · {g.photo_count}{' '}
            photo{g.photo_count === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex gap-4 text-sm text-muted">
          <span>{g.view_count} views</span>
          <span>{g.download_count} downloads</span>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <PhotoUploader galleryId={g.id} />
          <PhotoGrid galleryId={g.id} photos={gridPhotos} />
        </div>

        <div className="space-y-6">
          <SendPanel
            gallery={g}
            galleryUrl={galleryUrl}
            hasPhotos={photos.length > 0}
          />
          <GallerySettings gallery={g} />
        </div>
      </div>
    </div>
  );
}
