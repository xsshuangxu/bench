# Bench — Product Bible（产品圣经）

**Version:** 0.1  
**Status:** Source of truth for Bench development  
**Working / repo name:** Bench  
**Provisional listing name:** GoodTen（暂定上架名 — 见 `docs/NAMING-AND-MATCHING.md`）  
**Tagline:** While they play, you connect. / 他们玩的时候，你连接。  
**Platform:** iOS first, Android-ready  
**Relation to MisD:** NONE. Completely separate product, repo, infra, brand, data, and agents.

---

## 0. Instructions to the coding agent

Read this entire document before writing code.

Build the shortest safe path from:

> “I am already at a playground and open to a business conversation”

to:

> “I met another nearby parent for a useful 10-minute conversation.”

Do **not** turn this into a broad parent social network.

### Development rules

1. Implement one milestone at a time; keep every milestone runnable.
2. Do not invent features outside the MVP.
3. Never expose one user’s exact coordinates to another user.
4. Store no child names, photos, birth dates, schools, or profiles.
5. Keep AI outside all critical V1 flows. Product must work when every AI provider is disabled.
6. Keep external services behind typed interfaces so providers can be replaced later.
7. Use database migrations, Row Level Security, feature flags, and separate dev/staging/production from the beginning.
8. Never commit secrets. Provide `.env.example` with variable names only.
9. After every milestone: lint, typecheck, tests, and relevant build.
10. Record material decisions in `docs/DECISIONS.md`.
11. Use Git branches and small commits. No destructive history rewrites.
12. Before marking a milestone complete: changed files, test output, known limitations, next milestone.

### Hard separation from MisD

- Repo: only `xsshuangxu/bench`
- Never read/write `misd-alpha` / MisD code, env, Vercel, Supabase, EAS, or secrets
- No shared bundle IDs, domains, analytics projects, or Apple App IDs
- If unsure whether something is MisD-related: do not touch it

---

## 1. Product definition

### One-sentence positioning

An immediate, place-triggered business connection tool for parents who are already accompanying their children at a playground or indoor play venue.

### Core promise

> While they play, you connect.

Converts a fragmented 15–60 minute waiting period into the possibility of one useful, serious, in-person business conversation.

### Job to be done

When I am already at a playground, indoor play center, trampoline park, or similar venue and my child is safely occupied, help me discover whether another parent in the same public space is currently open to a short business-oriented conversation, so I can use otherwise idle time to exchange ideas, knowledge, introductions, or opportunities.

### Trigger and outcome

Trigger: “I am already here, I have a short period of availability, and I am open to meeting another serious adult in this public place.”

The product does **not** promise a deal, lead, job, investment, or sale. It promises a safe and efficient opportunity to initiate a real conversation with another willing adult.

### Venue coverage (MVP)

Public playgrounds and parent–child play venues are listed from open/public data plus operator SQL for indoor rooms OSM never mapped — **no prior BD or venue partnership required**, and **no user pin-drop**. A venue is in-scope when parents take kids there to play long enough for an adult conversation (chain size does not matter). Adults still confirm presence at a coarse venue label. Cafés and other non–play hangouts are out of scope so Bench does not become a generic nearby social app. Paid ads wait until the spend metro’s indoor layer is dense; a first-open miss is treated as permanent churn. Satellite maps show **already listed** pads so the adult can recognize them; they never save the current GPS point as a venue.

### UX posture (MVP)

Here is a short task funnel (**confirm play venue first** → set duration + ≥1 topic chip on the nearby-adults screen → invite), not a social feed. Status badges and structured meet cards keep coordination readable. Tabs stay **Here / Connections / Me**. No public activity wall and no referral tab in MVP.

### Matching & privacy (V-next locked in design)

**Match topics and willingness now — not identity roles** (VP, owner, full-time parent, sales, engineer, investor). Browse shows handle · time left · languages · 愿意聊 / 可以分享 / 想听听 · flat **Identity checked**. Company, title, income, school, LinkedIn, ratings, and child data stay off the card. After mutual accept: first name, optional clothing cue, coarse meet area, suggested opener. External contacts unlock only after **mutual keep-in-touch**. Detail: `docs/NAMING-AND-MATCHING.md`, `docs/PRIVACY-DATA-MAP.md`.

### Effective session

1. User enters a verified venue context.
2. User sees truthful current availability.
3. One user sends a short invitation.
4. The other explicitly accepts.
5. They identify each other safely in the public venue.
6. Both privately choose whether to keep in touch; contacts unlock only if mutual.

---

## 2–19

Full philosophy, MVP scope, stack, presence, matching, data model, privacy, analytics, entitlements, milestones, UI principles, decision filter, and identifiers are maintained in this bible. See also:

- `docs/MVP.md` — current milestone status
- `docs/ARCHITECTURE.md` — modular layout
- `docs/DECISIONS.md` — material decisions
- `docs/PRIVACY-DATA-MAP.md` — data we never collect

### Primary tabs (≤3)

1. **Here** — venue, presence, available adults  
2. **Connections** — temporary sessions + mutual contacts  
3. **Me** — profile, settings, privacy, safety, deletion  

### AI (V1)

Ship `AIService` + `NoOpAIService`. Matching V1 is deterministic, not AI.

```ts
export interface AIService {
  normalizeProfile(input: NormalizeProfileInput): Promise<NormalizeProfileResult>;
  suggestOpeners(input: OpenerInput): Promise<OpenerResult>;
  classifyModeration(input: ModerationInput): Promise<ModerationResult>;
}
```

### Entitlements (no payments in V0.1)

```ts
export interface EntitlementService {
  canStartPresence(userId: string, venueId: string): Promise<boolean>;
  canSendInvitation(userId: string, venueId: string): Promise<boolean>;
  getAccessReason(userId: string, venueId: string): Promise<AccessReason>;
}
```

### Initial feature flags (default false; `mock_location_enabled` may be true in demo)

`ai_profile_normalization_enabled`, `ai_openers_enabled`, `phone_verification_enabled`, `payments_enabled`, `single_session_pass_enabled`, `annual_membership_enabled`, `venue_sponsorship_enabled`, `app_clip_entry_enabled`, `user_created_venues_enabled`, `here_satellite_map_enabled`

### Identifiers

- GitHub: `xsshuangxu/bench`
- Listing name: **GoodTen**
- Bundle ID (draft): `app.goodten.ios`
- EAS slug: `bench` (repo name; rename later if desired)
- Scheme: `bench`
- TestFlight prep: `docs/TESTFLIGHT.md`

### Milestones

| # | Scope | Done when |
|---|--------|-----------|
| 0 | Expo foundation, lint/test/CI, env, flags, NoOp adapters, docs, `.env.example` | Clean install + typecheck/tests |
| 1 | Apple auth, 18+/rules, profile CRUD, avatar, deletion, RLS tests | Own account/profile only |
| 2 | Seed venues, location, PostGIS, presence, realtime | Two devices see each other while active |
| 3 | Invite state machine, meet prompt, push, mutual contact | Two testers complete E2E |
| 4 | Block, report, feedback, retention | Blocks immediate |
| 5 | Analytics, monitoring, remote flags, TestFlight | Pilot metrics |
| 6 | Evidence-based only | After pilot evidence |

**Current:** Mock experiential shell + Milestone 0 hardening.

---

*End of Bench Product Bible v0.1 (canonical repo copy). The complete prose of sections 2–18 matches the agent-facing Product Bible message; implement against those rules without inventing scope.*
