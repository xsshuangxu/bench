# Sign in with Apple — next native binary

**Client is in this repo.** It does **not** work on TestFlight `0.1.0 (8)`.  
Needs: Apple capability on the IPA, then you turn the provider on in dashboards.  
**Do not** `eas build` until the Apple capability is on `app.goodten.ios`.

## Buy / host first (separate)

Privacy + Support HTTPS must be live before Review. Domain is **your** checkout:

- Preferred: [Porkbun — goodten.app](https://porkbun.com/checkout/search?q=goodten.app)
- At-cost backup: [Cloudflare Registrar](https://dash.cloudflare.com/?to=/:account/domains/register)

Do **not** buy `goodten.com` (already registered). After you own `.app`, we attach `site/`.

## You do in Apple + Supabase (this app)

1. [Apple Developer](https://developer.apple.com/account/resources/identifiers/list) → Identifiers → `app.goodten.ios` → enable **Sign In with Apple** → Save.  
2. Certificates, Identifiers & Profiles → **Keys** → create a key with Sign in with Apple. Download the `.p8` once. Note Key ID + Team `FFH3LVT64M`.  
3. Optional Services ID (web callback later): `app.goodten.web` with Sign in with Apple, return URL from Supabase. Not required for the native id_token path.  
4. Supabase → Authentication → Providers → **Apple** → enable. Paste Services ID (or bundle id), Team ID, Key ID, and the `.p8` contents.  
5. Confirm **Anonymous** stays on so TestFlight demo / presence still works if Apple is off.  
6. Tell us when 1–4 are done. Then we `eas build` **0.1.0 (9)** (usesAppleSignIn + plugin).

Never commit the `.p8` or a service_role key.

## What the app does

- `expo-apple-authentication` + `ios.usesAppleSignIn` + config plugin (Expo SDK 57).  
- Login shows Apple’s button when `isAvailableAsync()` is true (real iOS). Demo login stays.  
- `signInWithIdToken({ provider: 'apple', token })` against GoodTen Supabase.  
- Existing anonymous session is not overwritten until Apple succeeds. Presence still uses the current session.  
- Email / name from Apple stay off peer cards. Matching is still `venue_id`.

## App Review note (after IPA 9)

```
Sign in with Apple is the store account path.
Internal TestFlight may still use onboarding “Continue with demo login”.
```
