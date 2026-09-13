# Bench

**While they play, you connect.**

iOS-first Expo app for short face-to-face business conversations between adults who are **already at a playground**.

- No children’s identity data
- No precise coordinates (coarse venue labels only)
- Mock backend for a clickable demo
- NoOp AI, free entitlements, feature flags default **off** (demo `mock_location_enabled` on)
- Completely separate from MisD

## Stack

- Expo SDK 57 + TypeScript
- Expo Router
- Tabs: **Here** / **Connections** / **Me**

## Demo flow

Welcome → 18+ → Login (demo) → Rules → Profile → Here (pick 15/30/60 + venue) → Adults → Invite (10 min) → Meet → Feedback

## Run locally

```bash
npm install
cp .env.example .env   # optional; names only
npm run web
```

Open the URL Expo prints (usually `http://localhost:8081`).

```bash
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

## Next

Milestone 1: Apple auth + profile CRUD + RLS (after mock shell validation).
