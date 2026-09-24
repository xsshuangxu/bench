# Privacy data map — three layers

**Product rule:** Match **what both adults are willing to discuss right now**, not résumé identity. Every field below is classified by **who can see it when**.

---

## Never collect / never store

| Data | Rule |
| --- | --- |
| Child name, photo, birth date, school, profile | Forbidden |
| Exact user coordinates shared to other users | Forbidden |
| Exact peer pins / live maps between users | Forbidden |
| Message bodies in analytics | Forbidden |
| Payment fields on `profiles` | Forbidden |

---

## Layer 1 — Platform knows; other users do **not**

Used for safety, abuse prevention, and trust ops. Peers never see these raw fields.

| Field | Notes |
|-------|--------|
| Legal / real name | KYC / support only |
| Phone or Apple Sign-In subject | Auth |
| Age ≥ 18 attestation | Gate |
| Verification status (internal) | Pass/fail internals — **not** shown as tiers |
| Account creation time | Ops / risk |
| Device / session signals | Abuse |

**Peer-facing label only:** a single flat **`Identity checked`** (or equivalent).  
**Never show:** “basic / advanced verification,” specific verification method, or any hierarchy that recreates class via trust badges.

---

## Layer 2 — Visible **before** accept (this conversation only)

Only what is needed to decide “should we talk for ~10 minutes?”

| Shown | Example |
|-------|---------|
| Initial or chosen display handle | `M` |
| Minutes still available | `还有 28 分钟` |
| Languages | `中文 / English` |
| Willing to discuss (topics) | 美国本地销售、一个副业想法 |
| Can share (perspective) | 供应链落地经验 |
| Want to hear (perspective) | 别人如何判断新产品值不值得做 |
| Identity checked | ✓ |

**Not shown at Layer 2:**

- Company name, exact title, income, school
- LinkedIn / full career history
- Follower counts, network size, public ratings
- **Any child information**
- Required photo (avatar optional; prefer after accept)

---

## Layer 3 — Unlocked **only after both accept**

For a safe face-to-face meet:

| Shown | Notes |
|-------|--------|
| First name | Not full legal name |
| Optional avatar | Still not required |
| Optional clothing cue | Self-described, voluntary |
| Coarse public meet area | Venue label only — never child-specific |
| Optional one-line background | Soft context, not a résumé |
| Suggested opener | Platform-generated from topic overlap |

---

## After the talk — mutual keep-in-touch only

External contact, full name, company, LinkedIn (and similar) exchange **only if both** choose keep-in-touch on the post-meet screen (that screen asks nothing else by default). Default is no exchange.

---

## Minimize input (anti-churn)

Every field is a drop-off risk. Prefer:

1. **Topic chips** over free text for “willing to discuss”
2. **Optional** “can share” / “want to hear” one-liners
3. **Same as last time** for languages + venue
4. No required photo, bio, or LinkedIn to Open
5. Open requires **≥1 topic chip** only (not a life story)

---

## Location

- Foreground only after “Find my playground”
- Presence is venue-level (`venue_id`), not a moving person on a map
- Raw lookup coordinates: short-lived abuse prevention at most; never to peers or analytics
- **Missing-play reports** (coverage gap only): server-only point for ops review. Never published as a venue. Never shown to peers.
- **Satellite (IPA 8+):** `nearby_venue_pins` sends public playground coordinates to the confirming user’s device so Apple Maps can pin **listed** sites. That is not a peer pin. Users cannot long-press or tap empty map to add a place.

---

## Related

- Matching principles: [`NAMING-AND-MATCHING.md`](./NAMING-AND-MATCHING.md)
- Hard product rules: [`PRODUCT.md`](./PRODUCT.md)
- Decisions log: [`DECISIONS.md`](./DECISIONS.md)
