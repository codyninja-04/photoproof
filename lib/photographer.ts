import { createClient } from './supabase/server';
import type { Photographer } from './types';

// Returns the signed in photographer's profile, creating it on first visit from
// the name they gave at signup. Keeping this in one place means every part of
// the dashboard can assume a profile row exists.
export async function getOrCreatePhotographer(): Promise<Photographer | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from('photographers')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return existing as Photographer;

  const metadata = user.user_metadata ?? {};
  const { data: created } = await supabase
    .from('photographers')
    .insert({
      user_id: user.id,
      display_name: metadata.display_name || user.email?.split('@')[0] || 'Photographer',
      studio_name: metadata.studio_name || null,
      email: user.email,
    })
    .select()
    .single();

  return (created as Photographer | null) ?? null;
}
