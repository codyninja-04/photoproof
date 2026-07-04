'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface GalleryPhoto {
  id: string;
  previewUrl: string | null;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  filename: string;
  favorite_count: number;
}

interface GalleryMeta {
  id: string;
  title: string;
  eventDate: string;
  description: string | null;
  commentsEnabled: boolean;
  downloadEnabled: boolean;
}

// The client gallery. Near black canvas, masonry grid, and a full screen
// lightbox where the client can favourite, comment and download. Everything a
// client does is tied to a locally generated session id, so no account is ever
// needed.
export default function GalleryClient({
  token,
  gallery,
  photographerName,
  studioName,
  coverUrl,
  photos,
}: {
  token: string;
  gallery: GalleryMeta;
  photographerName: string;
  studioName: string;
  coverUrl: string | null;
  photos: GalleryPhoto[];
}) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [zipping, setZipping] = useState(false);

  // Establish the session id, restore local favourites, and log the view once.
  useEffect(() => {
    let id = localStorage.getItem('pp_session');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('pp_session', id);
    }
    setSessionId(id);

    const stored = localStorage.getItem(`pp_favs_${gallery.id}`);
    if (stored) {
      try {
        setFavorites(new Set(JSON.parse(stored)));
      } catch {
        // Corrupt local state is not worth crashing over.
      }
    }

    fetch(`/api/gallery/${token}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: id }),
    }).catch(() => {});
  }, [gallery.id, token]);

  const persistFavorites = useCallback(
    (next: Set<string>) => {
      localStorage.setItem(`pp_favs_${gallery.id}`, JSON.stringify([...next]));
    },
    [gallery.id]
  );

  const toggleFavorite = useCallback(
    async (photoId: string) => {
      if (!sessionId) return;
      const next = new Set(favorites);
      const willFavorite = !next.has(photoId);
      if (willFavorite) next.add(photoId);
      else next.delete(photoId);
      setFavorites(next);
      persistFavorites(next);

      await fetch(`/api/gallery/${token}/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId, sessionId, favorited: willFavorite }),
      }).catch(() => {});
    },
    [favorites, persistFavorites, sessionId, token]
  );

  const visible = useMemo(
    () => (showFavoritesOnly ? photos.filter((p) => favorites.has(p.id)) : photos),
    [photos, showFavoritesOnly, favorites]
  );

  const openPhoto = openIndex !== null ? visible[openIndex] : null;

  const move = useCallback(
    (delta: number) => {
      setOpenIndex((current) => {
        if (current === null) return current;
        const next = current + delta;
        if (next < 0 || next >= visible.length) return current;
        return next;
      });
    },
    [visible.length]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (openIndex === null) return;
      if (e.key === 'Escape') setOpenIndex(null);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex, move]);

  async function downloadAll() {
    setZipping(true);
    try {
      window.location.href = `/api/gallery/${token}/download-all`;
    } finally {
      // The browser takes over the download; drop the spinner shortly after.
      setTimeout(() => setZipping(false), 4000);
    }
  }

  const favoriteCount = favorites.size;

  return (
    <div className="gallery-root pb-24 text-ink">
      {/* Hero */}
      <header className="relative flex h-[70vh] min-h-[420px] items-end overflow-hidden">
        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={gallery.title}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-gallery via-gallery/40 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-12">
          <p className="text-sm uppercase tracking-[0.25em] text-white/70">
            {studioName}
          </p>
          <h1 className="mt-3 font-serif text-5xl font-light sm:text-6xl">
            {gallery.title}
          </h1>
          <p className="mt-3 text-white/80">
            {photos.length} photos &middot; {gallery.eventDate} &middot;{' '}
            {photographerName}
          </p>
          {gallery.description && (
            <p className="mt-4 max-w-xl leading-relaxed text-white/70">
              {gallery.description}
            </p>
          )}
        </div>
      </header>

      {/* Toolbar */}
      <div className="sticky top-0 z-20 border-b border-white/10 bg-gallery/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 text-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowFavoritesOnly(false)}
              className={!showFavoritesOnly ? 'text-ink' : 'text-white/50'}
            >
              All photos
            </button>
            <button
              onClick={() => setShowFavoritesOnly(true)}
              className={showFavoritesOnly ? 'text-favorite' : 'text-white/50'}
            >
              ♥ Favourites {favoriteCount > 0 && `(${favoriteCount})`}
            </button>
          </div>
          {gallery.downloadEnabled && (
            <button
              onClick={downloadAll}
              disabled={zipping}
              className="rounded-lg border border-white/20 px-4 py-1.5 transition hover:bg-white/10 disabled:opacity-60"
            >
              {zipping ? 'Preparing…' : 'Download all'}
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="mx-auto max-w-6xl px-6 pt-8">
        {visible.length === 0 ? (
          <p className="py-24 text-center text-white/50">
            {showFavoritesOnly
              ? 'You have not favourited any photos yet.'
              : 'No photos in this gallery yet.'}
          </p>
        ) : (
          <div className="masonry columns-1 sm:columns-2 lg:columns-3">
            {visible.map((photo, i) => (
              <button
                key={photo.id}
                onClick={() => setOpenIndex(i)}
                className="group relative block w-full overflow-hidden rounded-lg bg-gallery-surface"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.thumbnailUrl ?? photo.previewUrl ?? ''}
                  alt={photo.filename}
                  loading="lazy"
                  className="w-full transition duration-500 group-hover:opacity-90"
                  style={{
                    aspectRatio:
                      photo.width && photo.height
                        ? `${photo.width} / ${photo.height}`
                        : undefined,
                  }}
                />
                {favorites.has(photo.id) && (
                  <span className="absolute right-3 top-3 text-favorite drop-shadow">
                    ♥
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {openPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-black/95"
            onClick={() => setOpenIndex(null)}
          >
            <Lightbox
              token={token}
              photo={openPhoto}
              isFavorite={favorites.has(openPhoto.id)}
              onToggleFavorite={() => toggleFavorite(openPhoto.id)}
              onPrev={() => move(-1)}
              onNext={() => move(1)}
              onClose={() => setOpenIndex(null)}
              canPrev={openIndex! > 0}
              canNext={openIndex! < visible.length - 1}
              commentsEnabled={gallery.commentsEnabled}
              downloadEnabled={gallery.downloadEnabled}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-16 border-t border-white/10 pt-10 text-center text-sm text-white/50">
        <p>Delivered with care by {studioName}</p>
        <p className="mt-2 text-xs text-white/30">Galleries by PhotoProof</p>
      </footer>
    </div>
  );
}

function Lightbox({
  token,
  photo,
  isFavorite,
  onToggleFavorite,
  onPrev,
  onNext,
  onClose,
  canPrev,
  canNext,
  commentsEnabled,
  downloadEnabled,
}: {
  token: string;
  photo: GalleryPhoto;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  canPrev: boolean;
  canNext: boolean;
  commentsEnabled: boolean;
  downloadEnabled: boolean;
}) {
  const [showComment, setShowComment] = useState(false);
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setShowComment(false);
    setSent(false);
    setComment('');
    const storedName = localStorage.getItem('pp_name');
    if (storedName) setName(storedName);
  }, [photo.id]);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) return;
    setSaving(true);
    localStorage.setItem('pp_name', name.trim());
    const res = await fetch(`/api/gallery/${token}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoId: photo.id, authorName: name, comment }),
    });
    setSaving(false);
    if (res.ok) {
      setSent(true);
      setComment('');
    }
  }

  return (
    <div
      className="flex h-full w-full flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-6 py-4 text-white/80">
        <span className="truncate text-sm">{photo.filename}</span>
        <button onClick={onClose} className="text-2xl leading-none hover:text-white">
          ×
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4">
        {canPrev && (
          <button
            onClick={onPrev}
            className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20"
            aria-label="Previous"
          >
            ‹
          </button>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.previewUrl ?? ''}
          alt={photo.filename}
          className="max-h-full max-w-full object-contain"
        />
        {canNext && (
          <button
            onClick={onNext}
            className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20"
            aria-label="Next"
          >
            ›
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 px-6 py-5">
        <button
          onClick={onToggleFavorite}
          className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm transition ${
            isFavorite
              ? 'bg-favorite text-white'
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          ♥ {isFavorite ? 'Favourited' : 'Favourite'}
        </button>

        {commentsEnabled && (
          <button
            onClick={() => setShowComment((s) => !s)}
            className="rounded-full bg-white/10 px-5 py-2 text-sm text-white transition hover:bg-white/20"
          >
            💬 Comment
          </button>
        )}

        {downloadEnabled && (
          <a
            href={`/api/photos/download?token=${token}&photo=${photo.id}`}
            className="rounded-full bg-white/10 px-5 py-2 text-sm text-white transition hover:bg-white/20"
          >
            ⬇ Download
          </a>
        )}
      </div>

      {showComment && commentsEnabled && (
        <div className="mx-auto w-full max-w-md px-6 pb-6">
          {sent ? (
            <p className="rounded-lg bg-white/10 p-4 text-center text-sm text-white">
              Thanks, your note reached the photographer.
            </p>
          ) : (
            <form onSubmit={submitComment} className="space-y-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-accent"
              />
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Leave a note on this photo…"
                rows={2}
                className="w-full resize-none rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-white py-2 text-sm font-medium text-black transition hover:opacity-90 disabled:opacity-60"
              >
                {saving ? 'Sending…' : 'Send note'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
