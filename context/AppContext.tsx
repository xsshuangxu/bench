import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { suggestMatches } from '@/lib/ai';
import {
  canOpenHere,
  canSendInvite,
  remainingHereOpens,
  remainingInvites,
  type EntitlementUsage,
} from '@/lib/entitlements';
import { isLocalDemoId, mergeLiveConnections, mergeLiveContacts } from '@/lib/inviteMap';
import {
  loadMyContacts,
  loadMyInvites,
  requestKeepInTouch,
  sendLiveInvite,
  acceptLiveInvite,
  startLiveMeet,
} from '@/lib/invites';
import { matchingService } from '@/lib/matching';
import { adultsVisibleHere, findInvitePeer } from '@/lib/presenceHonesty';
import { endPresence, loadLiveAdults, publishPresence } from '@/lib/presence';
import { signInWithApple } from '@/lib/appleAuth';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { loadVenues } from '@/lib/venues';
import { analyticsService } from '@/src/services/analytics';
import type {
  AdultProfile,
  Connection,
  Contact,
  FeedbackResult,
  MeetSession,
  OnboardingStep,
  PresenceMinutes,
  TopicSignal,
  UserProfile,
  Venue,
} from '@/types/bench';
import { formatTopicSignal, topicSignalKey } from '@/types/bench';

const STORAGE_KEY = 'bench.demo.v5';

type AppState = {
  onboardingStep: OnboardingStep;
  ageConfirmed: boolean;
  signedIn: boolean;
  profile: UserProfile | null;
  activeVenueId: string | null;
  hereOpen: boolean;
  presenceMinutes: PresenceMinutes;
  availableUntil: string | null;
  /** Session 愿意聊 — required ≥1 to invite */
  sessionTopics: string[];
  sessionCanShare: string;
  sessionWantToHear: string;
  /** Multi-select talk anchors tapped on a peer’s Layer-2 card */
  topicSignalsByPeer: Record<string, TopicSignal[]>;
  /** Demo toast: peer was tipped */
  signalNotice: string | null;
  connections: Connection[];
  contacts: Contact[];
  blockedPeerIds: string[];
  meetSession: MeetSession | null;
  usage: EntitlementUsage;
  lastFeedbackAt: string | null;
};

type AppContextValue = AppState & {
  ready: boolean;
  venues: Venue[];
  adultsHere: AdultProfile[];
  remainingHere: number;
  remainingInviteCount: number;
  setOnboardingStep: (step: OnboardingStep) => void;
  confirmAge: () => void;
  demoLogin: () => void;
  appleLogin: () => Promise<{ ok: boolean; reason?: string }>;
  rememberVenues: (rows: Venue[]) => void;
  acceptRules: () => void;
  saveProfile: (profile: UserProfile) => void;
  setPresenceMinutes: (minutes: PresenceMinutes) => void;
  setSessionTopics: (topics: string[]) => void;
  setSessionCanShare: (value: string) => void;
  setSessionWantToHear: (value: string) => void;
  toggleTopicSignal: (peer: AdultProfile, signal: TopicSignal) => void;
  clearSignalNotice: () => void;
  openHere: (venueId: string) => { ok: boolean; reason?: string };
  closeHere: () => void;
  sendInvite: (
    peer: AdultProfile,
    signals: TopicSignal[],
  ) => Promise<{ ok: boolean; reason?: string; connectionId?: string }>;
  acceptInvite: (connectionId: string) => Promise<void>;
  startMeet: (connectionId: string) => Promise<MeetSession | null>;
  submitFeedback: (sessionId: string, result: FeedbackResult) => void;
  blockPeer: (peerId: string) => void;
  reportPeer: (peerId: string, reason: string) => void;
  resetDemo: () => void;
  deleteAccount: () => Promise<void>;
};

const defaultUsage: EntitlementUsage = {
  hereOpensUsed: 0,
  invitesUsed: 0,
  activeMeets: 0,
};

const initialState: AppState = {
  onboardingStep: 'welcome',
  ageConfirmed: false,
  signedIn: false,
  profile: null,
  activeVenueId: null,
  hereOpen: false,
  presenceMinutes: 30,
  availableUntil: null,
  sessionTopics: [],
  sessionCanShare: '',
  sessionWantToHear: '',
  topicSignalsByPeer: {},
  signalNotice: null,
  connections: [],
  contacts: [],
  blockedPeerIds: [],
  meetSession: null,
  usage: defaultUsage,
  lastFeedbackAt: null,
};

const AppContext = createContext<AppContextValue | null>(null);

function normalizeProfile(raw: unknown): UserProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.handle === 'string' && typeof p.firstName === 'string') {
    return {
      handle: p.handle,
      firstName: p.firstName,
      languages: Array.isArray(p.languages) ? (p.languages as string[]) : ['English'],
      willingTopics: Array.isArray(p.willingTopics)
        ? (p.willingTopics as string[])
        : Array.isArray(p.topics)
          ? (p.topics as string[])
          : [],
      canShare: typeof p.canShare === 'string' ? p.canShare : undefined,
      wantToHear: typeof p.wantToHear === 'string' ? p.wantToHear : undefined,
    };
  }
  // Legacy v2 profile shape
  if (typeof p.displayName === 'string') {
    const name = p.displayName as string;
    return {
      handle: name.slice(0, 1).toUpperCase() || 'A',
      firstName: name.split(/[\s.]+/)[0] || 'Alex',
      languages: ['English'],
      willingTopics: Array.isArray(p.topics) ? (p.topics as string[]) : [],
      canShare: typeof p.bio === 'string' ? p.bio : undefined,
    };
  }
  return null;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [liveAdults, setLiveAdults] = useState<AdultProfile[]>([]);
  const [livePresence, setLivePresence] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          const parsed = JSON.parse(raw) as Partial<AppState> & { profile?: unknown };
          setState({
            ...initialState,
            ...parsed,
            profile: normalizeProfile(parsed.profile) ?? null,
            sessionTopics: Array.isArray(parsed.sessionTopics) ? parsed.sessionTopics : [],
            sessionCanShare: typeof parsed.sessionCanShare === 'string' ? parsed.sessionCanShare : '',
            sessionWantToHear:
              typeof parsed.sessionWantToHear === 'string' ? parsed.sessionWantToHear : '',
            topicSignalsByPeer:
              parsed.topicSignalsByPeer && typeof parsed.topicSignalsByPeer === 'object'
                ? (parsed.topicSignalsByPeer as Record<string, TopicSignal[]>)
                : {},
            signalNotice: null,
          });
        }
      } catch {
        // ignore corrupt demo state
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await loadVenues();
      if (!cancelled) setVenues(result.venues);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [ready, state]);

  useEffect(() => {
    if (!state.hereOpen || !state.activeVenueId || !livePresence) return;
    const venueId = state.activeVenueId;
    let cancelled = false;
    const tick = async () => {
      const rows = await loadLiveAdults(venueId);
      if (!cancelled) setLiveAdults(rows);
    };
    const id = setInterval(() => {
      void tick();
    }, 15_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [state.hereOpen, state.activeVenueId, livePresence]);

  useEffect(() => {
    if (!ready || !state.signedIn || !isSupabaseConfigured()) return;
    let cancelled = false;
    const tick = async () => {
      const [invites, liveContacts] = await Promise.all([
        loadMyInvites(),
        loadMyContacts(),
      ]);
      if (cancelled) return;
      setState((s) => ({
        ...s,
        connections: invites
          ? mergeLiveConnections(s.connections, invites)
          : s.connections,
        contacts: liveContacts
          ? mergeLiveContacts(s.contacts, liveContacts)
          : s.contacts,
      }));
    };
    void tick();
    const id = setInterval(() => {
      void tick();
    }, 15_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [ready, state.signedIn]);

  const setOnboardingStep = useCallback((step: OnboardingStep) => {
    setState((s) => ({ ...s, onboardingStep: step }));
  }, []);

  const confirmAge = useCallback(() => {
    setState((s) => ({ ...s, ageConfirmed: true, onboardingStep: 'login' }));
  }, []);

  const demoLogin = useCallback(() => {
    setState((s) => ({ ...s, signedIn: true, onboardingStep: 'rules' }));
  }, []);

  const appleLogin = useCallback(async () => {
    const result = await signInWithApple();
    if (!result.ok) {
      return { ok: false, reason: result.cancelled ? undefined : result.reason };
    }
    setState((s) => ({
      ...s,
      signedIn: true,
      onboardingStep: 'rules',
      profile:
        result.firstName && !s.profile
          ? {
              handle: result.firstName.slice(0, 1).toUpperCase() || 'A',
              firstName: result.firstName,
              languages: ['English'],
              willingTopics: [],
            }
          : s.profile,
    }));
    return { ok: true };
  }, []);

  const rememberVenues = useCallback((rows: Venue[]) => {
    if (!rows.length) return;
    setVenues((prev) => {
      const byId = new Map(prev.map((venue) => [venue.id, venue]));
      for (const row of rows) {
        const existing = byId.get(row.id);
        byId.set(row.id, existing ? { ...existing, ...row } : row);
      }
      return [...byId.values()];
    });
  }, []);

  const acceptRules = useCallback(() => {
    setState((s) => ({ ...s, onboardingStep: 'profile' }));
  }, []);

  const saveProfile = useCallback((profile: UserProfile) => {
    setState((s) => ({ ...s, profile, onboardingStep: 'done' }));
    analyticsService.track('onboarding_completed');
  }, []);

  const setPresenceMinutes = useCallback((minutes: PresenceMinutes) => {
    setState((s) => ({
      ...s,
      presenceMinutes: minutes,
      availableUntil: s.hereOpen
        ? new Date(Date.now() + minutes * 60_000).toISOString()
        : s.availableUntil,
    }));
  }, []);

  const setSessionTopics = useCallback((topics: string[]) => {
    setState((s) => ({ ...s, sessionTopics: topics }));
  }, []);

  const setSessionCanShare = useCallback((value: string) => {
    setState((s) => ({ ...s, sessionCanShare: value }));
  }, []);

  const setSessionWantToHear = useCallback((value: string) => {
    setState((s) => ({ ...s, sessionWantToHear: value }));
  }, []);

  const clearSignalNotice = useCallback(() => {
    setState((s) => ({ ...s, signalNotice: null }));
  }, []);

  const toggleTopicSignal = useCallback((peer: AdultProfile, signal: TopicSignal) => {
    setState((s) => {
      const current = s.topicSignalsByPeer[peer.id] ?? [];
      const key = topicSignalKey(signal);
      const exists = current.some((x) => topicSignalKey(x) === key);
      const next = exists
        ? current.filter((x) => topicSignalKey(x) !== key)
        : [...current, signal];
      const notice = exists
        ? null
        : `${peer.handle} 收到提示：有人对「${formatTopicSignal(signal)}」感兴趣`;
      return {
        ...s,
        topicSignalsByPeer: { ...s.topicSignalsByPeer, [peer.id]: next },
        signalNotice: notice,
      };
    });
    analyticsService.track('topic_signal_tapped', {
      peerId: peer.id,
      kind: signal.kind,
    });
  }, []);

  const openHere = useCallback(
    (venueId: string) => {
      if (!canOpenHere(state.usage) && !state.hereOpen) {
        return { ok: false, reason: 'Free daily Here opens used. Try again tomorrow.' };
      }
      const availableUntil = new Date(
        Date.now() + state.presenceMinutes * 60_000,
      ).toISOString();
      const seedTopics =
        state.sessionTopics.length > 0
          ? state.sessionTopics
          : (state.profile?.willingTopics ?? []);
      setState((s) => ({
        ...s,
        activeVenueId: venueId,
        hereOpen: true,
        availableUntil,
        sessionTopics: seedTopics,
        sessionCanShare: s.sessionCanShare || s.profile?.canShare || '',
        sessionWantToHear: s.sessionWantToHear || s.profile?.wantToHear || '',
        usage: s.hereOpen
          ? s.usage
          : { ...s.usage, hereOpensUsed: s.usage.hereOpensUsed + 1 },
      }));
      analyticsService.track('venue_confirmed', { venueId });
      analyticsService.track('presence_started', {
        venueId,
        minutes: state.presenceMinutes,
      });
      void suggestMatches({ topics: seedTopics }, []);
      const handle = (state.profile?.handle || state.profile?.firstName || 'A').slice(0, 8);
      void publishPresence({
        venuePublicId: venueId,
        minutes: state.presenceMinutes,
        topics: seedTopics,
        handle,
      }).then(async (ok) => {
        setLivePresence(ok);
        if (!ok) {
          setLiveAdults([]);
          return;
        }
        const rows = await loadLiveAdults(venueId);
        setLiveAdults(rows);
      });
      return { ok: true };
    },
    [
      state.hereOpen,
      state.presenceMinutes,
      state.profile,
      state.sessionTopics,
      state.usage,
    ],
  );

  const closeHere = useCallback(() => {
    analyticsService.track('presence_ended', {
      venueId: state.activeVenueId ?? undefined,
    });
    void endPresence();
    setLiveAdults([]);
    setLivePresence(false);
    setState((s) => ({
      ...s,
      hereOpen: false,
      activeVenueId: null,
      availableUntil: null,
    }));
  }, [state.activeVenueId]);

  const sendInvite = useCallback(
    async (peer: AdultProfile, signals: TopicSignal[]) => {
      if (state.blockedPeerIds.includes(peer.id)) {
        return { ok: false, reason: 'You blocked this person.' };
      }
      if (state.sessionTopics.length < 1) {
        return { ok: false, reason: 'Pick at least one topic you’re willing to discuss.' };
      }
      const selected =
        signals.length > 0
          ? signals
          : (state.topicSignalsByPeer[peer.id] ?? []);
      if (selected.length < 1) {
        return {
          ok: false,
          reason: 'Tap at least one 愿意聊 or 可以分享 so they know what to talk about.',
        };
      }
      if (!canSendInvite(state.usage)) {
        return { ok: false, reason: 'Free invite limit reached for today.' };
      }
      const venue = venues.find((v) => v.id === peer.venueId);
      const venueName = venue?.name ?? 'Park';

      if (isSupabaseConfigured()) {
        const live = await sendLiveInvite({
          toUserId: peer.id,
          venuePublicId: peer.venueId,
          signals: selected,
        });
        if (!live.ok) return live;
        const connection: Connection = {
          id: live.id,
          peerId: peer.id,
          peerHandle: peer.handle,
          peerFirstName: '',
          venuePublicId: peer.venueId,
          venueName,
          status: 'pending',
          topic: selected.map((s) => s.label).join(' · '),
          signals: selected,
          createdAt: new Date().toISOString(),
          inbound: false,
        };
        setState((s) => ({
          ...s,
          connections: [connection, ...s.connections.filter((c) => c.id !== connection.id)],
          usage: { ...s.usage, invitesUsed: s.usage.invitesUsed + 1 },
          signalNotice: `${peer.handle} 会看到你点的：${selected.map(formatTopicSignal).join('、')}`,
        }));
        analyticsService.track('invitation_sent', {
          peerId: peer.id,
          signalCount: selected.length,
        });
        return { ok: true, connectionId: connection.id };
      }

      const { connection, demoAutoAcceptMs } = matchingService.draftInvite({
        peer,
        signals: selected,
        venueName,
      });
      setState((s) => ({
        ...s,
        connections: [connection, ...s.connections],
        usage: { ...s.usage, invitesUsed: s.usage.invitesUsed + 1 },
        signalNotice: `${peer.handle} 会看到你点的：${selected.map(formatTopicSignal).join('、')}`,
      }));
      analyticsService.track('invitation_sent', {
        peerId: peer.id,
        signalCount: selected.length,
      });
      if (demoAutoAcceptMs) {
        setTimeout(() => {
          setState((s) => ({
            ...s,
            connections: s.connections.map((c) =>
              c.id === connection.id ? { ...c, status: 'accepted' } : c,
            ),
          }));
          analyticsService.track('invitation_accepted', { peerId: peer.id });
        }, demoAutoAcceptMs);
      }
      return { ok: true, connectionId: connection.id };
    },
    [state.blockedPeerIds, state.sessionTopics.length, state.topicSignalsByPeer, state.usage, venues],
  );

  const acceptInvite = useCallback(async (connectionId: string) => {
    if (isSupabaseConfigured() && !isLocalDemoId(connectionId)) {
      const ok = await acceptLiveInvite(connectionId);
      if (!ok) return;
    }
    setState((s) => ({
      ...s,
      connections: s.connections.map((c) =>
        c.id === connectionId ? { ...c, status: 'accepted' } : c,
      ),
    }));
    analyticsService.track('invitation_accepted', { connectionId });
  }, []);

  const startMeet = useCallback(
    async (connectionId: string) => {
      const connection = state.connections.find((c) => c.id === connectionId);
      if (!connection) return null;
      const peer = findInvitePeer(connection.peerId, liveAdults);
      const session = matchingService.draftMeet({ connection, peer });
      if (!session) return null;
      let next = session;
      if (isSupabaseConfigured() && !isLocalDemoId(connectionId)) {
        const mid = await startLiveMeet(connectionId);
        if (mid) next = { ...session, id: mid };
      }
      setState((s) => ({
        ...s,
        meetSession: next,
        usage: { ...s.usage, activeMeets: 1 },
      }));
      analyticsService.track('meet_confirmed', { connectionId });
      return next;
    },
    [state.connections, liveAdults],
  );

  const submitFeedback = useCallback((sessionId: string, result: FeedbackResult) => {
    const liveMeet = isSupabaseConfigured() && !isLocalDemoId(sessionId);
    if (liveMeet && result.wantKeepInTouch) {
      void requestKeepInTouch(sessionId);
    }
    setState((s) => {
      const session = s.meetSession?.id === sessionId ? s.meetSession : null;
      const connection = session
        ? s.connections.find((c) => c.id === session.connectionId)
        : null;

      const contacts =
        liveMeet || !session || !connection
          ? s.contacts
          : matchingService.applyKeepInTouch({
              session,
              connection,
              result,
              existing: s.contacts,
            }).contacts;

      return {
        ...s,
        meetSession: null,
        lastFeedbackAt: new Date().toISOString(),
        usage: { ...s.usage, activeMeets: 0 },
        contacts,
        connections: s.connections.map((c) =>
          session && c.id === session.connectionId
            ? { ...c, status: 'completed' as const }
            : c,
        ),
      };
    });
    // North-star event kept; payload is keep-in-touch only (no rating/notes friction).
    analyticsService.track('usefulness_submitted', {
      wantKeepInTouch: result.wantKeepInTouch,
    });
    if (result.wantKeepInTouch) {
      analyticsService.track('contact_mutual');
    }
  }, []);

  const blockPeer = useCallback((peerId: string) => {
    setState((s) => ({
      ...s,
      blockedPeerIds: s.blockedPeerIds.includes(peerId)
        ? s.blockedPeerIds
        : [...s.blockedPeerIds, peerId],
      connections: s.connections.filter((c) => c.peerId !== peerId),
      contacts: s.contacts.filter((c) => c.peerId !== peerId),
    }));
  }, []);

  const reportPeer = useCallback((peerId: string, reason: string) => {
    analyticsService.track('report_submitted', { peerId, reason });
  }, []);

  const resetDemo = useCallback(() => {
    analyticsService.track('demo_reset');
    setLiveAdults([]);
    setLivePresence(false);
    setState(initialState);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  }, []);

  const deleteAccount = useCallback(async () => {
    analyticsService.track('demo_reset');
    void endPresence();
    const supabase = getSupabase();
    if (supabase) {
      await supabase.rpc('delete_own_account');
      await supabase.auth.signOut();
    }
    setLiveAdults([]);
    setLivePresence(false);
    setState(initialState);
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  }, []);

  const adultsHere = useMemo(
    () =>
      adultsVisibleHere({
        supabaseConfigured: isSupabaseConfigured(),
        venueId: state.activeVenueId,
        liveAdults,
        blockedPeerIds: state.blockedPeerIds,
      }),
    [state.activeVenueId, state.blockedPeerIds, liveAdults],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      ready,
      venues,
      adultsHere,
      remainingHere: remainingHereOpens(state.usage),
      remainingInviteCount: remainingInvites(state.usage),
      setOnboardingStep,
      confirmAge,
      demoLogin,
      appleLogin,
      rememberVenues,
      acceptRules,
      saveProfile,
      setPresenceMinutes,
      setSessionTopics,
      setSessionCanShare,
      setSessionWantToHear,
      toggleTopicSignal,
      clearSignalNotice,
      openHere,
      closeHere,
      sendInvite,
      acceptInvite,
      startMeet,
      submitFeedback,
      blockPeer,
      reportPeer,
      resetDemo,
      deleteAccount,
    }),
    [
      state,
      ready,
      venues,
      adultsHere,
      setOnboardingStep,
      confirmAge,
      demoLogin,
      appleLogin,
      rememberVenues,
      acceptRules,
      saveProfile,
      setPresenceMinutes,
      setSessionTopics,
      setSessionCanShare,
      setSessionWantToHear,
      toggleTopicSignal,
      clearSignalNotice,
      openHere,
      closeHere,
      sendInvite,
      acceptInvite,
      startMeet,
      submitFeedback,
      blockPeer,
      reportPeer,
      resetDemo,
      deleteAccount,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
