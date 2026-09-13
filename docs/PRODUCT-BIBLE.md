# Bench — Product Bible（产品圣经）

**Version:** 0.1  
**Status:** Source of truth for Bench development  
**Working name:** Bench  
**Tagline:** While they play, you connect. / 他们玩的时候，你连接。  
**Platform:** iOS first, Android-ready  
**Relation to MisD:** NONE. Completely separate product, repo, infra, brand, data, and agents.

See `docs/MVP.md` for current implementation status against this bible.

The full Product Bible v0.1 is the governing document for milestones, privacy rules, AI boundaries, data model, and the mock-shell → TestFlight path. Keep this file as the repo source of truth; update `docs/DECISIONS.md` when material choices diverge temporarily for demos.

## Immediate checklist (done in mock shell)

1. Operate only in `xsshuangxu/bench` — never MisD / `misd-alpha`
2. Expo + TypeScript + Expo Router scaffold named Bench
3. Clickable mock path: onboarding → Here → invite → meet → feedback
4. Tabs: Here / Connections / Me
5. NoOp AI + free entitlements + flags default off
6. `.env.example` + README with `npm install` / `npm run web`
7. Pushed to `main`

## Hard rules (always)

- Never expose exact coordinates between users
- Store no child identity data
- Core flows work with every AI provider disabled
- Feature flags typed; default false (demo `mock_location_enabled` may be true)
- No secrets in git
