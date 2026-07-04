'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();

    // Stash the studio details in user metadata. The dashboard layer reads
    // these to create the photographer profile row on first visit.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName, studio_name: studioName },
        emailRedirectTo:
          typeof window !== 'undefined'
            ? `${window.location.origin}/auth/callback`
            : undefined,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // When email confirmation is enabled there is no session yet.
    if (!data.session) {
      setNotice('Check your inbox to confirm your email, then log in.');
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center font-serif text-3xl">
          PhotoProof
        </Link>
        <div className="rounded-2xl border border-border bg-surface p-8">
          <h1 className="mb-1 text-xl font-semibold text-ink">
            Create your studio
          </h1>
          <p className="mb-6 text-sm text-muted">
            Free for your first three galleries. No card needed.
          </p>
          {notice ? (
            <p className="rounded-lg bg-background p-4 text-sm text-ink">
              {notice}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-muted">Your name</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted">
                  Studio name <span className="text-xs">(optional)</span>
                </label>
                <input
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-accent"
                />
              </div>
              {error && <p className="text-sm text-favorite">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-accent py-2.5 font-medium text-background transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? 'Creating…' : 'Create account'}
              </button>
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link href="/login" className="text-accent hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
