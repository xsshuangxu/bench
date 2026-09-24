# GoodTen public domain

**Status:** Live.  
**Hostname:** https://goodten.app  
**Pages:** Cloudflare Pages project `goodten`, repo `xsshuangxu/bench`, output `site/`, production branch `cursor/launch-nearby-apple-860f`. Custom domain Active.  
**App Store Connect:** Privacy Policy + Support URLs pasted. App Privacy nutrition labels published (precise location, user ID, other user content — App Functionality, linked, not used for tracking).

Do **not** reuse a MisD domain. Do **not** point this hostname at the Expo / Vercel demo.

## Listing URLs

| Apple field | URL | State |
|-------------|-----|--------|
| Privacy Policy URL | https://goodten.app/privacy | Live + pasted |
| Support URL | https://goodten.app/support | Live + pasted |
| Homepage | https://goodten.app/ | Live |

`.app` is HTTPS-only. Later site edits: push to the Pages production branch (or change Pages to `main` after merge).

## Still you

1. Cloudflare → **goodten.app** → **Email** → **Email Routing**: `hello@goodten.app` → your Gmail. Support page already lists that address.  
2. After launch PRs merge, set the Pages production branch to `main` so deploys follow the default branch.

## Not this domain

| Name | Notes |
|------|--------|
| **goodten.com** | Someone else (eName / Microsoft 365). Skip. |
| Expo / Vercel demo | Catch-all would swallow `/privacy`. `site/` stays on its own Pages project. |
