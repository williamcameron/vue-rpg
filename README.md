# Oakwood Chronicles

A free, browser-based fantasy RPG built with Vue 3 and Vite. Explore five regions, complete quests, collect equipment and defeat the Citadel Regent. Progress is saved locally in your browser; no account or backend is required.

**[Play Oakwood Chronicles](https://williamcameron.github.io/vue-rpg/)**

## Features

- Map-first exploration with keyboard and touch controls.
- Guided quests, objective markers and collision-aware navigation.
- Tactical turn-based combat with enemy intentions, defensive counters and recovery windows.
- Equipment, trading and accessory crafting.
- Five regions and ten character levels, with repeatable endgame expeditions.
- Local saves with JSON export, import and recovery.

## Getting started

Use Node.js 22 (22.13 or later).

```sh
git clone https://github.com/williamcameron/vue-rpg.git
cd vue-rpg
npm ci
npm run serve
```

Open the local URL printed by Vite. Run `npm run build` to generate the static production site in `dist/`.

## Playing

Follow the Journey guide to meet Elder Mira and begin your first quest, or dismiss it to explore freely. The Character and Quest journal panels show equipment and progression. Claim the final regent quest reward to unlock expeditions. Actions that would immediately forfeit an active run require confirmation.

Tap a map tile or choose a named destination from the list to preview a route. Confirm Walk to move one legal step at a time; cancel or use the direction controls at any point. Arriving at a villager, encounter or gate never activates it automatically.

Use Settings & saves to export your adventure before resetting or switching hosting origins.

## Project information

- [Contributing](CONTRIBUTING.md) — development and PR checks
- [Game design](GAME_DESIGN.md) — gameplay rules and source references
- [Roadmap](ROADMAP.md) — milestones and live GitHub backlog
- [Changelog](CHANGELOG.md) — release history
- [Repository guidelines](AGENTS.md) — contributor and automation conventions

The game uses original pixel artwork and generated combat sounds. GitHub Pages publishes from `master`; the Vite build also supports static hosting with hash-based navigation.
