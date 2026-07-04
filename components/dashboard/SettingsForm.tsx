'use client';

import { useState } from 'react';
import type { Photographer, WatermarkPosition } from '@/lib/types';

// Studio profile form. Kept as a client component only so we can flash a small
// "saved" confirmation after the server action returns.
export default function SettingsForm({
  photographer,
  action,
  watermarkPositions,
}: {
  photographer: Photographer;
  action: (formData: FormData) => Promise<void>;
  watermarkPositions: { value: WatermarkPosition; label: string }[];
}) {
  const [saved, setSaved] = useState(false);

  return (
    <form
      action={async (formData) => {
        await action(formData);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }}
      className="mt-8 space-y-8"
    >
      <section className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <h2 className="font-medium text-ink">Branding</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Your name</span>
            <input name="display_name" defaultValue={photographer.display_name} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Studio name</span>
            <input
              name="studio_name"
              defaultValue={photographer.studio_name ?? ''}
              className="input"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Phone</span>
            <input name="phone" defaultValue={photographer.phone ?? ''} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Website</span>
            <input name="website" defaultValue={photographer.website ?? ''} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Logo URL</span>
            <input name="logo_url" defaultValue={photographer.logo_url ?? ''} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Brand colour</span>
            <input
              name="brand_color"
              type="color"
              defaultValue={photographer.brand_color}
              className="h-10 w-full rounded-lg border border-border bg-background"
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <h2 className="font-medium text-ink">Watermark</h2>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            name="watermark_enabled"
            defaultChecked={photographer.watermark_enabled}
            className="h-4 w-4"
          />
          Watermark preview images by default
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Watermark text</span>
            <input
              name="watermark_text"
              defaultValue={photographer.watermark_text ?? ''}
              placeholder={photographer.studio_name || 'Your studio'}
              className="input"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Position</span>
            <select
              name="watermark_position"
              defaultValue={photographer.watermark_position}
              className="input"
            >
              {watermarkPositions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <h2 className="font-medium text-ink">Gallery defaults</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm text-muted">
              Default expiry (days, 0 for never)
            </span>
            <input
              name="default_gallery_expiry_days"
              type="number"
              min={0}
              defaultValue={photographer.default_gallery_expiry_days}
              className="input"
            />
          </label>
          <label className="mt-6 flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name="default_download_enabled"
              defaultChecked={photographer.default_download_enabled}
              className="h-4 w-4"
            />
            Allow downloads on new galleries
          </label>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-lg bg-accent px-6 py-2.5 font-medium text-background transition hover:opacity-90"
        >
          Save settings
        </button>
        {saved && <span className="text-sm text-green-400">Saved</span>}
      </div>
    </form>
  );
}
