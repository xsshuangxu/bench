# GoodTen public domain

**Status:** You buy the name. This repo has the pages to hang on it.  
**Needed for:** App Store / external TestFlight **Privacy Policy URL** and **Support URL**.  
**Do not** reuse a MisD domain.

## What to buy

App listing name is **GoodTen** (one word). Prefer a name that matches that exactly.

| Name | Notes |
|------|--------|
| **goodten.app** | First choice for an iOS product. `.app` is HTTPS-only (good for Apple). Check at Cloudflare / Porkbun before paying. |
| **goodten.io** / **goodten.co** | Fine backups if `.app` is taken. |
| **goodten.com** | **Already registered** (eName / Microsoft 365 mail). Do not assume you can have it. Skip unless you buy from the current owner. |

Avoid lookalikes that collide with other products (`goodtenent.com` is an India tenant-screening app).

Registrant should match Apple Team **SHUANG XU** (or the same legal entity). Turn on WHOIS privacy. Pay with the same person who owns App Store Connect.

**Buy now (you pay, we cannot):**

- **Porkbun checkout for goodten.app:** https://porkbun.com/checkout/search?q=goodten.app  
- Cloudflare Registrar (at-cost, after a Cloudflare account): https://dash.cloudflare.com/?to=/:account/domains/register  

You complete checkout — this agent cannot pay.

After you own it, tell us the exact hostname. We point DNS to the static site below.

## What the domain must serve (HTTPS)

| URL | Apple field |
|-----|-------------|
| `https://YOUR.DOMAIN/privacy` | Privacy Policy URL |
| `https://YOUR.DOMAIN/support` | Support URL |
| `https://YOUR.DOMAIN/` | Optional one-screen homepage |

Draft pages live in `site/` (`index.html`, `privacy.html`, `support.html`). Honest to current TestFlight: foreground location to rank **listed** playgrounds, confirm-by-tap, no peer pins, no child profiles, missing-play reports are ops-only.

Do **not** attach this domain to the Expo web demo (`bench-mis-d.vercel.app`). That project’s catch-all rewrite would swallow `/privacy`. Use a **separate** Cloudflare Pages or Vercel project with root `site/`.

## After purchase (you + us)

1. You: register, keep nameservers on Cloudflare (or we add the domain to Pages/Vercel).  
2. You: create mailbox `hello@YOUR.DOMAIN` (Cloudflare Email Routing is enough) and put it on `/support`.  
3. Us: deploy `site/` and set the custom domain.  
4. You: paste the two HTTPS URLs into App Store Connect → GoodTen → App Privacy / Support.

No App Store rebuild is required just to host these pages.
