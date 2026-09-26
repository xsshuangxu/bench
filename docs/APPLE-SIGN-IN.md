# Sign in with Apple

Live on TestFlight `0.1.0 (9)`. Next store binary is **0.1.0 (10)** (delete account).  
Capability is already on `app.goodten.ios`.

## Domain (live)

- https://goodten.app/privacy  
- https://goodten.app/support  

Already pasted in App Store Connect. Nutrition labels published. Do **not** buy `goodten.com`.

## You do in Apple + Supabase (this app)

1. [Apple Developer](https://developer.apple.com/account/resources/identifiers/list) → Identifiers → `app.goodten.ios` → enable **Sign In with Apple** → Save.  
2. Certificates, Identifiers & Profiles → **Keys** → create a key with Sign in with Apple. Download the `.p8` once. Note Key ID + Team `FFH3LVT64M`.  
3. Optional Services ID (web callback later): `app.goodten.web` with Sign in with Apple, return URL from Supabase. Not required for the native id_token path.  
4. Supabase → Authentication → Providers → **Apple** → enable. Paste Services ID (or bundle id), Team ID, Key ID, and the `.p8` contents.  
5. Confirm **Anonymous** stays on so TestFlight demo / presence still works if Apple is off.  
6. Apple + Anonymous are on. Next binary is **0.1.0 (10)** (delete-account + honest nearby).

Never commit the `.p8` or a service_role key.

## What the app does

- `expo-apple-authentication` + `ios.usesAppleSignIn` + config plugin (Expo SDK 57).  
- Login shows Apple’s button when `isAvailableAsync()` is true (real iOS). Demo login stays.  
- `signInWithIdToken({ provider: 'apple', token })` against GoodTen Supabase.  
- Existing anonymous session is not overwritten until Apple succeeds. Presence still uses the current session.  
- Email / name from Apple stay off peer cards. Matching is still `venue_id`.

Account deletion: Me → Delete account (`0011_delete_own_account.sql`). Required before store Review.

## App Review note

```
Sign in with Apple is the store account path.
Reviewers may still use onboarding “Continue with demo login”.
Delete account: Me → Delete account.
```
