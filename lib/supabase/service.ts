import { createClient } from '@supabase/supabase-js';

// Service-role client for trusted server work only. It bypasses RLS, so it must
// never be reachable from the browser. It powers the public gallery: clients
// have no account, so their views, favourites, comments and downloads are all
// authorised by the gallery access token rather than by a logged in user.
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
    }
  );
}
