# Oakwood Chronicles

A local-only fantasy RPG built with Vue 3 and Vite. The v1.0 release candidate includes five regions (Oakwood Village, Whispering Forest, Goblin Cave, Ironpeak Pass and Dark Citadel), twenty enemy types, fifteen quests, thirty items and ten levels. Defeat the cave chieftain, train in the deeper cave, claim both mountain quests at level 10 and accept The citadel regent to unlock the final region. Victory completes the main adventure; continue exploring afterward. Progress saves in browser localStorage; no account or backend is needed. The in-game About page explains controls and progression.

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

The full fresh-save journey in `tests/cave.test.js` walks legal map routes, earns and equips gear, claims all fifteen quests, reaches level 10 and defeats both bosses with no defeats. It reloads during and after the final encounter and verifies one-time rewards. `tests/release.test.js` validates content totals, connected maps, enemy sprites, item availability, quest references, final gate prerequisites and boss phases. Other tests cover existing save recovery, economy, combat and movement. See [Release verification](#release-verification) for remaining checks.

The pixel sprites in `src/assets/sprites.svg` are original artwork created for Oakwood Chronicles; no third-party sprite packs or external audio files are used. Combat sound effects are short generated noise bursts.

### Static hosting

Vite builds relative asset URLs into `dist/`. Hash-based navigation supports static hosting without server routing; the Cloudflare static assets configuration remains unchanged. Existing version 1 saves upgrade to version 2 using the same `vue-rpg-save` localStorage key. A last valid backup and an invalid-save recovery copy are retained on the device; conflicting data is not overwritten automatically.

Use **Save management** on the adventure screen to download your active progress as JSON or import a valid version 1 or 2 backup. Imports require confirmation and a successful localStorage write before replacing the active adventure. Export your current progress before importing or resetting.

### GitHub Pages

The **Publish GitHub Pages** workflow runs on pushes to `master` (or manually from Actions, selecting `master`). It installs the locked dependencies, runs lint and unit tests, builds `dist/`, publishes the static artifact using GitHub's official Pages actions, and checks the published HTML. Cloudflare deployment is unaffected.

One-time repository setup: open [Settings → Pages](https://github.com/williamcameron/vue-rpg/settings/pages) and select **GitHub Actions** as the publishing source. After merging, check the workflow's deployment URL; the expected project URL is https://williamcameron.github.io/vue-rpg/. No `gh-pages` branch or personal access token is required. Browser saves belong to each hosting origin, so use Save management to transfer backups between Cloudflare and GitHub Pages.

## Release verification

The v1.0 release candidate must pass lint, all unit/integration tests and the Vite production build on the exact PR head before merging. The new-game-to-completion simulation exercises actual movement, combat, inventory, NPC quest actions and storage. Existing recovery tests cover corrupted saves, failed writes, export/import and reset.

Before marking the release verified:

- [ ] Confirm the PR's **Quality checks / quality** job passes on its latest commit without bypassing protection.
- [ ] Open the preview at a narrow mobile viewport and desktop; verify map sizing, readable captions, usable touch controls and quest/gear actions. Navigate with Tab and arrow/WASD keys, verify visible focus and the final victory heading receives focus; check a screen reader announces action status. Check reduced motion and optional sound.
- [ ] Reload during battle and after the final win in a real browser and confirm inventory, level, location, claimed quests and completion persist; confirm export/import and recovery warnings.
- [ ] After merging, verify **Publish GitHub Pages** deployment and open the published game; check Cloudflare hosting if configured. Browser storage differs by origin; retain a backup.

### Dependency PR review

The legacy Dependabot auto-merge workflow is removed. Review dependency PRs individually and merge only when the current head has passed **Quality checks / quality**, with required reviews and protections satisfied. Do not merge a PR while its checks are failing or pending. On the next eligible Dependabot PR, verify it remains unmerged until checks pass. No secret or repository settings are changed by this PR. The repository owner can review rulesets/branch protection and require the quality check, and remove/revoke the old merge token if it has no other consumers. Do not change these settings or credentials without owner approval.

See the [Vite configuration reference](https://vite.dev/config/) for build settings.
