# Bench Product Bible

Canonical product source of truth lives in this file for the Bench repo.

**Working name:** Bench  
**Tagline:** While they play, you connect. / 他们玩的时候，你连接。  
**Platform:** iOS first, Android-ready  
**Relation to MisD:** NONE — separate product, repo, infra, brand, data, and agents.

Full bible content is versioned here as development proceeds. See also:

- `docs/MVP.md` — current mock shell + Milestone 0 status
- `docs/DECISIONS.md` — material engineering decisions
- `docs/ARCHITECTURE.md` — modular layout

## Hard rules

- Never expose one user’s exact coordinates to another user.
- Store no child names, photos, birth dates, schools, or profiles.
- Keep AI outside all critical V1 flows (`NoOpAIService` until flags on).
- Feature flags default **false** (except demo `mock_location_enabled`).
- Repo boundary: only `xsshuangxu/bench` — never touch MisD / `misd-alpha`.
