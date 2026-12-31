# Oakwood Chronicles

A local-only fantasy RPG built with Vue 3 and Vite. The v1.0 release candidate includes five regions (Oakwood Village, Whispering Forest, Goblin Cave, Ironpeak Pass and Dark Citadel), twenty enemy types, fifteen quests, thirty items and ten levels. Defeat the cave chieftain, train in the deeper cave, claim both mountain quests at level 10 and accept The citadel regent to unlock the final region. Victory completes the main adventure; continue exploring afterward. Progress saves in browser localStorage; no account or backend is needed. The in-game About page explains controls and progression.

Use Node.js 22 (22.13 or later).

## Player-facing improvements

The map-first adventure places core controls close to the HUD and playfield. Open the Character panels, Quest journal, and Settings & saves as needed; the Journey guide suggests the next campaign milestone, lets you track an available quest, and marks its target or next region gate. The highlighted direction and remaining step count guide you around obstacles, stopping next to villagers rather than on their buildings. Movement and quest actions remain manual. Hide the guide directly above the map to explore freely or restore it in the Journey guide panel.

Bram's workshop offers three optional accessory recipes (Thorn band, Shell ward and Trail charm) using existing forest materials and gold. Compare their attack and defence against the equipped accessory before crafting. Materials needed for an active quest delivery trigger a confirmation. The original campaign remains unchanged; the catalogue now contains 33 items.

### Tactical fights and expeditions

Wild wolves alternate normal, heavy and recovery turns; stone beetles guard and recover, and goblin guards combine both patterns. Read the next intention and the damage previews. Defending a heavy attack reduces damage and earns +2 attack for the following turn; recovery offers an additional +1 attack and no retaliation.

Claim the final regent quest reward to unlock the Expedition board. Choose Highland hunt (two frost wolves and a crag troll), Citadel purity (one each of hound, rune knight and void mage without potions), or Citadel gauntlet (the same three enemies in 18 combat turns or fewer, with no rest or inn healing). Every run ends on defeat or leaving an active battle. Expedition rewards are claimed separately and records persist locally. Choose a new run to retry.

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

The v1.0 release was published on 31 December 2026 ([PR #144](https://github.com/williamcameron/vue-rpg/pull/144), master commit `9d1c6e6ab99934fca6311dddb72e41684f7e2747`). New releases require passing lint, unit/integration tests and production build on the exact PR head.

**v1.0 verification evidence:**

- [x] [Quality checks](https://github.com/williamcameron/vue-rpg/actions/runs/53025765292) passed on PR #144: install, dependency listing, lint, tests and production build.
- [x] Full new-game-to-completion integration test: legal movement, all 15 quests, level 10, both bosses, persisted mid-battle and final victory, no duplicate rewards. Recovery, import/export and invalid-save handling also covered by existing tests.
- [x] [Publish GitHub Pages](https://github.com/williamcameron/vue-rpg/actions/runs/53026310077) passed on the merged commit, including the live HTML check. The owner confirmed the latest deployment works.
- [x] Live desktop browser smoke at [the published game](https://williamcameron.github.io/vue-rpg/): keyboard movement and directional button, entry into forest, focus transferred to Attack, keyboard attacks, movement blocked during combat, accessible health/status labels, focus returned to movement after victory. Reload during the encounter retained 18/20 player HP and 6/9 enemy HP; after victory a second reload retained 16/20 HP, 3 gold, 5 XP, iron sword and the forest location. Direction buttons measured 44 CSS px high.

**Remaining manual smoke checks** (issue [#116](https://github.com/williamcameron/vue-rpg/issues/116); not claimed as passed):

- [ ] Verify at 320/375/390 CSS px wide and on a touch device: no horizontal page scrolling, map/captions legible, direction buttons and quest/equipment controls usable; locked and claimed quest groups expandable with touch and keyboard.
- [ ] Verify a screen reader announces status and quest controls, keyboard focus remains logical after accepting/claiming/delivering/selling, reduced-motion and optional sound settings; check final victory panel receives focus and Continue exploring returns focus to the map.
- [ ] In a disposable browser profile or after exporting a backup, reload after final victory, verify the completion panel, claimed quests and inventory, then exercise UI download/import and corrupt-save recovery. The integration tests already cover these state transitions.
- [ ] Repeat the relevant smoke after any UI fix deploys; confirm Cloudflare only if configured. Use Save management to transfer backups between origins.

### Dependency PR review

The legacy Dependabot auto-merge workflow was removed by [PR #144](https://github.com/williamcameron/vue-rpg/pull/144). Master now contains only `quality.yml` and `pages.yml` under `.github/workflows`; the quality and deployment runs linked above succeeded. No old third-party merge action or custom token reference remains in workflows.

Review dependency PRs individually. Merge only when **Quality checks / quality** succeeded on the exact current head, required reviews/protections are satisfied, and the diff and lockfile were checked. Pending, failed, skipped, stale or missing checks do not count as success. On the next eligible Dependabot PR, record the PR, head SHA, pending/failing check and unmerged status, then verify successful checks before any merge.

**Owner-only follow-up for [#135](https://github.com/williamcameron/vue-rpg/issues/135):** at the v1.0 verification, master reported unprotected and the repository ruleset list was empty; there was no open Dependabot PR to observe. The contributor review policy is not a platform-enforced merge gate. In [repository settings](https://github.com/williamcameron/vue-rpg/settings/branches), the owner should consider requiring pull requests and the `quality` check on master, requiring up-to-date branches and avoiding bypasses. Check existing rule settings before changing them. Review removal/revocation of the legacy token only if no other consumer needs it. Do not change repository rules or credentials without owner approval. Keep #135 open until the eligible dependency PR observation is recorded.

See the [Vite configuration reference](https://vite.dev/config/) for build settings.
