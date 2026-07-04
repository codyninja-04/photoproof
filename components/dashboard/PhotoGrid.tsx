'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setCoverPhoto, deletePhoto, reorderPhotos } from '@/app/(app)/actions';

export interface GridPhoto {
  id: string;
  filename: string;
  thumbnailUrl: string | null;
  is_cover: boolean;
  favorite_count: number;
}

// Reorderable photo grid for the photographer. Drag a tile onto another to
// change the running order, click the star to set a cover, or remove a shot.
// Order changes are optimistic and then persisted through a server action.
export default function PhotoGrid({
  galleryId,
  photos,
}: {
  galleryId: string;
  photos: GridPhoto[];
}) {
  const router = useRouter();
  const [order, setOrder] = useState<GridPhoto[]>(photos);
  const [dragId, setDragId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function onDrop(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const from = order.findIndex((p) => p.id === dragId);
    const to = order.findIndex((p) => p.id === targetId);
    if (from < 0 || to < 0) return;

    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrder(next);
    setDragId(null);

    startTransition(() =>
      reorderPhotos(
        galleryId,
        next.map((p) => p.id)
      )
    );
  }

  function onSetCover(id: string) {
    setOrder((prev) =>
      prev.map((p) => ({ ...p, is_cover: p.id === id }))
    );
    startTransition(() => setCoverPhoto(galleryId, id));
  }

  function onDelete(id: string) {
    if (!confirm('Remove this photo from the gallery?')) return;
    setOrder((prev) => prev.filter((p) => p.id !== id));
    startTransition(async () => {
      await deletePhoto(galleryId, id);
      router.refresh();
    });
  }

  if (order.length === 0) return null;

  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        Drag to reorder. Click the star to set the cover photo.
      </p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {order.map((photo) => (
          <div
            key={photo.id}
            draggable
            onDragStart={() => setDragId(photo.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(photo.id)}
            className={`group relative aspect-square cursor-move overflow-hidden rounded-lg border bg-background ${
              photo.is_cover ? 'border-accent' : 'border-border'
            } ${dragId === photo.id ? 'opacity-40' : ''}`}
          >
            {photo.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo.thumbnailUrl}
                alt={photo.filename}
                className="h-full w-full object-cover"
                draggable={false}
              />
            )}

            {photo.is_cover && (
              <span className="absolute left-1.5 top-1.5 rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-background">
                Cover
              </span>
            )}

            {photo.favorite_count > 0 && (
              <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-favorite">
                ♥ {photo.favorite_count}
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 to-transparent p-1.5 opacity-0 transition group-hover:opacity-100">
              <button
                onClick={() => onSetCover(photo.id)}
                title="Set as cover"
                className="rounded bg-black/50 px-2 py-1 text-xs text-ink hover:bg-accent hover:text-background"
              >
                ★
              </button>
              <button
                onClick={() => onDelete(photo.id)}
                title="Remove"
                className="rounded bg-black/50 px-2 py-1 text-xs text-ink hover:bg-favorite"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
