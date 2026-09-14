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
import { adultsAtVenue, MOCK_VENUES } from '@/lib/mockData';
import { analyticsService } from '@/src/services/analytics';
import type {
  AdultProfile,
  Connection,
  Contact,
  FeedbackResult,
  MeetSession,
  OnboardingStep,
  PresenceMinutes,
  UserProfile,
  Venue,
} from '@/types/bench';

const STORAGE_KEY = 'bench.demo.v2';

type AppState = {
  onboardingStep: OnboardingStep;
  ageConfirmed: boolean;
  signedIn: boolean;
  profile: UserProfile | null;
  activeVenueId: string | null;
  hereOpen: boolean;
  presenceMinutes: PresenceMinutes;
  availableUntil: string | null;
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
  acceptRules: () => void;
  saveProfile: (profile: UserProfile) => void;
  setPresenceMinutes: (minutes: PresenceMinutes) => void;
  openHere: (venueId: string) => { ok: boolean; reason?: string };
  closeHere: () => void;
  sendInvite: (
    peer: AdultProfile,
    topic: string,
  ) => { ok: boolean; reason?: string; connectionId?: string };
  acceptInvite: (connectionId: string) => void;
  startMeet: (connectionId: string) => MeetSession | null;
  submitFeedback: (sessionId: string, result: FeedbackResult) => void;
  blockPeer: (peerId: string) => void;
  reportPeer: (peerId: string, reason: string) => void;
  resetDemo: () => void;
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
  connections: [],
  contacts: [],
  blockedPeerIds: [],
  meetSession: null,
  usage: defaultUsage,
  lastFeedbackAt: null,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          setState({ ...initialState, ...(JSON.parse(raw) as Partial<AppState>) });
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
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [ready, state]);

  const setOnboardingStep = useCallback((step: OnboardingStep) => {
    setState((s) => ({ ...s, onboardingStep: step }));
  }, []);

  const confirmAge = useCallback(() => {
    setState((s) => ({ ...s, ageConfirmed: true, onboardingStep: 'login' }));
  }, []);

  const demoLogin = useCallback(() => {
    setState((s) => ({ ...s, signedIn: true, onboardingStep: 'rules' }));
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
      // If Already Here, changing duration restarts the presence window.
      availableUntil: s.hereOpen
        ? new Date(Date.now() + minutes * 60_000).toISOString()
        : s.availableUntil,
    }));
  }, []);

  const openHere = useCallback(
    (venueId: string) => {
      if (!canOpenHere(state.usage) && !state.hereOpen) {
        return { ok: false, reason: 'Free daily Here opens used. Try again tomorrow.' };
      }
      const availableUntil = new Date(
        Date.now() + state.presenceMinutes * 60_000,
      ).toISOString();
      setState((s) => ({
        ...s,
        activeVenueId: venueId,
        hereOpen: true,
        availableUntil,
        usage: s.hereOpen
          ? s.usage
          : { ...s.usage, hereOpensUsed: s.usage.hereOpensUsed + 1 },
      }));
      analyticsService.track('venue_confirmed', { venueId });
      analyticsService.track('presence_started', {
        venueId,
        minutes: state.presenceMinutes,
      });
      void suggestMatches(
        { topics: state.profile?.topics ?? [] },
        adultsAtVenue(venueId),
      );
      return { ok: true };
    },
    [state.hereOpen, state.presenceMinutes, state.profile?.topics, state.usage],
  );

  const closeHere = useCallback(() => {
    analyticsService.track('presence_ended', {
      venueId: state.activeVenueId ?? undefined,
    });
    setState((s) => ({
      ...s,
      hereOpen: false,
      activeVenueId: null,
      availableUntil: null,
    }));
  }, [state.activeVenueId]);

  const sendInvite = useCallback(
    (peer: AdultProfile, topic: string) => {
      if (state.blockedPeerIds.includes(peer.id)) {
        return { ok: false, reason: 'You blocked this person.' };
      }
      if (!canSendInvite(state.usage)) {
        return { ok: false, reason: 'Free invite limit reached for today.' };
      }
      const venue = MOCK_VENUES.find((v) => v.id === peer.venueId);
      const connection: Connection = {
        id: `c-${Date.now()}`,
        peerId: peer.id,
        peerName: peer.displayName,
        venueName: venue?.name ?? 'Park',
        status: 'pending',
        topic,
        createdAt: new Date().toISOString(),
      };
      setState((s) => ({
        ...s,
        connections: [connection, ...s.connections],
        usage: { ...s.usage, invitesUsed: s.usage.invitesUsed + 1 },
      }));
      analyticsService.track('invitation_sent', { peerId: peer.id });
      setTimeout(() => {
        setState((s) => ({
          ...s,
          connections: s.connections.map((c) =>
            c.id === connection.id ? { ...c, status: 'accepted' } : c,
          ),
        }));
        analyticsService.track('invitation_accepted', { peerId: peer.id });
      }, 1200);
      return { ok: true, connectionId: connection.id };
    },
    [state.blockedPeerIds, state.usage],
  );

  const acceptInvite = useCallback((connectionId: string) => {
    setState((s) => ({
      ...s,
      connections: s.connections.map((c) =>
        c.id === connectionId ? { ...c, status: 'accepted' } : c,
      ),
    }));
  }, []);

  const startMeet = useCallback(
    (connectionId: string) => {
      const connection = state.connections.find((c) => c.id === connectionId);
      if (!connection) return null;
      const session: MeetSession = {
        id: `m-${Date.now()}`,
        connectionId,
        peerName: connection.peerName,
        venueName: connection.venueName,
        topic: connection.topic,
        startedAt: new Date().toISOString(),
        durationMinutes: 10,
      };
      setState((s) => ({
        ...s,
        meetSession: session,
        usage: { ...s.usage, activeMeets: 1 },
      }));
      analyticsService.track('meet_confirmed', { connectionId });
      return session;
    },
    [state.connections],
  );

  const submitFeedback = useCallback((sessionId: string, result: FeedbackResult) => {
    setState((s) => {
      const session = s.meetSession?.id === sessionId ? s.meetSession : null;
      const connection = session
        ? s.connections.find((c) => c.id === session.connectionId)
        : null;

      let contacts = s.contacts;
      if (result.wantKeepInTouch && connection) {
        const exists = contacts.some((c) => c.peerId === connection.peerId);
        if (!exists) {
          contacts = [
            {
              peerId: connection.peerId,
              peerName: connection.peerName,
              venueName: connection.venueName,
              topic: connection.topic,
              createdAt: new Date().toISOString(),
            },
            ...contacts,
          ];
        }
      }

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
    analyticsService.track('usefulness_submitted', {
      rating: result.rating,
      didMeet: result.didMeet,
      wasUseful: result.wasUseful,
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
    setState(initialState);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  }, []);

  const adultsHere = useMemo(() => {
    if (!state.activeVenueId) return [];
    return adultsAtVenue(state.activeVenueId).filter(
      (a) => !state.blockedPeerIds.includes(a.id),
    );
  }, [state.activeVenueId, state.blockedPeerIds]);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      ready,
      venues: MOCK_VENUES,
      adultsHere,
      remainingHere: remainingHereOpens(state.usage),
      remainingInviteCount: remainingInvites(state.usage),
      setOnboardingStep,
      confirmAge,
      demoLogin,
      acceptRules,
      saveProfile,
      setPresenceMinutes,
      openHere,
      closeHere,
      sendInvite,
      acceptInvite,
      startMeet,
      submitFeedback,
      blockPeer,
      reportPeer,
      resetDemo,
    }),
    [
      state,
      ready,
      adultsHere,
      setOnboardingStep,
      confirmAge,
      demoLogin,
      acceptRules,
      saveProfile,
      setPresenceMinutes,
      openHere,
      closeHere,
      sendInvite,
      acceptInvite,
      startMeet,
      submitFeedback,
      blockPeer,
      reportPeer,
      resetDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
