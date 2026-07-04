import Link from 'next/link';
import type { Gallery } from '@/lib/types';
import { formatShortDate, statusLabel } from '@/lib/format';

const statusStyles: Record<string, string> = {
  draft: 'bg-border text-muted',
  sent: 'bg-accent/15 text-accent',
  viewed: 'bg-green-500/15 text-green-400',
  archived: 'bg-border text-muted',
};

export default function GalleryCard({
  gallery,
  coverUrl,
}: {
  gallery: Gallery;
  coverUrl: string | null;
}) {
  return (
    <Link
      href={`/galleries/${gallery.id}`}
      className="group overflow-hidden rounded-xl border border-border bg-surface transition hover:border-muted"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-background">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={gallery.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            No photos yet
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-medium ${
            statusStyles[gallery.status] ?? statusStyles.draft
          }`}
        >
          {statusLabel(gallery.status)}
        </span>
        {gallery.status === 'sent' && gallery.view_count > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-ink">
            {gallery.view_count} view{gallery.view_count === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="truncate font-serif text-lg text-ink">{gallery.title}</h3>
        <p className="mt-0.5 truncate text-sm text-muted">{gallery.client_name}</p>
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>{formatShortDate(gallery.event_date)}</span>
          <span>
            {gallery.photo_count} photo{gallery.photo_count === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </Link>
  );
}
