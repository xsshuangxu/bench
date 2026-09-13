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

Try **Willow Path Play Spot** for an honest empty venue.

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

To start Milestone 1 (real auth/backend), please provide when ready:

1. Apple Developer access for Sign in with Apple  
2. Supabase project URL + anon key (values for `.env`, never commit secrets)  
3. Whether EAS builds should use a personal or org account  

Until then, the mock shell stays the runnable path.
