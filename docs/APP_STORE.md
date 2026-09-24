# App Store launch — GoodTen

**Status:** TestFlight `0.1.0` live with GoodTen UI. This doc is the honest launch checklist.  
**ASC:** https://appstoreconnect.apple.com/apps/6812895347  
**Do not reuse MisD Codemagic / MisD store assets.**

---

## 1. How venues work today (honest)

**Current TestFlight / store binary does not precisely auto-detect which playground you are at.**

| Layer | What happens now |
|-------|------------------|
| Venue list | Hard-coded mock seeds in `lib/mockData.ts` (names + coarse area labels) |
| Selection | User searches / browses and taps **I’m here** on a card |
| Presence | App stores that `venue_id` locally; peers are filtered by same mock venue |
| GPS / maps | Foreground **When In Use** on Here. Ranks nearby **listed** venues. IPA 8+: Apple Maps hybrid pins = those venues only; tap pin = I’m here. No peer pins, no user pin-drop inventory |
| Peer display | Mock adults keyed to that venue id; quiet venues show empty honestly |

**Product rule (already decided, not fully built):**

1. Seed public play venues from **open data** later (e.g. OSM playgrounds) — no BD required.  
2. Adult must still **confirm** presence at a **coarse venue label**.  
3. Never share precise coordinates peer-to-peer.  
4. Future: device location + PostGIS “nearby venues” to *rank / filter* the list — still confirm-by-tap, not silent precise identity.

**For App Review / marketing:** Do **not** claim automatic GPS venue recognition. Say users pick/confirm the play venue they are at from a list.

---

## 2. What you prepare (only you can unlock)

### A. Legal & account (Connect)

| Item | Action | Notes |
|------|--------|--------|
| Free Apps Agreement | Confirm **Active** | Already OK if you saw 有效 |
| Paid Apps Agreement | Optional for free MVP | Sign later if IAP |
| DSA / EU trader | Complete if distributing in EU | Red banner on Agreements page |
| Legal entity | Update if Apple asks | Blue banner on Agreements |
| Privacy policy URL | https://goodten.app/privacy | Live. Pasted on App Privacy. Nutrition labels published |
| Support URL | https://goodten.app/support | Live. Pasted on 1.0 version page |
| Sign in with Apple | Enable on `app.goodten.ios` + Supabase Apple provider | Steps: `docs/APPLE-SIGN-IN.md`. Do not build IPA 9 until this is on. |

### B. Listing assets (Distribution → 1.0 Prepare for Submission)

| Item | Spec | Tip |
|------|------|-----|
| App name | **GoodTen** | Already set |
| Subtitle | ≤30 chars | Draft: `场边十分钟正事` or EN `10 minutes while they play` |
| Screenshots | iPhone 6.7" required (others optional) | Capture from TestFlight: Welcome → Here venues → Invite → Meet |
| Description | See draft below | Honest: mock demo / curated venues |
| Keywords | comma-separated | parents,playground,networking,… |
| Category | Social Networking or Lifestyle | Pick one primary |
| Age rating | Questionnaire | 17+ / mature themes as appropriate for adult meetups |
| Copyright | `2026 Shuang Xu` (or your entity) | |
| Build | Attach `0.1.0 (4)` or newer | Same binary can ship if Review notes disclose mock |

### C. Privacy nutrition labels (ASC)

Honest for **current** build:

| Data | Collect? | Linked to identity? | Notes |
|------|----------|---------------------|--------|
| Name / handle | Yes (on-device mock) | Yes when accounts ship | Layer 2/3 |
| Email / Phone | No in mock | — | |
| Precise location | **Yes (foreground, Here only)** | No | Ranks nearby playgrounds. Not shared with peers. User still taps I’m here. |
| Contacts | No | — | Mutual keep-in-touch after meet only |
| Usage / diagnostics | No (NoOp) | No | |

### D. App Review notes (paste into ASC)

```
GoodTen is an early demo for parents already at a play venue.

Demo login: use the onboarding “Continue with demo login” path (no password). Store builds use Sign in with Apple.
Venues: open-data playground list. Foreground location (When In Use) ranks nearby sites. User must tap “I’m here” — no automatic GPS check-in. Coordinates are not shown to other users.
Flow: Welcome → 18+ → Login → Rules → Profile → Here (pick venue) → duration + topic → Invite → Meet → Feedback.
Empty venue: open Here and pick any site with “Quiet right now” (most OSM seeds start empty; demo peers live on a few named hubs like American Heroes Park).
No child profiles. No peer map pins. No real payments.
```

---

## 3. Draft listing copy (EN)

**Name:** GoodTen  

**Subtitle:** `10 min while they play`  

**Promotional text (optional):**  
Short face-to-face business chats for parents already at the playground.

**Description:**

```
GoodTen helps parents who are already at a playground or indoor play venue use a short window—while children play—to start a brief face-to-face business conversation with another open adult nearby.

• Confirm the play venue you’re at (curated list; you tap to confirm)
• Set how long you’re open and what you’re willing to discuss
• Invite for ~10 minutes face-to-face—not a chat app
• No children’s profiles or photos
• No precise peer location pins

This early release uses a mock backend and demo venues so you can try the full flow. Real accounts, live venue data, and device location filtering come later.
```

**Keywords (edit to ≤100 chars):**  
`parents,playground,networking,meetup,founders,caregivers,local`

**ZH subtitle draft:** `场边十分钟正事`

---

## 4. Screenshot shot list (phone)

1. Welcome (GoodTen hero)  
2. Here — venue list (coarse labels visible)  
3. Here — open / topics + nearby adult card  
4. Invite — tip topics  
5. Meet / feedback — 10-minute framing  

Use light mode; avoid MisD branding.

---

## 5. Submit path (when materials ready)

1. Connect → GoodTen → **Distribution** → version **1.0** (or bump marketing version later)  
2. Fill metadata + upload screenshots → Save  
3. Build → select TestFlight build `0.1.0 (4)` (or newer production build)  
4. Answer export compliance if asked (standard encryption / HTTPS only)  
5. **Add for Review** → Submit  

Internal TestFlight is enough QA for this thin MVP; no MisD-scale batch matrix required. Spot-check: onboarding, venue confirm, empty venue, invite, meet, reset demo.

---

## 6. Code hygiene before Review (repo)

- [x] Display name GoodTen in UI + `CFBundleDisplayName`  
- [ ] Remove unused location purpose string until `expo-location` ships (done in companion PR if present)  
- [x] Privacy + Support live on https://goodten.app/privacy and https://goodten.app/support  
- [x] App Privacy labels published (location, user ID, other user content)  
- [ ] Sign in with Apple on the identifier + Supabase provider (`docs/APPLE-SIGN-IN.md`)  
- [ ] Optional: bump `version` to `1.0.0` for store marketing version when you submit 1.0  

---

## 7. Out of scope for first public release

- User-created venues / GPS pin-drop inventory  
- Google Maps on Android (no API key; iOS MapKit first)  
- Phone verify  
- Payments / entitlements enforcement  
- External TestFlight large cohorts  
- Venue BD / sponsorship  
