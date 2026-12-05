import { MATCHING_RPC } from '@/lib/matching';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  contactFromRow,
  inviteToConnection,
  type RemoteContact,
  type RemoteInvite,
} from '@/lib/inviteMap';
import type { Connection, Contact, TopicSignal } from '@/types/bench';

export {
  contactFromRow,
  inviteToConnection,
  isLocalDemoId,
  mergeLiveConnections,
  mergeLiveContacts,
  parseInviteSignals,
  type RemoteContact,
  type RemoteInvite,
} from '@/lib/inviteMap';

export async function sendLiveInvite(opts: {
  toUserId: string;
  venuePublicId: string;
  signals: TopicSignal[];
}): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) {
    return { ok: false, reason: 'Not connected.' };
  }
  const topic = opts.signals.map((s) => s.label).join(' · ') || 'Talk';
  const { data, error } = await supabase.rpc(MATCHING_RPC.sendInvite, {
    p_to_user: opts.toUserId,
    p_public_id: opts.venuePublicId,
    p_topic: topic,
    p_note: JSON.stringify(opts.signals),
  });
  if (error || !data) {
    const msg = [error?.message, error?.details, error?.hint]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (msg.includes('peer not here')) return { ok: false, reason: 'They already left Here.' };
    if (msg.includes('not at venue')) return { ok: false, reason: 'Open Here at this venue first.' };
    if (msg.includes('blocked')) return { ok: false, reason: 'You can’t invite this person.' };
    return { ok: false, reason: 'Could not send invite.' };
  }
  return { ok: true, id: String(data) };
}

export async function acceptLiveInvite(
  id: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'Not connected.' };
  const { error } = await supabase.rpc(MATCHING_RPC.acceptInvite, { p_id: id });
  if (error) {
    return { ok: false, reason: 'Could not accept invite. It may have expired.' };
  }
  return { ok: true };
}

export async function declineLiveInvite(
  id: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'Not connected.' };
  const { error } = await supabase.rpc(MATCHING_RPC.declineInvite, { p_id: id });
  if (error) {
    return { ok: false, reason: 'Could not decline invite. Try again.' };
  }
  return { ok: true };
}

export async function startLiveMeet(
  id: string,
): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'Not connected.' };
  const { data, error } = await supabase.rpc(MATCHING_RPC.startMeet, { p_id: id });
  if (error || !data) {
    return { ok: false, reason: 'Could not start the meet. Try again.' };
  }
  return { ok: true, id: String(data) };
}

export async function requestKeepInTouch(meetId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc(MATCHING_RPC.requestKeepInTouch, {
    p_meet_id: meetId,
  });
  if (error) return false;
  return Boolean(data);
}

export async function loadMyInvites(): Promise<Connection[] | null> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) return [];
  const { data, error } = await supabase.rpc(MATCHING_RPC.myInvites);
  if (error) return null;
  if (!data?.length) return [];
  return (data as RemoteInvite[]).map(inviteToConnection);
}

export async function loadMyContacts(): Promise<Contact[] | null> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) return [];
  const { data, error } = await supabase.rpc(MATCHING_RPC.myContacts);
  if (error) return null;
  if (!data?.length) return [];
  return (data as RemoteContact[]).map(contactFromRow);
}
