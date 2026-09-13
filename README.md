# Bench

iOS-first Expo app for short face-to-face business conversations between adults who are **already at a playground**.

- No children’s identity data
- No precise coordinates (coarse venue labels only)
- Mock backend for a clickable demo
- NoOp AI, free entitlements, feature flags default **off**

## Stack

- Expo SDK 57 + TypeScript
- Expo Router (file-based navigation)
- Tabs: **Here** / **Connections** / **Me**

## Demo flow

Welcome → 18+ → Login (demo) → Rules → Profile → Here (open venue) → See adults → Invite → Meet → Feedback

## Local web experience

```bash
npm install
npm run web
```

Then open the URL Expo prints (usually `http://localhost:8081`).

### Reset

Use **Me → Reset demo** to walk the onboarding flow again.

## Product notes

| Area | Behavior |
| --- | --- |
| AI | `lib/ai.ts` NoOp until `aiMatchmaking` flag is on |
| Entitlements | Free daily Here opens + invites (`lib/entitlements.ts`) |
| Flags | All off in `lib/featureFlags.ts` |
