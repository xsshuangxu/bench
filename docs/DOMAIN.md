# GoodTen public domain

**Status:** **goodten.app is yours** (Cloudflare Registrar, 23 Sep 2026).  
**Needed for:** App Store / external TestFlight **Privacy Policy URL** and **Support URL**.  
**Do not** reuse a MisD domain. Do not attach this hostname to the Expo web demo.

## Listing URLs (paste into App Store Connect)

| Apple field | URL |
|-------------|-----|
| Privacy Policy URL | https://goodten.app/privacy |
| Support URL | https://goodten.app/support |
| Homepage (optional) | https://goodten.app/ |

Pages live in `site/`. They are **not** on the public internet until you attach Cloudflare Pages (one-time, below). `.app` is HTTPS-only; Cloudflare issues the certificate.

## Attach the site (you — this account cannot open your Cloudflare)

Nameservers are already Cloudflare. Do **not** change them. Do **not** use Workers “Hello World.” Use **Pages**.

1. Open [Cloudflare → Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).  
2. **Create** → **Pages** → **Upload assets**.  
3. Project name: `goodten`. Upload the **`site` folder** from this repo (the folder that contains `index.html`, `privacy/`, `support/`, `styles.css`). Deploy.  
4. The project → **Custom domains** → **Set up a custom domain** → `goodten.app`. Add `www.goodten.app` too if it offers.  
5. Wait until both show **Active**. Then open the two HTTPS URLs above in Safari. You should see the privacy / support pages, not a Cloudflare parking screen.

Later updates: same project → **Create new deployment** → upload `site/` again. Or connect the GitHub repo `xsshuangxu/bench` with root directory `site` and no build command.

## Mailbox (you)

1. Cloudflare → domain **goodten.app** → **Email** → **Email Routing** → Enable.  
2. Add destination: the Gmail you used at checkout.  
3. Custom address: `hello` → that destination.  
4. Support page already lists `hello@goodten.app`.

## After the two URLs load

App Store Connect → GoodTen (6812895347) → App Privacy / Support → paste:

- https://goodten.app/privacy  
- https://goodten.app/support  

No App Store rebuild is required just to host these pages.

## Not this domain

| Name | Notes |
|------|--------|
| **goodten.com** | Someone else (eName / Microsoft 365). Skip. |
| Expo / Vercel demo | `bench-mis-d.vercel.app` catch-all would swallow `/privacy`. Keep `site/` on its own Pages project. |
