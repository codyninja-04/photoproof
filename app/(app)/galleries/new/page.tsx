import Link from 'next/link';
import { createGallery } from '../../actions';
import { EVENT_TYPES } from '@/lib/constants';

export default function NewGalleryPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
        ← Back to galleries
      </Link>
      <h1 className="mt-4 font-serif text-3xl">New gallery</h1>
      <p className="mt-1 text-sm text-muted">
        Set up the shoot details. You will add photos on the next screen.
      </p>

      {searchParams.error && (
        <p className="mt-6 rounded-lg border border-favorite/40 bg-favorite/10 p-4 text-sm text-favorite">
          {searchParams.error === 'missing'
            ? 'A gallery title and client name are both required.'
            : 'Something went wrong saving the gallery. Please try again.'}
        </p>
      )}

      <form action={createGallery} className="mt-8 space-y-6">
        <Field label="Gallery title" hint="What the client sees at the top of their gallery.">
          <input
            name="title"
            required
            placeholder="Sarah & Marcus — Wedding"
            className="input"
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Client name">
            <input name="client_name" required placeholder="Sarah Tan" className="input" />
          </Field>
          <Field label="Client email" hint="Where the gallery link is sent.">
            <input
              name="client_email"
              type="email"
              placeholder="sarah@example.com"
              className="input"
            />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Event date">
            <input name="event_date" type="date" className="input" />
          </Field>
          <Field label="Event type">
            <select name="event_type" defaultValue="" className="input">
              <option value="">Select…</option>
              {EVENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" hint="Optional. A short welcome note for the client.">
          <textarea
            name="description"
            rows={3}
            placeholder="Thank you for having me at your big day…"
            className="input resize-none"
          />
        </Field>

        <Field
          label="Password"
          hint="Optional. Leave blank for a link that anyone with it can open."
        >
          <input
            name="password"
            type="text"
            placeholder="Set a password to protect this gallery"
            className="input"
          />
        </Field>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-accent px-6 py-2.5 font-medium text-background transition hover:opacity-90"
          >
            Create gallery
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-border px-6 py-2.5 text-ink transition hover:bg-surface"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
