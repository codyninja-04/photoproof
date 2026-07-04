'use client';

import { useState } from 'react';
import { sendGallery, archiveGallery, deleteGallery } from '@/app/(app)/actions';
import type { Gallery } from '@/lib/types';

// The delivery panel: copy the share link, or send the branded email to the
// client. Also holds the archive and delete actions for the gallery.
export default function SendPanel({
  gallery,
  galleryUrl,
  hasPhotos,
}: {
  gallery: Gallery;
  galleryUrl: string;
  hasPhotos: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(galleryUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const canSend = hasPhotos && gallery.client_email;

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h2 className="font-medium text-ink">Deliver to client</h2>

      <div className="mt-4">
        <label className="mb-1 block text-sm text-muted">Share link</label>
        <div className="flex gap-2">
          <input readOnly value={galleryUrl} className="input flex-1 text-xs" />
          <button
            onClick={copyLink}
            className="shrink-0 rounded-lg border border-border px-4 text-sm text-ink transition hover:bg-background"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <form action={sendGallery} className="mt-5 border-t border-border pt-5">
        <input type="hidden" name="gallery_id" value={gallery.id} />
        <label className="mb-1 block text-sm text-muted">
          Send gallery email to {gallery.client_email || 'the client'}
        </label>
        {gallery.password_hash && (
          <input
            name="password"
            type="text"
            placeholder="Include the password in the email (optional)"
            className="input mb-3"
          />
        )}
        <button
          type="submit"
          disabled={!canSend}
          className="w-full rounded-lg bg-accent py-2.5 font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {gallery.status === 'sent' || gallery.status === 'viewed'
            ? 'Resend gallery email'
            : 'Send to client'}
        </button>
        {!hasPhotos && (
          <p className="mt-2 text-xs text-muted">Add at least one photo first.</p>
        )}
        {hasPhotos && !gallery.client_email && (
          <p className="mt-2 text-xs text-muted">
            Add a client email in settings to send the gallery.
          </p>
        )}
      </form>

      <div className="mt-5 flex items-center gap-4 border-t border-border pt-5 text-sm">
        <button
          onClick={() => archiveGallery(gallery.id)}
          className="text-muted transition hover:text-ink"
        >
          Archive
        </button>
        <button
          onClick={() => {
            if (confirm('Delete this gallery and all its photos? This cannot be undone.'))
              deleteGallery(gallery.id);
          }}
          className="text-muted transition hover:text-favorite"
        >
          Delete gallery
        </button>
      </div>
    </div>
  );
}
