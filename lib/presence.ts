import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { AdultProfile } from '@/types/bench';

type RemoteAdult = {
  peer_id: string;
  handle: string | null;
  willing_topics: string[] | null;
  minutes_left: number | null;
};

export async function ensureAnonSession(): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) return false;
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session) return true;
  const { error } = await supabase.auth.signInAnonymously();
  return !error;
}

export async function publishPresence(opts: {
  venuePublicId: string;
  minutes: number;
  topics: string[];
  handle: string;
}): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const ok = await ensureAnonSession();
  if (!ok) return false;
  const { error } = await supabase.rpc('open_here_presence', {
    p_public_id: opts.venuePublicId,
    p_minutes: opts.minutes,
    p_topics: opts.topics,
    p_handle: opts.handle || 'A',
  });
  return !error;
}

export async function endPresence(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.rpc('close_here_presence');
}

export async function loadLiveAdults(venuePublicId: string): Promise<AdultProfile[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('adults_at_venue', {
    p_public_id: venuePublicId,
  });
  if (error || !data?.length) return [];
  return (data as RemoteAdult[]).map((row) => ({
    id: row.peer_id,
    handle: (row.handle || 'A').slice(0, 8),
    firstName: '',
    languages: [],
    willingTopics: row.willing_topics ?? [],
    identityChecked: false,
    availabilityMinutes: row.minutes_left ?? 15,
    venueId: venuePublicId,
  }));
}
