import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { isLocalDemoId } from '@/lib/inviteMap';

export const SAFETY_RPC = {
  blockUser: 'block_user',
  reportUser: 'report_user',
  updateMyProfile: 'update_my_profile',
} as const;

/** Live peers are UUIDs; demo walkthrough ids stay local-only. */
export function isLivePeerId(peerId: string): boolean {
  if (!peerId || isLocalDemoId(peerId)) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    peerId,
  );
}

export async function blockLiveUser(
  peerId: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!isLivePeerId(peerId)) return { ok: true };
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) {
    return { ok: true };
  }
  const { error } = await supabase.rpc(SAFETY_RPC.blockUser, { p_peer: peerId });
  if (error) {
    return { ok: false, reason: 'Could not block this person. Try again.' };
  }
  return { ok: true };
}

export async function reportLiveUser(
  peerId: string,
  reason: string,
  details = '',
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!isLivePeerId(peerId)) return { ok: true };
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) {
    return { ok: true };
  }
  const { error } = await supabase.rpc(SAFETY_RPC.reportUser, {
    p_peer: peerId,
    p_reason: reason,
    p_details: details,
  });
  if (error) {
    return { ok: false, reason: 'Could not send the report. Try again.' };
  }
  return { ok: true };
}

export async function syncMyProfile(opts: {
  handle: string;
  firstName: string;
}): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) return false;
  const { error } = await supabase.rpc(SAFETY_RPC.updateMyProfile, {
    p_handle: opts.handle,
    p_first_name: opts.firstName,
  });
  return !error;
}
