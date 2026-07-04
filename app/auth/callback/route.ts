import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Exchanges the email confirmation code for a session, then drops the
// photographer at their dashboard.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const supabase = createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}/dashboard`);
}
