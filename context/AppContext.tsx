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
import type {
  AdultProfile,
  Connection,
  FeedbackRating,
  MeetSession,
  OnboardingStep,
  PresenceMinutes,
  UserProfile,
  Venue,
} from '@/types/bench';

const STORAGE_KEY = 'bench.demo.v1';

type AppState = {
  onboardingStep: OnboardingStep;
  ageConfirmed: boolean;
  signedIn: boolean;
  profile: UserProfile | null;
  activeVenueId: string | null;
  hereOpen: boolean;
  presenceMinutes: PresenceMinutes;
  connections: Connection[];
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
  submitFeedback: (sessionId: string, rating: FeedbackRating, note: string) => void;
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
  connections: [],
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
  }, []);

  const setPresenceMinutes = useCallback((minutes: PresenceMinutes) => {
    setState((s) => ({ ...s, presenceMinutes: minutes }));
  }, []);

  const openHere = useCallback(
    (venueId: string) => {
      if (!canOpenHere(state.usage) && !state.hereOpen) {
        return { ok: false, reason: 'Free daily Here opens used. Try again tomorrow.' };
      }
      setState((s) => ({
        ...s,
        activeVenueId: venueId,
        hereOpen: true,
        usage: s.hereOpen
          ? s.usage
          : { ...s.usage, hereOpensUsed: s.usage.hereOpensUsed + 1 },
      }));
      void suggestMatches(
        { topics: state.profile?.topics ?? [] },
        adultsAtVenue(venueId),
      );
      return { ok: true };
    },
    [state.hereOpen, state.profile?.topics, state.usage],
  );

  const closeHere = useCallback(() => {
    setState((s) => ({ ...s, hereOpen: false, activeVenueId: null }));
  }, []);

  const sendInvite = useCallback(
    (peer: AdultProfile, topic: string) => {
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
      setTimeout(() => {
        setState((s) => ({
          ...s,
          connections: s.connections.map((c) =>
            c.id === connection.id ? { ...c, status: 'accepted' } : c,
          ),
        }));
      }, 1200);
      return { ok: true, connectionId: connection.id };
    },
    [state.usage],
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
      return session;
    },
    [state.connections],
  );

  const submitFeedback = useCallback(
    (sessionId: string, _rating: FeedbackRating, _note: string) => {
      setState((s) => {
        const session = s.meetSession?.id === sessionId ? s.meetSession : null;
        return {
          ...s,
          meetSession: null,
          lastFeedbackAt: new Date().toISOString(),
          usage: { ...s.usage, activeMeets: 0 },
          connections: s.connections.map((c) =>
            session && c.id === session.connectionId
              ? { ...c, status: 'completed' }
              : c,
          ),
        };
      });
    },
    [],
  );

  const resetDemo = useCallback(() => {
    setState(initialState);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  }, []);

  const adultsHere = useMemo(
    () => (state.activeVenueId ? adultsAtVenue(state.activeVenueId) : []),
    [state.activeVenueId],
  );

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
