# Bench Product Bible

Canonical copy of the Product Bible used by this repository.

**Version:** 0.1  
**Working / repo name:** Bench  
**Provisional listing name:** GoodTen  
**Tagline:** While they play, you connect. / 他们玩的时候，你连接。  
**Platform:** iOS first, Android-ready  
**Relation to MisD:** NONE

The full Product Bible v0.1 text (sections 0–20) is the source of truth for milestones, privacy, AI boundaries, data model, and UX. Keep implementing against it.

## Immediate checklist status

| # | Item | Status |
|---|------|--------|
| 1 | Operate only in `xsshuangxu/bench` | Done |
| 2 | Expo TS + Router scaffold named Bench | Done |
| 3 | Clickable mock path with seed venues/peers | Done |
| 4 | Tabs: Here / Connections / Me | Done |
| 5 | NoOp AI + free entitlements + flags default off | Done |
| 6 | `.env.example` + README (`npm install` / `npm run web`) | Done |
| 7 | Push to `main` | Done |

## Hard rules (always)

1. Never expose exact coordinates between users
2. Store no child identity data
3. Core flows work with every AI provider disabled (`NoOpAIService`)
4. Feature flags typed; default `false` (demo `mock_location_enabled` may be true)
5. No secrets in git
6. Never touch MisD / `misd-alpha`

See also: `docs/MATCHING-LOOP.md` (end-state loop), `docs/MVP.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/PRIVACY-DATA-MAP.md`.
