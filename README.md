# Oakwood Chronicles

A local-only fantasy RPG built with Vue 3 and Vite. Explore Oakwood Village, Whispering Forest, Goblin Cave and Ironpeak Pass; eleven enemy types, six quests including three starter quests, fifteen items and ten levels. Defeat the cave chieftain to complete the first adventure, then reach level 8 and claim the cave quest to unlock Ironpeak Pass. Progress is saved in browser localStorage; no account or backend is needed. The in-game About page explains controls and current features.

Use Node.js 22 (22.13 or later).

## Project setup

```sh
git clone https://github.com/williamcameron/vue-rpg.git
cd vue-rpg
npm ci
```

### Start the development server with hot reload

```sh
npm run serve
```

Open the local URL printed by Vite (normally http://localhost:5173).

### Build for production

```sh
npm run build
```

The production build is generated in `dist/` by default.

### Testing and linting

Use Node.js 22 to run these checks.

```sh
npm run lint
npm test
npm run build
```

Unit tests use Node.js's built-in test runner and require no browser. GitHub Actions runs lint, unit tests and the production build on pull requests and manual dispatches. Superseded runs are cancelled.

### Playable adventure verification

The fresh-save journey test in `tests/cave.test.js` walks legal map routes, completes the three starter quests, buys and equips gear with earned gold, unlocks Goblin Cave, beats the chieftain, reloads progress, claims the one-time reward and reaches level 5 without a defeat. The existing combat, economy and save tests cover edge cases. The Ironpeak journey test in `tests/ironpeak.test.js` verifies a prepared level-eight character can explore the new map, obtain and equip upgrades, complete both mountain quests, reload during battle, and reach level ten. Sound is opt-in; animation respects the browser's reduced-motion setting. The first playable adventure is ready for the master deployment once PR checks pass.

The pixel sprites in `src/assets/sprites.svg` are original artwork created for Oakwood Chronicles; no third-party sprite packs or external audio files are used. Combat sound effects are short generated noise bursts.

### Static hosting

Vite builds relative asset URLs into `dist/`. Hash-based navigation supports static hosting without server routing; the Cloudflare static assets configuration remains unchanged. Existing version 1 saves upgrade to version 2 using the same `vue-rpg-save` localStorage key. A last valid backup and an invalid-save recovery copy are retained on the device; conflicting data is not overwritten automatically.

Use **Save management** on the adventure screen to download your active progress as JSON or import a valid version 1 or 2 backup. Imports require confirmation and a successful localStorage write before replacing the active adventure. Export your current progress before importing or resetting.

### GitHub Pages

The **Publish GitHub Pages** workflow runs on pushes to `master` (or manually from Actions, selecting `master`). It installs the locked dependencies, runs lint and unit tests, builds `dist/`, publishes the static artifact using GitHub's official Pages actions, and checks the published HTML. Cloudflare deployment is unaffected.

One-time repository setup: open [Settings → Pages](https://github.com/williamcameron/vue-rpg/settings/pages) and select **GitHub Actions** as the publishing source. After merging, check the workflow's deployment URL; the expected project URL is https://williamcameron.github.io/vue-rpg/. No `gh-pages` branch or personal access token is required. Browser saves belong to each hosting origin, so use Save management to transfer backups between Cloudflare and GitHub Pages.

See the [Vite configuration reference](https://vite.dev/config/) for build settings.
