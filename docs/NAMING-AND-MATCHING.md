# Naming & Intent-First Matching（下一轮迭代）

**Status:** Design for next iteration — listing name tentatively chosen; mock UI rename later  
**Date:** 2026-09-14  
**Repo / working name:** Bench  
**Provisional listing name:** **Good Ten**（暂定上架名）

---

## 1. Scene the name must carry

User’s own framing (compressed):

> 陪小孩但无聊又有空 → 愿意聊一聊 → 不暴露过多个人信息 → 找到愿意聊的人 → 可能直接关手机见面 → 产品只是促成聊天的推手。

So the name should signal:

1. **Alongside play** — you are already at a play venue  
2. **Short, serious window** — not a feed, not dating, not LinkedIn  
3. **Willingness / opening** — “open to talk,” not “showcase yourself”  
4. **Catalyst** — the app starts the talk; the talk happens in person  

Avoid names that sound like: parenting social network, CRM, dating, or generic “nearby chat.”

---

## 2. Why “Bench” is risky as store name

- High App Store / Play Store collision (fitness benches, park benches, finance “benchmark,” seating brands).  
- Metaphor is cute (park bench) but weak on **intent** and **willingness**.  
- Fine as **internal / working name**; weak as **public listing name**.

Recommendation: keep repo/code `bench` for now; pick a **listing display name** + bundle id before TestFlight / App Store Connect.

---

## 3. Name shortlist (fit → scene)

Scored for scene fit, uniqueness likelihood, and tone (serious but human).

| Candidate | EN feel | Why it fits | Watch-outs |
|-----------|---------|-------------|------------|
| **Good Ten** ✓ 暂定 | Clear, memorable | Names the product outcome: one useful ~10-minute face-to-face talk | Must not read as timer/fitness app; ZH needs a strong subtitle |
| **Meanwhile** | Soft, precise | “Meanwhile, they play / you connect” — already the product beat | Soft word; needs strong icon |
| **Sideline** | Physical | Parent stands on the sideline of play | Sports-app collisions |
| **SideOpen** | Intent | “Open on the side” — willingness first | Slightly coined |
| **场边 / 愿聊 / 间隙** | ZH-first | Place / willingness / gap metaphors | Need EN store pair |

### Provisional App Store pairing（已选）

| Field | Value |
|-------|--------|
| **EN display name** | Good Ten |
| **ZH subtitle (draft)** | 场边十分钟正事 / 他们玩的时候，聊十分钟 |
| **Tagline (keep)** | While they play, you connect. / 他们玩的时候，你连接。 |
| **Bundle / slug (draft)** | `app.goodten.ios` / `goodten` — confirm before App Store Connect |
| **Repo** | Stay `xsshuangxu/bench` until a deliberate rename |

Still run a formal App Store / trademark search before locking for store submission.

---

## 4. Matching core: topics now — not identity

### The shift

**Do not match people’s roles. Match what both sides are willing to discuss right now.**

Do **not** decide whether two people should meet because one is:

- a company VP  
- a small-business owner  
- a full-time parent  
- in sales  
- an engineer  
- an investor  

**Do** match on:

- what someone is thinking about **today**  
- what they are willing to **share**  
- whether both have ~10 minutes **now**  
- whether there is a topic **both can enter**  

Identity is costume. Present-tense conversation is the product.

### Problem this solves

Early full professional identity (title, company, pedigree) creates:

- Status asymmetry → one side withdraws  
- Context mismatch → today’s “正职” is the wrong costume at the playground  
- Privacy pressure → people who want a useful talk still refuse to perform a CV  

Showing nothing → idle chat, which Good Ten forbids.

### Principle

**Match on present-tense willingness + topic stakes; reveal identity only after mutual consent — and keep every input step tiny.**

---

## 4.1 Three privacy layers

### Layer 1 — Platform knows; other users never see

Used only for safety / trust / abuse prevention:

| Held by platform | Shown to peers |
|------------------|----------------|
| Legal / real name | No |
| Phone or Apple Sign In | No |
| 18+ confirmation | No (gate only) |
| Identity verification status | Only as flat badge (below) |
| Account created-at | No |

Peers see a **single flat mark**:

> ✓ Identity checked  

Never show “Level 1 / Premium verified,” never show *how* they verified. Verification must not become a new class ladder.

### Layer 2 — Visible before accept (browse + invite)

Only what this conversation needs **today**:

| Show | Example |
|------|---------|
| Initial or chosen handle | `M` |
| Languages | 中文 / English |
| Time still open | 还有 28 分钟 |
| Willing to talk about | 美国本地销售、一个副业想法 |
| Can offer (perspective) | 供应链落地经验 |
| Hopes to hear (perspective) | 如何判断新产品值不值得做 |
| Flat trust mark | ✓ Identity checked |

**Example card**

```text
M · 还有28分钟 · 中文/English
愿意聊：美国本地销售、一个副业想法
可以分享：供应链落地经验
想听听：别人如何判断一个新产品值不值得做
✓ Identity checked
```

**Never on Layer 2**

- Company name  
- Exact job title  
- Income  
- School  
- LinkedIn  
- Full career history  
- Follower / network counts  
- Public ratings  
- Any child information  
- Required avatar (avatar optional; photo / clothing cue only after accept)

### Layer 3 — After both accept (safe meet coordination)

Enough to find each other in a public place — still not a full résumé:

- First name  
- Optional avatar  
- Optional clothing cue (voluntary)  
- Coarse public meet area (venue label, not GPS pin)  
- Optional one-line background (session soft line)  
- One suggested opener (from overlapping intents; NoOp-safe templates first)

### After the talk — keep-in-touch gate

External contact, full legal name, company, LinkedIn exchange **only if both** choose “Keep in touch” after the meet. One-sided interest does not unlock.

---

## 4.2 Session fields that power matching

Minimum to go Open (optimize for speed — every extra field is churn):

1. Confirm coarse play venue (already in MVP)  
2. How long open (15 / 30 / 60)  
3. **≥1 “愿意聊” topic** (required)  
4. Optional: **可以分享** / **想听听** (one line each, or chip + short free text)  
5. Languages (default from device / profile; one tap to edit)

Do **not** require: bio essay, company, title, photo, LinkedIn.

Suggested defaults / shortcuts to cut typing:

- Reuse last session’s topic chips with one tap “Same as last time”  
- Curated chip set first; free text only as overflow  
- Soft lines capped short (e.g. ≤40–60 chars)  
- Skip optional fields entirely; Open still works with venue + duration + ≥1 topic  

### Sort / score (V-next)

1. Overlap on 愿意聊 / 可以分享 / 想听听  
2. Shared language  
3. Time left Open  
4. Recency of going Open  

Never sort by title seniority, company size, verification “tier,” or social graph size.

### Anti-class UX rules

1. No employer / logo on browse or invite.  
2. No education / YoE required fields.  
3. Display is initial or chosen handle until mutual accept.  
4. Verification is binary: checked / not — one badge only.  
5. Post-meet feedback asks “useful?” not “were they senior enough?”

### How precision still works

Precision = **same place + same time window + overlapping conversation intents**, not demographic targeting.

Two people at Willow Path, both open 28 minutes, both marked “副业想法” + one offers “供应链落地” while the other wants “新产品值不值得做” → high match **without** knowing employer or title.

If intents don’t overlap, stay quiet / weak — do not invent “interesting people nearby” via status.

---

## 5. Next iteration scope (suggested)

1. ~~Listing name~~ → **Good Ten** tentatively chosen; trademark/store search before Connect.  
2. Mock Here list: Layer-2 card layout (handle · time · languages · 愿意聊 / 可以分享 / 想听听 · Identity checked).  
3. Open flow: require ≥1 topic chip; optional share/hear lines; minimize typing.  
4. Invite card: show **overlapping** intents explicitly.  
5. Accept → Layer-3 meet cues only; contacts after mutual keep-in-touch.  
6. Optionally surface “Good Ten” in welcome copy while repo stays Bench.

---

## 6. Decision filter

If a field cannot answer “helps start a useful ~10-minute talk **today** without ranking people,” it does not belong on the pre-accept surface.

If a field can be skipped without breaking safety or topic match, **skip it by default** — every input is drop-off risk.

