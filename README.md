# Royal Crush

A match-3 candy puzzle game for the web and Android, built with React, TypeScript, Vite and a
canvas renderer. It has 100 handcrafted levels followed by endless generated ones, plus Boss,
Duel, Zen, Rush and Daily Blitz modes, a level workshop, and optional Google sign-in for cloud
saves and a global leaderboard.

[Open in AI Studio](https://ai.studio/apps/fca54ae3-f3eb-41a5-a9c2-da1c389aad65)

## Run locally

Requires Node.js 24.12 or newer, which Firebase needs. No API keys are needed.

```sh
npm ci
npm run dev      # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm test` | Run the unit tests |
| `npm run lint` | Typecheck, and lint the Firestore rules |
| `npm run build` | Production build in `dist/` |
| `npm run check` | All of the above, as CI does |

Useful URL parameters while developing: `?autostart=1&level=20&tutorial=0` opens a level directly,
`?mode=boss|duel|zen|rush|daily` opens a mode, and `?theme=neon-pulse` sets the theme.

`?studio=1` shows the Particle Studio in Graphics on that device from then on; `?studio=0` hides it again.
Players do not see it. The look they get is `SHIPPED_TUNING` in `src/game/particleTuning.ts`.

## Code layout

| Path | Contents |
| --- | --- |
| `src/App.tsx` | App state, modals and save handling |
| `src/components/GameCanvas.tsx` | Game loop, input and turn flow |
| `src/game/engine.ts` | Board rules: matches, specials, gravity, obstacles |
| `src/game/levels.ts`, `campaignLevels.ts` | Levels and the endless level generator |
| `src/game/renderer.ts`, `animation.ts`, `royalEffects.ts` | Canvas drawing and effects |
| `src/game/skyVfx.ts` | Particle, blast and shockwave looks, mostly ported from Popp1, with some from sky7 |
| `src/game/candyShatter.ts` | Breaks a cleared candy's picture into flying wedges, ported from Popp1 |
| `src/game/lightningBolt.ts` | Lightning bolts, ported from masdf3 |
| `src/game/sound.ts` | Procedural music and sound effects |
| `src/game/haptics.ts` | Vibration patterns, keyed by sound effect |
| `src/game/cloudSave.ts`, `src/firebase.ts` | What is saved to Firestore, and how |
| `src/game/cloudSync.ts` | When it is saved: after the cloud profile is read, in order, with retries |
| `src/game/saveOwner.ts` | Keeps each account's save apart on a shared device |
| `src/game/sharedSave.ts` | Keeps two open tabs from overwriting each other's save |
| `src/cloud.ts` | The app's one way into `src/firebase.ts`; import cloud functions from here |

## Cloud saves and leaderboard

`firestore.rules` rejects any field it does not list. When you add a field in
`src/game/cloudSave.ts`, add it to the rules as well; a unit test fails if the two disagree.
Rule and index changes only take effect once deployed:

```sh
npx firebase-tools login
npm run deploy:firestore -- --project <your-project-id>
```

Signed-in players can delete their account from the leaderboard. That removes `leaderboard/{uid}`,
`players/{uid}` and the sign-in itself; payment records (`wallets`, `orders`, `spends`) stay, as only
the server may touch them. A second device that is still signed in can save again for up to an hour,
until its sign-in expires.

## Android

The `android/` project is generated on demand (and not committed). Local builds create and configure
it automatically, including the `VIBRATE` permission and launcher icons:

```sh
npm run build:android     # build web bundle, generate/sync android/
npm run cap:open:android  # open in Android Studio
npm run build:aab         # release bundle (AAB)
```

### Building via GitHub Actions

`.github/workflows/android.yml` builds APK and AAB packages and publishes them to **GitHub Releases**
(`android-latest` for branch/manual runs, or the pushed `v*` tag):

- **Push to `main`:** builds a directly installable debug APK.
- **Push a `v*` tag (e.g. `v1.2.0`):** builds release APK and Play Store AAB.
- **Manual run (Actions → Build Android → Run workflow):** pick `debug`, `release`, or `both`, with
  optional `version_name` and `version_code`.

To sign release builds for Google Play, add these repository secrets (without them, release builds
still succeed as unsigned artifacts):

- `ANDROID_KEYSTORE_BASE64` — base64-encoded `.jks`/`.keystore` file (`base64 -w0 release.keystore`)
- `ANDROID_KEYSTORE_PASSWORD` — keystore password
- `ANDROID_KEY_ALIAS` — signing key alias
- `ANDROID_KEY_PASSWORD` — signing key password (defaults to keystore password if omitted)
- `ANDROID_GOOGLE_SERVICES_JSON` *(optional)* — raw or base64-encoded `google-services.json`
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` *(optional)* — Play Console service account JSON to upload signed `.aab` builds directly as a draft when choosing a `play_track` on manual runs

