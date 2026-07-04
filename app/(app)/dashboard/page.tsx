import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { signPaths } from '@/lib/storage';
import { formatBytes } from '@/lib/format';
import { FREE_PLAN } from '@/lib/constants';
import type { Gallery, Photo } from '@/lib/types';
import GalleryCard from '@/components/dashboard/GalleryCard';

export const dynamic = 'force-dynamic';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { limit?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: galleries } = await supabase
    .from('galleries')
    .select('*')
    .eq('photographer_id', user!.id)
    .order('created_at', { ascending: false });

  const list = (galleries ?? []) as Gallery[];

  // Grab a cover thumbnail for each gallery. Prefer the marked cover, fall back
  // to the earliest photo, and sign every thumbnail path in one batch.
  const { data: photos } = await supabase
    .from('photos')
    .select('gallery_id, thumbnail_path, is_cover, sort_order, file_size_bytes')
    .eq('photographer_id', user!.id);

  const photoRows = (photos ?? []) as Pick<
    Photo,
    'gallery_id' | 'thumbnail_path' | 'is_cover' | 'sort_order' | 'file_size_bytes'
  >[];

  const coverByGallery: Record<string, string> = {};
  for (const gallery of list) {
    const forGallery = photoRows
      .filter((p) => p.gallery_id === gallery.id)
      .sort((a, b) => {
        if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
        return a.sort_order - b.sort_order;
      });
    if (forGallery[0]) coverByGallery[gallery.id] = forGallery[0].thumbnail_path;
  }

  const signed = await signPaths(Object.values(coverByGallery));

  const totalPhotos = photoRows.length;
  const totalStorage = photoRows.reduce(
    (sum, p) => sum + (p.file_size_bytes ?? 0),
    0
  );
  const activeGalleries = list.filter((g) => g.status !== 'archived').length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Your galleries</h1>
          <p className="mt-1 text-sm text-muted">
            Deliver, track, and manage every shoot in one place.
          </p>
        </div>
        <Link
          href="/galleries/new"
          className="rounded-lg bg-accent px-5 py-2.5 font-medium text-background transition hover:opacity-90"
        >
          New gallery
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Galleries" value={`${activeGalleries} / ${FREE_PLAN.maxGalleries}`} />
        <Stat label="Total photos" value={String(totalPhotos)} />
        <Stat label="Storage used" value={formatBytes(totalStorage)} />
        <Stat label="Plan" value="Free" />
      </div>

      {searchParams.limit === 'galleries' && (
        <p className="mt-6 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm text-accent">
          You have reached the free plan limit of {FREE_PLAN.maxGalleries} active
          galleries. Archive one, or upgrade to Pro for unlimited galleries.
        </p>
      )}

      {list.length === 0 ? (
        <div className="mt-16 rounded-2xl border border-dashed border-border py-20 text-center">
          <p className="font-serif text-2xl text-ink">No galleries yet</p>
          <p className="mt-2 text-sm text-muted">
            Create your first gallery and start delivering.
          </p>
          <Link
            href="/galleries/new"
            className="mt-6 inline-block rounded-lg bg-accent px-5 py-2.5 font-medium text-background transition hover:opacity-90"
          >
            New gallery
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((gallery) => (
            <GalleryCard
              key={gallery.id}
              gallery={gallery}
              coverUrl={
                coverByGallery[gallery.id]
                  ? signed[coverByGallery[gallery.id]] ?? null
                  : null
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ink">{value}</p>
    </div>
  );
}
