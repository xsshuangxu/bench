# Android / Play Store — evaluation (not building now)

**Decision:** iOS / TestFlight / App Store first. Android is a later platform, not a launch blocker.

## Necessity

| Question | Answer |
|----------|--------|
| Do we need Play Store to ship GoodTen 1.0? | **No.** Store account path is Sign in with Apple. Current testers are on TestFlight. |
| Who is blocked? | Android parents cannot confirm a venue or match. Website only. |
| When it becomes necessary | When you want Android testers in the same IE-West / US pads, or Play is a listing requirement you actually care about. |

Play is not required for Apple Review. Building it now would split login, maps, and store paperwork without unblocking the iOS launch you just verified.

## What already exists in this repo

- Expo Android package draft: `app.goodten.android`
- Adaptive icons
- `expo start --android` / Expo Go style local run
- Same JS Here list (nearby RPC) would work once a binary has the Supabase env

That is a **dev sketch**, not a Play listing.

## What a Play Store 1.0 actually needs

| Work | Why it is extra vs iOS |
|------|-------------------------|
| **Account** | Sign in with Apple is iOS-only. Play needs Google Sign-In (and/or keep demo + anonymous). New Supabase provider, SHA-1 / Play App Signing fingerprints, store disclosure. |
| **Maps** | Satellite is Apple Maps on iOS. Android has no Google Maps key; Here falls back to the pad sketch. A Play build that claims “see the playground” on a map needs a Maps SDK key, billing, and the same pin rules (listed pads only, tap = I’m here, no pin-drop). |
| **Native binary** | `eas build -p android` (AAB), Play Console app, package `app.goodten.android`, signing, Data safety form, content rating, store listing, 12+ / privacy URL (same goodten.app). |
| **Parity QA** | Nearby 25 km, I’m here, presence, no peer pins — re-verify on a Pixel. Location permission copy is a different Play string. |
| **Not reusable from Apple** | TestFlight, `usesAppleSignIn`, MapKit, ASC 6812895347. |

## Size of the change (technical, not a calendar)

- **Small (already in JS):** venue RPC, confirm-by-tap, presence, nearby isolation.  
- **Medium:** Google Sign-In + Supabase; EAS Android profile + Play Console + Data safety.  
- **Medium / sharp edges:** Google Maps (or stay sketch-only and say so honestly on Play).  
- **Do not do:** ship a Play listing that implies Apple login or iOS satellite.

**Honest Play 1.0 options**

1. **Sketch-only Android** — same nearby list + I’m here, no satellite. Smaller. Listing must not promise a map.  
2. **Map parity** — Google Maps key + same pin contract as iOS. More store and billing work.

Recommend (1) if you only need Android friends in the same pads; (2) if Play screenshots must match iPhone.

## Recommendation

Keep Android on this backlog until iOS 1.0 is submitted or you have a named Android tester cohort. The US OSM SQL helps Android later the same way it helps iPhone — no second inventory.
