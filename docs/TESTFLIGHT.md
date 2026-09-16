# TestFlight prep — GoodTen (repo: Bench)

**Status:** Code + EAS profiles ready. Binary build waits on Apple / Expo credentials.  
**Listing name:** GoodTen  
**Bundle ID:** `app.goodten.ios`  
**Apple Team ID:** `FFH3LVT64M`  
**ASC App ID (Apple ID):** `6812895347`  
**SKU:** `goodten-ios`  
**Version:** `0.1.0` (build auto-increments on `production`; `preview` starts at build `1`)

GoodTen is thinner than MisD: mock venue → tip topics → 10-minute meet → mutual keep-in-touch. That should make App Review and TestFlight loops faster once accounts exist.

---

## What this repo already has

| Piece | State |
|-------|--------|
| `eas.json` `preview` → store distribution (TestFlight path) | Ready |
| `eas.json` `production` + submit stubs | Ready |
| Display name **GoodTen** in `app.config.js` | Ready |
| Bundle ID `app.goodten.ios` | Ready (override with `IOS_BUNDLE_ID` if needed) |
| Export compliance `ITSAppUsesNonExemptEncryption: false` | Ready |
| Privacy Manifest (UserDefaults CA92.1) | Ready |
| Icon 1024×1024 | Present |
| npm scripts `eas:build:ios` / `eas:submit:ios` | Ready |

---

## Blockers only you can unlock

1. **Apple Developer Program** ($99/yr) — team membership  
2. **App Store Connect** — create app **GoodTen**, bundle `app.goodten.ios`  
3. **Expo account** — `eas login` or `EXPO_TOKEN`  
4. **First `eas init`** — writes `extra.eas.projectId` (or set `EAS_PROJECT_ID`)

Optional but smoother submit:

- App Store Connect API key (`.p8` + Key ID + Issuer ID)  
- `APPLE_TEAM_ID`, `ASC_APP_ID`

Hand those to the agent / CI and we can run build + submit without interactive login.

---

## One-time setup (on your Mac or here with secrets)

```bash
npm i -g eas-cli
eas login
eas init                    # link / create EAS project for slug `bench`
# Confirm bundle ID app.goodten.ios in the prompt / ASC
```

### App Store Connect checklist

- [ ] New app: **GoodTen**  
- [ ] Bundle ID: `app.goodten.ios`  
- [ ] Primary language: English (or Chinese + EN localization later)  
- [ ] Category: Social Networking or Lifestyle  
- [ ] Age rating: 17+ / mature themes as appropriate for adult meetups  
- [ ] Privacy policy URL (required before external TestFlight)  
- [ ] ZH subtitle draft:「场边十分钟正事」

### Privacy nutrition labels (honest for current mock)

| Data | Collect? | Linked to identity? | Notes |
|------|----------|---------------------|--------|
| Name (first / handle) | Yes (on-device / future account) | Yes when accounts ship | Layer 2/3 only |
| Email / Phone | Not in mock | — | Auth later |
| Precise location | Not shared peer-to-peer | — | Venue confirm only |
| Contacts | No | — | Mutual keep-in-touch only after meet |
| Usage data | NoOp analytics in mock | No | Wire later without message bodies |

---

## Build & ship to TestFlight

```bash
# Internal / external TestFlight binary
npm run eas:build:ios
# → eas build -p ios --profile preview

# After build succeeds
npm run eas:submit:ios
# → eas submit -p ios --profile preview --latest
```

Or with env:

```bash
export EXPO_TOKEN=…
export EAS_PROJECT_ID=…
export APPLE_TEAM_ID=…
export ASC_APP_ID=…
# plus ASC API key env vars if non-interactive submit
npm run eas:build:ios && npm run eas:submit:ios
```

Then in App Store Connect → TestFlight → add internal testers (same team) or external group (needs Beta App Review — usually lighter than full review).

---

## What testers should walk

1. Confirm playground venue  
2. Set open duration + ≥1 愿意聊 topic  
3. Open a peer → tip 愿意聊 / 可以分享 on Invite  
4. Accept → meet cues → end → keep-in-touch only  

No MisD shared infra. Demo entitlements stay unlimited while `demo_unlimited_entitlements_enabled` is on.

---

## After first TF build

1. Trademark / App Store name collision check for **GoodTen**  
2. Turn off demo unlimited entitlements for a “real” free-tier pilot if desired  
3. Wire Supabase + Apple Sign In when you leave the mock shell  
4. Add real privacy policy + support URL before external Testers
