# Deploy & TestFlight

## Stage A — Web experience link (now)

### Temporary live demo (this agent session)

https://mechanics-schemes-programmer-investigated.trycloudflare.com

- Mock demo, no login backend
- Tunnel dies when this Cloud Agent VM stops — use Stage A permanent below for a lasting link

### Permanent link (one click from you)

`gh-pages` branch is already pushed with the static build.

1. Open https://github.com/xsshuangxu/bench/settings/pages  
2. **Source** → Deploy from a branch  
3. Branch: `gh-pages` / folder: `/ (root)` → Save  

Then the lasting URL is:

**https://xsshuangxu.github.io/bench/**

(After first enable, pushes to `main` rebuild via `.github/workflows/deploy-pages.yml`.)

Local export:

```bash
npm run export:web
# GitHub Pages subdirectory:
WEB_BASE_URL=/bench npm run export:web
```

---

## Stage B — TestFlight (next)

Requires accounts we cannot create for you:

| Need | Why |
|------|-----|
| Apple Developer Program ($99/yr) | Sign iOS builds + TestFlight |
| Expo account + `eas login` / `EXPO_TOKEN` | EAS Build/Submit |
| App Store Connect app record | Receive the build |

### Once you have those

```bash
npm i -g eas-cli
eas login
eas init          # writes EAS projectId into app config
eas build -p ios --profile preview
eas submit -p ios --profile preview --latest
```

Or set secrets and we can run builds from CI:

- `EXPO_TOKEN`
- `APPLE_TEAM_ID`
- `ASC_APP_ID` (App Store Connect numeric app id)
- `ASC_API_KEY_ID` / `ASC_API_ISSUER_ID` / `ASC_API_KEY_P8` (recommended over Apple password)

`eas.json` already has `preview` (store/TestFlight) and `production` profiles.
