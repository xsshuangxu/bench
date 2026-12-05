# App Store launch — GoodTen

**Status:** Lightest safe 1.0 = honest early demo. Venues + Apple are live. Two-phone invite/accept is `0013` + this client. Block/report + Layer-3 first name need `0014`.  
**ASC:** https://appstoreconnect.apple.com/apps/6812895347  
**Submit binary:** `0.1.0 (10)` after `0011_delete_own_account.sql`; OTA JS after `0013` + `0014`.  
**Do not reuse MisD Codemagic / MisD store assets.**

Do **not** wait on: nationwide street locators, NM/NC/OH outdoor holes, Android, push.  
**Do wait before ads:** indoor play density in the metro you will spend on. A first-open miss at an independent indoor room is permanent churn — see `docs/DECISIONS.md` (2026-09-27). Store 1.0 can still ship; claim two-phone invites only after you have stood at a pad with two TestFlight phones.

North-star loop and the no-rewrite adapter: `docs/MATCHING-LOOP.md`.

---

## 1. How it works today (honest)

| Layer | What happens now |
|-------|------------------|
| Venue list | Supabase `nearby_venues` / `search_venues` (OSM playgrounds, ~25 km, max 80). You tap **I’m here**. |
| GPS / maps | Foreground **When In Use**. Apple Maps pins = listed pads only. No peer pins. No pin-drop inventory. |
| Presence | `open_here_presence` after I’m here. Two phones at the same pad can see each other. |
| Nearby adults | **Live rows only** when Supabase is configured. Empty stays empty. No fake demo parents. |
| Invite → Meet | Live `send_invite` / `accept_invite` / `decline_invite` after `0013`. Demo login without Supabase still auto-accepts on this phone. |
| Block / Report | Live `block_user` / `report_user` after `0014`. Me → Privacy / Support / email. |
| Account | Sign in with Apple or demo login. **Me → Delete account** removes the server user + local session (errors if the RPC fails). |

**For App Review / marketing:** Do **not** claim automatic GPS check-in or “all 50 states complete.” Claim two-phone invites only after a TestFlight pair at the same pad has accepted.

---

## 2. Ops left (you)

Current ordered list: **`docs/LAUNCH.md`**.

1. SQL Editor: `la_indoor_operator.sql` pass 2 (Greater LA indoor upsert).  
2. Confirm `delete_own_account` exists (run `0011` only if it does not).  
3. TestFlight **0.1.0 (10)** if testers are still on build 9.  
4. Connect 1.0: screenshots, subtitle, age rating, attach build 10, Submit.

---

## 3. What you prepare (only you)

### A. Legal & account (Connect)

| Item | Action | Notes |
|------|--------|--------|
| Free Apps Agreement | Confirm **Active** | |
| DSA / EU trader | Complete if distributing in EU | Red banner on Agreements |
| Privacy policy URL | https://goodten.app/privacy | Live; includes Delete account |
| Support URL | https://goodten.app/support | Live |
| Sign in with Apple | Already on `app.goodten.ios` + Supabase | Keep **Anonymous** on |

### B. Listing assets (Distribution → 1.0)

| Item | Spec | Tip |
|------|------|-----|
| App name | **GoodTen** | Already set |
| Subtitle | ≤30 chars | `10 min while they play` or `场边十分钟正事` |
| Screenshots | iPhone 6.7" required | Welcome → Here (nearby list) → I’m here empty/quiet → Invite (demo login) → Meet |
| Description | Draft below | Honest: real venues, demo invite |
| Keywords | ≤100 chars | `parents,playground,networking,meetup,founders,caregivers,local` |
| Category | Social Networking or Lifestyle | Pick one |
| Age rating | Questionnaire | 17+ / mature themes for adult meetups |
| Copyright | `2026 Shuang Xu` (or your entity) | |
| Build | **0.1.0 (10)** | Not build 9 |

### C. Privacy nutrition labels

| Data | Collect? | Linked to identity? | Notes |
|------|----------|---------------------|--------|
| Name / handle | Yes | Yes (Apple / on-device) | Layer 2/3 |
| Email | Apple may provide | Yes | Not shown on peer cards |
| Precise location | **Yes (foreground, Here only)** | Yes (account), **not** to peers | Ranks listed playgrounds |
| Contacts | No | — | Walkthrough keep-in-touch is local only |
| Usage / diagnostics | No (NoOp) | No | |

### D. App Review notes (paste into ASC)

```
GoodTen is an early release for parents already at a play venue.

Sign in with Apple is the store account path. Reviewers may also use onboarding “Continue without Apple” / demo login (no password) to walk Invite → Meet on one phone.

Venues: OpenStreetMap playground list. Foreground location (When In Use) ranks nearby listed sites. User must tap “I’m here” — no automatic GPS check-in. Other users never see coordinates. No peer map pins.

Most pads start empty (“Quiet right now”). That is honest, not a bug. Demo login still has a short invite walkthrough on one device.

Two phones at the same listed pad: both open Here → invite → Connections → Accept (no push yet; poll ~15s). Block and Report are available on the invite screen; Me links to Privacy, Support, and hello@goodten.app.

Account deletion: Me → Delete account. Also described at https://goodten.app/privacy

No child profiles. No payments.
```

---

## 4. Draft listing copy (EN)

**Name:** GoodTen  

**Subtitle:** `10 min while they play`  

**Promotional text (optional):**  
Short face-to-face business chats for parents already at the playground.

**Description:**

```
GoodTen helps parents who are already at a playground or indoor play venue use a short window—while children play—to start a brief face-to-face business conversation with another open adult nearby.

• Confirm the play venue you’re at from nearby listed sites (you tap I’m here)
• Set how long you’re open and what you’re willing to discuss
• Walk a ~10-minute face-to-face invite — not a chat app
• No children’s profiles or photos
• No precise peer location pins

This early release lists public playgrounds from open data and ranks them with your location. You still confirm by tap. Two adults already at the same listed pad can invite and accept on their phones. You can also try the invite walkthrough with demo login on one device.

Account deletion: Me → Delete account. Privacy and support: https://goodten.app/privacy · https://goodten.app/support
```

**ZH subtitle draft:** `场边十分钟正事`

---

## 5. Screenshot shot list (phone)

1. Welcome (GoodTen hero)  
2. Here — nearby list (coarse labels + meters)  
3. Here — quiet / empty pad after I’m here  
4. Invite — topic tips (demo login)  
5. Meet / feedback — 10-minute framing  

Use light mode; avoid MisD branding.

---

## 6. Submit path

1. Connect → GoodTen → **Distribution** → version **1.0**  
2. Fill metadata + screenshots → Save  
3. Build → select **0.1.0 (10)**  
4. Export compliance: HTTPS / standard encryption only (`ITSAppUsesNonExemptEncryption` is false)  
5. **Add for Review** → Submit  

Spot-check on the phone: Apple login, demo login, Here nearby, I’m here empty, Delete account, demo invite walkthrough.

---

## 7. Code hygiene

- [x] Display name GoodTen  
- [x] Privacy + Support on goodten.app  
- [x] App Privacy labels  
- [x] Sign in with Apple  
- [x] Nearby OSM venues + no directory dump  
- [x] No fake nearby adults when Supabase is on  
- [x] Delete account (Me + `0011`; client surfaces RPC failures)  
- [x] Block / Report server path (`0014`) + Me Privacy/Support links  
- [x] Decline invite + accept/meet error UX  
- [ ] Paste `0013` + `0014` in Supabase if not already (see `docs/LAUNCH.md`)  
- [ ] Attach build **10** in Connect (see `docs/LAUNCH.md`)  
- [ ] Optional: marketing version `1.0.0` later  

---

## 8. Out of scope for this public release

- Two-device invite / push  
- User-created venues / GPS pin-drop  
- Android / Play  
- Phone verify / payments  
- Nationwide street locators, NM/NC/OH outdoor backfill  
- Nationwide indoor completeness (ads wait on launch-metro indoor density, not this IPA)  
