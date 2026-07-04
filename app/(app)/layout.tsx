import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrCreatePhotographer } from '@/lib/photographer';
import SignOutButton from '@/components/dashboard/SignOutButton';

// Shared chrome for every signed in photographer page. Guards auth, makes sure
// a profile row exists, and hangs the top navigation.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const photographer = await getOrCreatePhotographer();
  if (!photographer) redirect('/login');

  return (
    <div className="min-h-screen bg-background text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="font-serif text-2xl">
              PhotoProof
            </Link>
            <nav className="hidden items-center gap-6 text-sm text-muted sm:flex">
              <Link href="/dashboard" className="transition hover:text-ink">
                Galleries
              </Link>
              <Link href="/settings" className="transition hover:text-ink">
                Settings
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-muted sm:inline">
              {photographer.studio_name || photographer.display_name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
