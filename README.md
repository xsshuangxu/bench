# Bench

**While they play, you connect.**

iOS-first Expo app for short face-to-face business conversations between adults who are **already at a playground**.

- No children’s identity data
- No precise coordinates (coarse venue labels only)
- Mock backend for a clickable demo
- NoOp AI, free entitlements, NoOp analytics, feature flags default **off** (demo `mock_location_enabled` on)
- Completely separate from MisD

## Stack

- Expo SDK 57 + TypeScript + Expo Router
- Tabs: **Here** / **Connections** / **Me**

## Demo flow

Welcome → 18+ → Login (demo) → Rules → Profile → Here (15/30/60 + end time) → Invite (10 min) → Meet → Feedback (meet / useful / keep in touch)

Try **American Heroes Park** (Eastvale) for demo peers nearby, or any quiet/`City Playground` row for an honest empty venue.

## Try it

**Live web demo (session tunnel):**  
https://mechanics-schemes-programmer-investigated.trycloudflare.com

**Permanent URL (after you enable Pages once):**  
https://xsshuangxu.github.io/bench/  
→ GitHub → Settings → Pages → branch `gh-pages` / root → Save  
Details: [`docs/DEPLOY.md`](docs/DEPLOY.md)

## Run locally

```bash
npm install
cp .env.example .env   # optional; names only
npm run web
npm run typecheck
npm test
```

**Me → Reset demo** replays onboarding.

## Docs

- `docs/PRODUCT-BIBLE.md` — product source of truth
- `docs/MVP.md` — milestone status
- `docs/ARCHITECTURE.md` — layout
- `docs/DECISIONS.md` — decisions
- `docs/PRIVACY-DATA-MAP.md` — what we never collect
- `supabase/migrations/0001_init.sql` — schema draft (not applied)

## When we need you

**For permanent web link:** enable GitHub Pages on `gh-pages` (see above).

**For TestFlight (GoodTen):** Apple Developer + Expo/`EXPO_TOKEN` (+ ASC app). Prep checklist: [`docs/TESTFLIGHT.md`](docs/TESTFLIGHT.md). **App Store launch checklist:** [`docs/APP_STORE.md`](docs/APP_STORE.md). Quick deploy notes: [`docs/DEPLOY.md`](docs/DEPLOY.md).

**For Milestone 1 backend:** Supabase URL + anon key (`.env` only, never commit secrets).
