import { Platform } from 'react-native';

import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type AppleSignInResult =
  | { ok: true; firstName?: string }
  | { ok: false; cancelled?: boolean; reason: string };

export async function isAppleAuthAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    const AppleAuthentication = await import('expo-apple-authentication');
    return AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Native Sign in with Apple → Supabase id_token.
 * Needs ios.usesAppleSignIn + the next IPA, and Apple enabled in Supabase.
 * Does not fall back to anonymous. Demo login stays a separate path.
 */
export async function signInWithApple(): Promise<AppleSignInResult> {
  if (Platform.OS !== 'ios') {
    return { ok: false, reason: 'Sign in with Apple is iOS only.' };
  }

  let AppleAuthentication: typeof import('expo-apple-authentication');
  try {
    AppleAuthentication = await import('expo-apple-authentication');
  } catch {
    return { ok: false, reason: 'Apple Sign In is not in this binary yet.' };
  }

  const available = await AppleAuthentication.isAvailableAsync();
  if (!available) {
    return { ok: false, reason: 'Sign in with Apple is not available on this device.' };
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) {
      return { ok: false, reason: 'Apple did not return an identity token.' };
    }

    const given = credential.fullName?.givenName?.trim();

    if (!isSupabaseConfigured()) {
      return { ok: true, firstName: given || undefined };
    }

    const supabase = getSupabase();
    if (!supabase) {
      return { ok: false, reason: 'Accounts are not configured yet.' };
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });
    if (error) {
      return {
        ok: false,
        reason: 'Apple signed in, but the account service is not ready. Use demo login for this TestFlight.',
      };
    }

    return { ok: true, firstName: given || undefined };
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'ERR_REQUEST_CANCELED') {
      return { ok: false, cancelled: true, reason: 'Canceled' };
    }
    return { ok: false, reason: 'Could not finish Sign in with Apple.' };
  }
}
