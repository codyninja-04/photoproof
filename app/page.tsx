import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Marketing landing page. If a photographer is already signed in we send them
// straight to their dashboard rather than showing the pitch again.
export default async function LandingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect('/dashboard');

  return (
    <main className="min-h-screen bg-background text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-serif text-2xl tracking-tight">PhotoProof</span>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/login" className="text-muted transition hover:text-ink">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-accent px-4 py-2 font-medium text-background transition hover:opacity-90"
          >
            Start free
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-16 pt-20 text-center">
        <p className="mb-4 text-sm uppercase tracking-[0.2em] text-accent">
          For Singapore event &amp; wedding photographers
        </p>
        <h1 className="font-serif text-5xl font-light leading-tight sm:text-6xl">
          Deliver your shoots the way your work deserves.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          No more expiring WeTransfer links, confusing Drive folders, or photos
          sent over WhatsApp at 2am. Upload once, send a beautiful branded
          gallery, and let your clients download, favourite, and comment in one
          calm place.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-accent px-6 py-3 font-medium text-background transition hover:opacity-90"
          >
            Create your first gallery
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-border px-6 py-3 font-medium text-ink transition hover:bg-surface"
          >
            Log in
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-6 pb-24 sm:grid-cols-3">
        {[
          {
            title: 'A gallery that feels like you',
            body: 'Your logo, your colour, your studio name. Clients see your brand, not ours.',
          },
          {
            title: 'Private by default',
            body: 'Password protect any gallery and set it to expire. You decide who sees what, and for how long.',
          },
          {
            title: 'Favourites and selects',
            body: 'Clients heart the shots they love and leave notes, so you know exactly which frames to print.',
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-border bg-surface p-6"
          >
            <h3 className="font-serif text-xl">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        PhotoProof &middot; Client gallery delivery for photographers
      </footer>
    </main>
  );
}
