'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Shown when a gallery is password protected and the browser has not cleared it
// yet. On success the server sets the unlock cookie and we refresh into the
// gallery.
export default function PasswordGate({
  token,
  title,
  studioName,
}: {
  token: string;
  title: string;
  studioName: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/gallery/${token}/verify-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error || 'Incorrect password');
      setLoading(false);
    }
  }

  return (
    <div className="gallery-root flex min-h-screen items-center justify-center px-6 text-ink">
      <div className="w-full max-w-sm text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">{studioName}</p>
        <h1 className="mt-3 font-serif text-4xl font-light">{title}</h1>
        <p className="mt-2 text-sm text-muted">
          This gallery is private. Enter the password from your email to view it.
        </p>
        <form onSubmit={submit} className="mt-8 space-y-3">
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-border bg-gallery-surface px-4 py-3 text-center text-ink outline-none focus:border-accent"
          />
          {error && <p className="text-sm text-favorite">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-ink py-3 font-medium text-gallery transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Checking…' : 'View gallery'}
          </button>
        </form>
      </div>
    </div>
  );
}
