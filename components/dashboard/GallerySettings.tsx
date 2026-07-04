'use client';

import { useState } from 'react';
import { updateGallerySettings } from '@/app/(app)/actions';
import { EVENT_TYPES } from '@/lib/constants';
import type { Gallery } from '@/lib/types';

// Collapsible settings drawer for a single gallery: the shoot details plus the
// access and download toggles the client experiences.
export default function GallerySettings({ gallery }: { gallery: Gallery }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-surface">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="font-medium text-ink">Gallery settings</span>
        <span className="text-muted">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <form
          action={async (formData) => {
            await updateGallerySettings(formData);
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
          }}
          className="space-y-5 border-t border-border px-5 py-5"
        >
          <input type="hidden" name="gallery_id" value={gallery.id} />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Title</span>
              <input name="title" defaultValue={gallery.title} className="input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Client name</span>
              <input
                name="client_name"
                defaultValue={gallery.client_name}
                className="input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Client email</span>
              <input
                name="client_email"
                type="email"
                defaultValue={gallery.client_email ?? ''}
                className="input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Event date</span>
              <input
                name="event_date"
                type="date"
                defaultValue={gallery.event_date ?? ''}
                className="input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Event type</span>
              <select
                name="event_type"
                defaultValue={gallery.event_type ?? ''}
                className="input"
              >
                <option value="">Select…</option>
                {EVENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm text-muted">Description</span>
            <textarea
              name="description"
              rows={2}
              defaultValue={gallery.description ?? ''}
              className="input resize-none"
            />
          </label>

          <div className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-3">
            <Toggle name="download_enabled" label="Allow downloads" defaultChecked={gallery.download_enabled} />
            <Toggle
              name="download_original"
              label="Full resolution downloads"
              defaultChecked={gallery.download_original}
            />
            <Toggle
              name="comments_enabled"
              label="Allow comments"
              defaultChecked={gallery.comments_enabled}
            />
          </div>

          <div className="rounded-lg border border-border p-4">
            <p className="mb-2 text-sm font-medium text-ink">Password protection</p>
            <p className="mb-3 text-xs text-muted">
              {gallery.password_hash
                ? 'This gallery is currently password protected.'
                : 'This gallery is open to anyone with the link.'}
            </p>
            <input
              name="password"
              type="text"
              placeholder={
                gallery.password_hash ? 'Set a new password' : 'Set a password'
              }
              className="input"
            />
            {gallery.password_hash && (
              <label className="mt-3 flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="clear_password" />
                Remove password protection
              </label>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-accent px-5 py-2 font-medium text-background transition hover:opacity-90"
            >
              Save settings
            </button>
            {saved && <span className="text-sm text-green-400">Saved</span>}
          </div>
        </form>
      )}
    </div>
  );
}

function Toggle({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4" />
      {label}
    </label>
  );
}
