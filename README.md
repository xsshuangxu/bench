# Bench

**While they play, you connect.**

iOS-first Expo app for short face-to-face business conversations between adults who are **already at a playground**.

- No children’s identity data
- No precise coordinates (coarse venue labels only)
- Mock backend for a clickable demo
- NoOp AI, free entitlements, feature flags default **off**
- Completely separate from MisD

## Stack

- Expo SDK 57 + TypeScript
- Expo Router (file-based navigation)
- Tabs: **Here** / **Connections** / **Me**

## Demo flow

Welcome → 18+ → Login (demo) → Rules → Profile → Here (open venue) → See adults → Invite → Meet → Feedback

## Local web experience

```bash
npm install
cp .env.example .env   # optional; names only
npm run web
```

Then open the URL Expo prints (usually `http://localhost:8081`).

Use **Me → Reset demo** to walk the onboarding flow again.

## Docs

- `docs/PRODUCT.md` — product bible summary
- `docs/MVP.md` — current milestone status
- `docs/ARCHITECTURE.md` — layout
- `docs/DECISIONS.md` — decisions log

## Product notes

| Area | Behavior |
| --- | --- |
| AI | `src/services/ai.ts` NoOpAIService |
| Entitlements | `src/services/entitlements.ts` free adapter |
| Flags | all off in `src/config/featureFlags.ts` (except demo `mock_location_enabled`) |
