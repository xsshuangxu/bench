# Deploy & TestFlight

## Stage A — Web experience link

### Live demo (available now)

**https://mechanics-schemes-programmer-investigated.trycloudflare.com**

- Full mock flow in the browser
- No backend login
- Tunnel is tied to this Cloud Agent session — for a permanent link, finish the GitHub Pages step below

### Permanent link (one click from you)

`gh-pages` branch is already published with a `/bench` base path.

1. Open **https://github.com/xsshuangxu/bench/settings/pages**
2. **Build and deployment → Source**: Deploy from a branch
3. Branch **`gh-pages`** / folder **`/ (root)`** → Save

After it builds (1–2 minutes), the lasting URL is:

**https://xsshuangxu.github.io/bench/**

Later pushes to `main` rebuild via `.github/workflows/deploy-pages.yml`.

```bash
npm run export:web                 # root hosting
WEB_BASE_URL=/bench npm run export:web   # GitHub project Pages
```

### Vercel (Hobby / personal project `bench`)

Repo root includes `vercel.json` so deep links like `/invite/:id` and refresh on client routes do not 404.

Suggested project settings:

| Field | Value |
|-------|--------|
| Framework | Other |
| Build | `npx expo export --platform web` |
| Output | `dist` |
| Install | `npm install` |

Stable demo URL after import: the project **Domains** value (e.g. `https://bench-nine-cyan.vercel.app`).

If you still see `404: NOT_FOUND` after a while, hard-refresh or reopen the Domains URL (not a stale deployment URL ending in `-mis-d`). Redeploy once so `vercel.json` is applied.

---

## Stage B — TestFlight (Good Ten)

**Full checklist + tester walk:** [`docs/TESTFLIGHT.md`](./TESTFLIGHT.md)

Listing display name: **Good Ten**. Bundle ID draft: `app.goodten.ios`. Repo/EAS slug stays `bench`.

Blocked only on accounts we cannot create for you:

| Need | Why |
|------|-----|
| Apple Developer Program | Sign iOS + TestFlight |
| Expo account (`eas login` or `EXPO_TOKEN`) | EAS Build / Submit |
| App Store Connect app **Good Ten** | Receive the binary |

### Commands once ready

```bash
npm i -g eas-cli
eas login
eas init
npm run eas:build:ios      # preview → TestFlight path
npm run eas:submit:ios     # upload latest iOS build
```

Or hand us these secrets and we run it from CI / agent:

- `EXPO_TOKEN`
- `EAS_PROJECT_ID`
- `APPLE_TEAM_ID`
- `ASC_APP_ID`
- App Store Connect API key (`ASC_API_KEY_ID`, `ASC_API_ISSUER_ID`, `.p8`)

`eas.json` already defines `preview` (store → TestFlight) and `production` profiles.
