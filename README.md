# Oakwood Chronicles

A free, browser-based fantasy RPG built with Vue 3 and Vite. Explore five regions, complete quests, collect equipment and defeat the Citadel Regent. Progress is saved locally in your browser; no account or backend is required.

**[Play Oakwood Chronicles](https://williamcameron.github.io/vue-rpg/)**

## Features

- Map-first exploration with keyboard and touch controls.
- Guided quests, objective markers and collision-aware navigation.
- Tactical turn-based combat with enemy intentions, defensive counters and recovery windows.
- Equipment, trading and accessory crafting.
- Five campaign regions and 15 character levels (10 campaign levels + 5 endgame mastery levels), with repeatable expeditions.
- Local saves with JSON export, import and recovery.

## Getting started

Use Node.js 26 (LTS).

```sh
git clone https://github.com/williamcameron/vue-rpg.git
cd vue-rpg
npm ci
npm run serve
```

Open the local URL printed by Vite. Run `npm run build` to generate the static production site in `dist/`.

## Playing

Choose a hero name and avatar (appearance only). At level 3, the Character panel unlocks three optional specialisations. Switch or return to Balanced in the village outside combat and active/unclaimed expeditions.

Follow the Journey guide to meet Elder Mira and begin your first quest, or dismiss it to explore freely. Walk to objective previews the highlighted route; confirm Walk to follow it. Track or untrack quests directly in the Quest journal. When a level gate blocks the campaign, the guide suggests eligible side quests or a suitable repeatable encounter and shows the XP remaining. The Character and Quest journal panels show equipment and progression. Claim the final regent quest reward to unlock expeditions and mastery levels 11–15. In Oakwood, open Endgame expeditions and choose Echoing ruins: take a safer or riskier route, read ancient lore, defeat the guardian and claim your reward. Potions are permitted; resting or fleeing forfeits an active ruin run. Actions that would immediately forfeit an active run require confirmation.

Tap a map tile or choose a named destination (including Oakwood Inn) from the list to preview a route. Confirm Walk to move one legal step at a time; cancel or use the directional pad at any point. Arriving at a villager, encounter, inn or gate never activates it automatically. Enter Whispering Forest at the village gate without starting combat, then choose Encounter Goblin if you want to fight. Combat buttons show predicted damage, retaliation, counters and net potion healing.

Look for a cyan diamond near the village well to begin The lost lantern, an optional discovery story. Follow its clues to the forest and cave, choose an ending and revisit Discoveries to read the lore. Talking to villagers prioritises actionable quests; locked and completed topics are tucked away.

If a save fails, the playfield warns you and stops automatic travel. Download the current backup before reloading; manual play remains possible. Retry saving to resume automatic travel if storage recovers.

Use Settings & saves to export your adventure before resetting or switching hosting origins.

## Project information

- [Contributing](CONTRIBUTING.md) — development and PR checks
- [Game design](GAME_DESIGN.md) — gameplay rules and source references
- [Roadmap](ROADMAP.md) — milestones and live GitHub backlog
- [Changelog](CHANGELOG.md) — release history
- [Repository guidelines](AGENTS.md) — contributor and automation conventions

The game uses original pixel artwork and generated combat sounds. GitHub Pages publishes from `master`; the Vite build also supports static hosting with hash-based navigation.
