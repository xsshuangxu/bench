# Naming & Intent-First Matching（下一轮迭代）

**Status:** Design for next iteration — not yet product rename / not yet shipped in mock  
**Date:** 2026-09-14  
**Working name today:** Bench（上架名建议替换）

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
| **Meanwhile** | Soft, precise | “Meanwhile, they play / you connect” — already the product beat | Check trademark; soft word, needs strong icon |
| **Sideline** | Physical | Parent stands on the sideline of play | Sports-app collisions |
| **Interlude** | Time-boxed | A short adult interlude during play | Music/media collisions |
| **Parkside** | Place | Clear place without “Bench” | Real-estate / local brand noise |
| **SideOpen** | Intent | “Open on the side” — willingness first | Slightly coined; needs education |
| **Willing** | Intent-first | Matches matching philosophy (愿聊) | Generic; subtitle must carry place |
| **场边** | ZH-first | Literal playground edge | Needs EN store name pair |
| **愿聊** | ZH-first | Willingness without status | Needs EN pair; may feel too chatty |
| **间隙** | ZH-first | The gap while kids play | Abstract; pair with concrete EN |

### Suggested pairing for App Store

1. **Primary recommendation:** **Meanwhile** — EN listing; ZH subtitle「他们玩的时候」  
2. **Strong alt:** **Sideline** — EN; ZH「场边」  
3. **Intent-led alt:** **SideOpen** / ZH「愿聊」— if we want the matching philosophy in the name itself  

Tagline can stay close to bible: *While they play, you connect.* / *他们玩的时候，你连接。*

Do a formal App Store / trademark search before locking. Do **not** rename repo until listing name is chosen.

---

## 4. Matching without class theater

### Problem

Showing full professional identity early (title, company, pedigree) creates:

- Status asymmetry → one side withdraws  
- Context mismatch → today’s “正职” is the wrong costume for the playground  
- Privacy pressure → people who want a useful talk still refuse to “perform CV”

But showing nothing → random idle chat, which the product forbids.

### Principle

**Match on present-tense willingness + topic stakes; reveal identity only after mutual consent.**

Identity is optional costume. Intent is the product.

### Disclosure layers (V-next)

| Layer | When shown | What | What is forbidden here |
|-------|------------|------|-------------------------|
| **L0 Presence** | Same coarse venue, both Open | Open window (15/30/60), languages | Exact coords, child data, employer |
| **L1 Session intents** | Browse list | 1–3 chips for **this visit only** (e.g. “Hiring ops help”, “Sharing side-project lessons”, “Looking for intro to X domain”) | Job title ladder, company name, school |
| **L2 Stance** | Browse list | Optional mood: Curious / Building / Sharing / Asking — not seniority | “VP / Founder / Director” as default fields |
| **L3 Soft line** | Optional | ≤80 chars “What I’m open to chew on today” | Salary, funding, brand flex |
| **L4 Mutual unlock** | After both accept invite **or** both tap “OK to share more” | Optional real name, LinkedIn, role — **both sides opt in** | Forced profile completeness |

Default list sorting: **intent overlap → shared language → time left Open → recency**. Never sort by prestige proxies.

### Intent chip taxonomy (draft)

Keep chips about **conversation purpose**, not résumé:

- Exchange experience (ops / product / sales / creative / parenting-business boundary)  
- Looking for an intro / giving an intro  
- Feedback on an idea  
- Hiring / being open to opportunities (**as topics**, not “Senior EM at …”)  
- Local collaboration  

User must pick ≥1 chip to go Open. That enforces “not just idle chat” without requiring identity.

### Anti-class UX rules

1. No company logos or employer field on the browse card.  
2. No education / years-of-experience required fields.  
3. Display name can be first name + initial only.  
4. “Role” if ever shown is free-text **session alias**, e.g. “Parent · tinkering with B2B tools”, not HR title.  
5. After meet, feedback asks “useful?” not “were they senior enough?”

### How precision still works

Precision comes from **same place + same time window + overlapping intents**, not from demographic targeting.

Two parents both Open at Willow Path, both tagged “Sharing side-project lessons” + “Product”, 28 minutes left → high match **without** knowing who employs whom.

If intents don’t overlap, show low-key empty / weak match — do not invent “interesting people nearby” via status.

---

## 5. Next iteration scope (suggested)

1. Owner picks listing name from shortlist (Meanwhile / Sideline / SideOpen).  
2. Mock Here list: replace résumé-ish headlines with **session intents + soft line**.  
3. Open flow: require ≥1 intent chip before presence starts.  
4. Invite card: show overlapping intents explicitly (“You both marked …”).  
5. Keep L4 unlock behind mutual accept only.

---

## 6. Decision filter

If a profile field cannot be answered with “helps start a 10-minute useful talk **today** without ranking people,” it does not belong on the browse surface.
