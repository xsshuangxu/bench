# Decisions

## 2026-09-13 — Product Bible adopted as source of truth

Checked in Product Bible v0.1. Interfaces: `NoOpAIService` / free `EntitlementService` / bible flag keys. Presence windows 15/30/60; invites framed as 10-minute talks.

## 2026-09-13 — Mock shell before Supabase

Chose a clickable Expo Router mock end-to-end path first so product UX is reviewable on `npm run web` without backend credentials.

## 2026-09-13 — Coarse venue labels only

Demo venues expose area labels only, never lat/lng or peer pins.

## 2026-09-13 — Hard separation from MisD

Bench lives only in `xsshuangxu/bench`. No shared code, env, or identifiers with MisD / `misd-alpha`.

## 2026-09-13 — Empty venue honesty + keep-in-touch

Added a quiet venue with zero adults (never fake activity), presence end-time on Here, mutual keep-in-touch contacts, and local block/report stubs. Analytics uses NoOp and never receives message bodies or coordinates.

## 2026-09-13 — Web demo first, then TestFlight

Ship a static web export for shareable demos (`expo export`, Cloudflare tunnel now, GitHub Pages for permanence). TestFlight waits on Apple Developer + EAS credentials; `eas.json` preview profile targets store/TestFlight.

## 2026-09-13 — Venue coverage without BD; no generic hangouts

Public playgrounds and parent–child play venues may be seeded from open/public datasets (e.g. OSM playgrounds, public park catalogs). Listing a venue does **not** require prior BD, partnership, or operator onboarding. Presence still requires the adult to confirm they are at that coarse venue.

Out of MVP scope: cafés / Starbucks-style hangouts and other non–child-play contexts. Bench stays place-triggered for parents already accompanying children at play venues — not a generic nearby social product.

Venue sponsorship, App Clip entry, and user-created venues remain optional later (feature flags off). They are growth accelerators, not coverage prerequisites.

## 2026-09-13 — Borrow task UX patterns; reject social feed patterns

Reference study of Off the Record informed Bench mock UX, selectively:

**Adopted**
- Single-job steps on Here (confirm venue first; duration on the nearby-people view)
- Searchable venue list with title + type/area subtitle
- Status badges for presence / invite / meet state
- Structured meet cards (window, safety, wrap) instead of open chat
- Settings-style Me rows (account, entitlements, privacy)

**Rejected**
- Public activity feed (“who just checked in”)
- Referral as a primary tab
- Photo/document upload as venue proof
- Expanding beyond Here / Connections / Me

Bench remains a place-triggered task product, not a nearby social network.

## 2026-09-13 — Here: venue first, duration with nearby people

Confirming a play venue is the only first step. Presence duration (15/30/60) lives on the open Here / nearby-adults screen so “where am I?” stays separate from “how long am I open?”.

## 2026-09-13 — Vercel SPA rewrites for static export

Expo static export writes dynamic routes as `[param].html`. Without host rewrites, visiting `/invite/:id` (or refreshing mid-flow) returns Vercel `404: NOT_FOUND`. `vercel.json` maps those paths and falls back safely so the web demo survives deep links.

## 2026-09-14 — Demo unlimited entitlements

During the mock / development shell, `demo_unlimited_entitlements_enabled` stays **on**. Daily Here / invite counters are not enforced so product walkthroughs are not blocked. Documented free-tier ceilings remain in `FREE_LIMITS` for a later paid/free launch; turn the flag off to enforce them.

## 2026-09-14 — Here venue confirm is one tap

Selecting a playground card immediately opens Here. The previous select-then-scroll-to-Confirm pattern buried the CTA under the tab bar on mobile, so “Selected” looked broken. Cards now act as the confirm control, with a sticky Confirm bar as backup.

## 2026-09-14 — Venue cards depth + remove sticky Confirm

Venue pick cards get stronger hierarchy (type label, display name, action strip, press state). The leftover sticky Confirm bar is removed — one-tap card confirm is enough, and Change venue no longer resurfaces a stale Confirm overlay.

## 2026-09-14 — Listing name + intent-first matching (next iteration)

**Bench** stays the working/repo name for now. **Provisional App Store display name: GoodTen** — names the ~10-minute useful face-to-face outcome; ZH subtitle draft「场边十分钟正事」. Full shortlist and rationale: `docs/NAMING-AND-MATCHING.md`. Trademark / store collision check still required before App Store Connect.

Matching for V-next: **present-tense session intents over CV**. Browse shows open window + topic chips + optional soft line; company/title/pedigree stay off the card and unlock only after mutual consent. Sort by intent overlap, never prestige. Goal: useful 10-minute talks without class theater.

## 2026-09-14 — Match topics, not titles; three privacy layers

Core matching change: **do not match identity roles** (VP, owner, full-time parent, sales, engineer, investor). Match **what both sides are willing to discuss now**, time left, and a topic both can enter.

Privacy structure (detail in `docs/NAMING-AND-MATCHING.md`):

1. **Platform-only:** real name, phone/Apple login, 18+, verification internals, account age. Peers only see flat **Identity checked** — no verification tiers.  
2. **Pre-accept:** initial/handle, languages, minutes left, 愿意聊 / 可以分享 / 想听听, Identity checked. No company, title, income, school, LinkedIn, ratings, child data; avatar not required.  
3. **Post-accept:** first name, optional avatar/clothing cue, coarse meet area, optional one-liner, suggested opener. External contacts / full identity / company / LinkedIn only after **mutual keep-in-touch**.

Input rule: every field is drop-off risk — require venue + duration + ≥1 topic; keep share/hear optional and short; prefer chips and “same as last time” over typing.

## 2026-09-14 — Post-meet screen is keep-in-touch only

After a meet, the only required choice is **Keep in touch?** with a short hint that contacts / LinkedIn-style exchange unlock only if **both** say yes. Dropped meet/useful toggles, 1–5 rating, and optional notes from the default feedback screen — they add friction without unlocking the product’s next step. Analytics still fires `usefulness_submitted` with the keep-in-touch boolean; deeper quality surveys can come later as optional, not blocking.

## 2026-09-15 — Willing topics: unlimited + custom

「愿意聊」chips no longer cap at 3–4 selections — pick every preset that fits today. Users can also **Add** a short custom topic (≤40 chars); it joins the chip row and stays selected. Still require ≥1 topic to browse / invite.

## 2026-09-15 — Tap peer topics to tip them (multi)

On **Invite**, tap a peer’s **愿意聊** chips and/or **可以分享** line (multi-select). The peer receives the same tip so the talk is already pointed before meet. Invite requires ≥1 tip; tips travel on the connection into Connections and Meet.

## 2026-09-15 — Here is browse-only; tip only on Invite

Venue list cards show 愿意聊 / 可以分享 as **read-only** scan text. Topic tip multi-select lives only on the Invite confirmation screen — one place to point the talk, no duplicate taps on Here. Goodten steps should only create efficient, high-value chat; drop redundant ops.

## 2026-09-15 — TestFlight prep for GoodTen

Prepare iOS store path before credentials arrive: display name **GoodTen** (one word for App Store), draft bundle `app.goodten.ios`, export-compliance flag, privacy manifest stub, EAS `preview`/`production` scripts. Repo/EAS slug remains `bench`. Actual `eas build` / TestFlight upload still waits on Apple Developer + Expo/`EXPO_TOKEN` + ASC app — see `docs/TESTFLIGHT.md`.

## 2026-09-15 — Listing display name is GoodTen (one word)

App Store / home-screen name locked as **GoodTen** (no space) — reads more like other store brands. Technical IDs stay `goodten` / `app.goodten.ios`. Spoken sense remains “good ten” (~10-minute talk).

## 2026-09-17 — Store honesty: venues are confirm-by-tap (no GPS yet)

Shipping TestFlight/App Store builds still use **mock curated venues** + user tap **I’m here**. There is no `expo-location` / PostGIS ranking in the binary. Product direction remains open-data venue seeds + coarse confirm (+ later nearby ranking); never peer GPS pins. Launch checklist and Review notes: `docs/APP_STORE.md`. Removed unused `NSLocationWhenInUseUsageDescription` until location is actually wired.

## 2026-09-17 — First venue market: Eastvale · Ontario · Norco

Start real coverage in LA metro / Inland Empire West: **Eastvale, Ontario, Norco**. Seed from OSM playgrounds (+ park-name enrichment), client JSON without coordinates, server JSON/SQL with PostGIS points. Demo peers attach to a few named hubs only; most sites honest-empty. Docs: `docs/VENUES-IE-WEST.md`. Next: Supabase nearby API + `expo-location` ranking.

## 2026-09-17 — Venues load from Supabase at runtime

Superseded 2026-09-23: the client no longer fetches `venues_directory`. Runtime list is `nearby_venues` / `search_venues` in a 25 km circle. Bundled IE-West seed is the no-env fallback only. Docs: `docs/SUPABASE-VENUES.md`.

## 2026-09-19 — Here ranks nearby with one foreground fix

First Here visit may request **When In Use** location once, call `nearby_venues` (no `location` column to the client), and still require **I’m here**. Denied/failed location keeps the searchable full list. `expo-updates` is wired so later JS can OTA on the same `0.1.0` runtime. Not in this binary: Sign in with Apple, push, ZIP-as-home, background location.

## 2026-09-19 — Honest titles, indoor chains, live presence RPC

Street-inferred cards use `Playground · {street}` (not a fake Maps POI). Official park names unchanged. Indoor/trampoline chains seeded for Ontario / RC / Corona — no cafés. `0004` writes presence after I’m here and lists other open adults at the same venue; mock peers remain if live publish fails. Sign in with Apple is the next native binary; anonymous auth can unlock two-device tests on this runtime.

## 2026-09-20 — Locators only from tagged OSM objects

HOA tot-lots stay in the list. Extra 地物 copy is allowed only when OpenStreetMap actually has the object:

- named cross-street ≤ 100 m (residential / local highway, not a freeway)
- named `leisure=park` ≤ 80 m
- pool: `leisure=swimming_pool` or `sports_centre`+`sport=swimming`, not `access=private`, ≤ 70 m; untagged-access pools also need ≥ 120 m² so backyard basins drop out
- court: `leisure=pitch` + a known `sport`, ≤ 50 m

If OSM has no pool next to Homecoming Circle, the card does not say pool. Nearby ranking still shows rounded `distance_m` from the phone. Re-seed: `ie_west_venues.sql`. JS distance line can OTA; names update from SQL without a rebuild.

## 2026-09-20 — Place clarity is GPS + sketch, not OSM volunteers

Waiting for people to map HOA pools is not a launch path. Here now:

1. Rank by **meters from this phone** (`nearby_venues.distance_m`) and **keep those meters on search hits**.
2. Draw a **local pad sketch** from `east_m` / `north_m` (relative to the fix). No WGS84 of venues is sent to the client; peers never see the sketch.
3. Official / street titles stay; OSM amenity text is optional extra when a tag already exists.

User still taps I’m here. GPS error 15–40 m cannot auto-pick two pads on the same block — the sketch + meters + tap is the honest picker. Satellite MapKit is the next **native** binary, not this OTA.

If the nearest listed pad is farther than 400 m (or none in range), Here says **no listed playground here** instead of dumping Eastvale · Ontario · Norco. Report stores a server-only point (`report_missing_play`); it does not auto-publish a venue.

## 2026-09-20 — Satellite recognizes listed pads; users never fill the address book

Waiting on user willingness to complete the venue map (OSM volunteers, long-press pin-drop, or “save my GPS”) is the wrong launch path. GoodTen lowers **pick** cost, not **inventory** cost.

**Inventory (ops, not the person standing there)**

- Seed from OSM playgrounds + indoor play chains + operator SQL. Expand bbox the same way.
- Unnamed tot-lots stay listed with `Playground · {street}` / `& {cross}` when a named road is tagged ≤ 100 m. Extra 地物 only from tagged OSM.
- A new HOA with nothing on file is **rare and honest** — empty Here, no invented name, no Eastvale dump.
- `user_created_venues_enabled` stays **off**. `report_missing_play` is an ops queue: offered **only** in a coverage gap (listed pad > 400 m or none), two-step confirm, 80 m / 24 h collapse. Never auto-publishes. Cafés, sidewalks, homes, and “I am standing here” are not GoodTen places.

**Pick (low user cost)**

1. Tap Here → nearby **listed** playgrounds (named parks keep official names).
2. Unnamed pads: street / intersection copy + meters + local sketch (this OTA).
3. **Next native binary:** satellite (Apple Maps on iOS via `expo-maps`, still alpha, not Expo Go, not this TestFlight). Pins are **only** those listed venues. Tap a pin = I’m here. No long-press add, no drag-to-create, no “save this location.”
4. Public playground WGS84 may go to the **confirming user’s device** so MapKit can draw those pins. That is not a peer pin. User GPS and the sketch still never go to other people.

Satellite is a recognition layer on inventory we already trust. It is not a crowd-sourced address book.

## 2026-09-20 — Hybrid MapKit of listed pads; OTA stays crash-safe

`expo-maps` is in the repo (Expo 57 alpha, Apple Maps on iOS, hybrid so streets stay readable). Pins come from `nearby_venue_pins` (`0008`) — public playground WGS84 to **this device only**.

- Tap pin = I’m here (same as the card). `onMapClick` is a no-op. `selectionEnabled` is off. Apple POIs are hidden so a café cannot look tappable.
- Map shows whenever a listed pin is within 1200 m, even if the nearest pad is farther than 400 m. The empty card stays honest; empty-map taps still do not create a venue. No map when nothing listed is within 1200 m.
- TestFlight **7** does not contain `ExpoAppleMaps`. Here lazy-loads the map only after `requireOptionalNativeModule` succeeds, so preview OTA can ship sketch / presence / the gated report without crashing 0.1.0 (7).
- Satellite appears on **0.1.0 (8)** after a native `eas build`. Android / web keep the pad sketch (no Google Maps key).

`user_created_venues_enabled` stays off.

## 2026-09-21 — Public domain for Privacy + Support URLs

App Store needs HTTPS Privacy Policy and Support pages, separate from the Expo web demo. Draft site is `site/`. Preferred hostname **goodten.app** if available; **goodten.com** is already registered by someone else. You buy the name; we attach DNS after. Not a MisD domain.

## 2026-09-23 — goodten.app purchased

Cloudflare Registrar, registrant SHUANG XU. Public pages stay in `site/` on a **separate** Cloudflare Pages project (not the Expo Vercel demo). Listing URLs: `https://goodten.app/privacy` and `https://goodten.app/support` after Pages + custom domain. Mail: `hello@goodten.app` via Email Routing.

## 2026-09-23 — Domain and App Privacy are live

`goodten.app` serves `site/` via Cloudflare Pages. Connect has the two HTTPS URLs and published nutrition labels: precise location, user ID, other user content — App Functionality, linked to identity, not tracking. Email Routing for `hello@` is still on you. Do not submit 1.0 until Sign in with Apple + IPA 9.

## 2026-09-23 — Nearby-only pool; Sign in with Apple in the next IPA

Formal launch still needs Pages on goodten.app plus Apple + HTTPS pages. Inventory expansion can stay parallel SQL.

- Each phone sees a **local** pool (`nearby_venues` / `search_venues`, ~25 km, search limit 20). Matching is still the same `venue_id`. Here no longer downloads `venues_directory` or offers “browse all.”
- `0010` revokes anon directory select so the anon key cannot dump the nation.
- Sign in with Apple is wired (`expo-apple-authentication`, `usesAppleSignIn`). Demo login stays until IPA **9** and you enable Apple on the identifier + Supabase. Do not build that IPA early.
- Client `keepLocalPool` drops any row beyond 25 km. Here search with an empty box no longer returns a seed dump. Open Here refreshes `adults_at_venue` every 15 s (same `venue_id`, no peer pins). Invites stay local until after Apple.

## 2026-09-25 — US OSM inventory; isolation already shipped

Nationwide `leisure=playground` is an **ops SQL** add (`supabase/seeds/us_osm_playgrounds.sql`). It does not change the IPA.

- Phone path stays `nearby_venues` / `search_venues` + 25 km + GIST. Anon still cannot dump `venues_directory`. Here cannot load the US table onto one device.
- Insert-only (`ON CONFLICT DO NOTHING`) so IE-West street-enriched titles are not overwritten.
- First pass is thinner than IE-West locators (no 100 m road / amenity sweep, no indoor chains outside IE). Those are `docs/BACKLOG.md`. Empty OSM holes stay honest.
- Android / Play is evaluated in `docs/ANDROID.md` and is not part of iOS 1.0.

## 2026-09-26 — Lightest store-safe 1.0

Do not block 1.0 on server invites, US locator quality, or Android.

- When Supabase is configured, Here never falls back to mock adults. Invite resolves live `peer_id`s so a real card does not 404.
- Nearby venue cards do not show mock “N adults may be around.”
- `0011_delete_own_account` + Me → Delete account (Apple 5.1.1(v)).
- Listing / Review notes must say: real OSM venues, confirm-by-tap, invite/meet is still a one-phone walkthrough.
- Submit `0.1.0 (10)` after that SQL. Docs: `docs/APP_STORE.md`.

## 2026-09-26 — North star is two adults meeting on topics now

End state: same pad → overlapping 愿意聊 → invite → accept → 10-minute face-to-face → mutual keep-in-touch. Membership only after that loop is real (named slot: 20 free mutual invites). Launch may keep a local auto-accept. The seam is `MatchingService` / `MATCHING_RPC` so Invite / Meet / Feedback are not rewritten. Do not count demo auto-accepts as paid quota. Doc: `docs/MATCHING-LOOP.md`.

## 2026-09-27 — First-open miss is fatal; indoor play is the inventory that must be dense before ads

GoodTen works when the adult is **already** at a place where children are occupied and other GoodTen-shaped adults are also standing there. That place is often a small indoor play room — not a chain, not a flagship, not a famous park. OSM public playgrounds were the first honest layer. They are not the demand layer.

**What belongs in the library**

A venue is in-scope when parents take kids there to play indoors (or trampoline / soft play) long enough for an adult conversation. Size, brand, and city fame do not matter. Cafés, schools, airports, and backyard trampolines stay out.

**Why OSM + “holes as they appear” is not enough**

Commercial indoor rooms are poorly mapped. Big Air Corona was a plaza with no POI. The same is true of ordinary independent indoor playgrounds. The 679-row OSM indoor extract is the tagged/chain slice, not the type. `report_missing_play` is an ops queue **after** a miss. A first-time user who opens Here and does not see the room they are standing in will not report — they will leave. Winning them back costs more than the ad that brought them.

**Rule before marketing**

Do not buy social / ad exposure for a geography until that geography’s **indoor play layer is dense enough that a normal Saturday visit hits a listed pad**. Outdoor OSM tot-lots can stay thinner. Page polish does not fix a missing room.

Fill order, still no Google Places and no user pin-drop:

1. OSM named trampoline / known chains (done: `us_osm_indoor_*.sql`).
2. Operator SQL for parks we verify (done for IE indoor + Big Air Corona; continue as holes appear).
3. **Launch-metro indoor pass before ads** — Inland Empire / the cities we will actually spend on. Independents get a named operator row with a real coordinate, same as Big Air. Then the next metro. Not a nationwide guess list.

Nationwide ads wait on nationwide indoor density. Store 1.0 can still ship as an honest demo; **paid acquisition waits on (3) for that metro.**

## 2026-09-30 — Greater LA indoor pass 2; store submit is the remaining work

The first LA operator file missed live Sky Zone parks whose slugs 403'd (Alhambra, Pico Rivera, Mission Viejo, Thousand Oaks, Ventura) and independents whose suite-level Nominatim failed. Pass 2 adds those with official JSON-LD or street-level Nominatim (87 rows). Palmdale Rockin' Jump is Sky Zone Palmdale (same plaza). Pump It Up Van Nuys and Castle & Crown stay out — no coordinate. Culver City / Moreno Valley Sky Zone pages 404.

Formal launch = App Store 1.0 as an honest demo. Ordered ops: `docs/LAUNCH.md`. Do not block submit on two-device invites or a nationwide indoor sweep.

## 2026-10-06 — Unnamed tot-lots get OSM street locators (MA + TX)

Here in a non-LA city showed three cards all titled Playground + state. The US first pass had no `addr:street`. Same 100 m named-road gate as IE-West now updates those rows to `Playground · {street}` (`us_osm_street_locators_ma.sql`, `us_osm_street_locators_tx_*.sql`). Only rows still named Playground change. Other states reuse `scripts/enrich-us-street-locators.py`. Still no Google Places.

## 2026-10-13 — Two-device invites (no push)

The remaining product gap was not venue inventory. Two phones at the same pad already see each other via `adults_at_venue`. Invite was still `LocalMatchingService` auto-accept on the sender’s phone.

`0013_live_invites.sql` + `lib/invites.ts` send/accept/start/keep-in-touch with the locked `MATCHING_RPC` names. Screens stay. Poll `my_invites` / `my_contacts` every 15s. No push. Auto-accept only when Supabase is off. Paste SQL, then OTA or a new TestFlight. Doc: `docs/MATCHING-LOOP.md`.

## 2026-10-19 — Submit kit after two-phone

SQL + preview OTA + build 10 are done. The remaining human work is one Accept on two TestFlight phones, 6.7" screenshots of that loop, then Connect paste. All listing / review / age-rating blocks live in `docs/SUBMIT.md`. Do not tell Review that demo login still auto-accepts — the store IPA has Supabase on. Ads still wait on indoor density.
