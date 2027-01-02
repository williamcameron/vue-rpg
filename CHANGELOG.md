# Changelog

## 2027-01-02

- Enter Whispering Forest without forced battles; make the inn a named adjacent route destination, offer a one-tap objective route preview, improve touch movement with a directional pad, and let players track quests directly from the journal. Suggest regional side quests or accessible training encounters at level gates, and show precise combat outcomes on their corresponding action buttons ([#189](https://github.com/williamcameron/vue-rpg/issues/189), [#190](https://github.com/williamcameron/vue-rpg/issues/190), [#191](https://github.com/williamcameron/vue-rpg/issues/191), [#192](https://github.com/williamcameron/vue-rpg/issues/192), [#194](https://github.com/williamcameron/vue-rpg/issues/194), [#195](https://github.com/williamcameron/vue-rpg/issues/195), [#205](https://github.com/williamcameron/vue-rpg/issues/205)).

- Harden save imports (canonical region, walkable position and matching enemy site), reject coerced action IDs, and pause stale walking callbacks while a save warning persists. Add independent combat, mastery, reward/quest/economy, storage-fault, route and Vue rendering regressions ([#187](https://github.com/williamcameron/vue-rpg/issues/187)).

- Fix healing potions that were wasted near maximum health in combat: calculate net healing before the HP cap, show the actual gain and block no-benefit uses without spending supplies or turns ([#185](https://github.com/williamcameron/vue-rpg/issues/185)).

- Add Echoing ruins, a seeded, repeatable post-campaign expedition with two layouts, safer and riskier routes, lore, guardian battles, persisted room progress and one-time rewards ([#173](https://github.com/williamcameron/vue-rpg/issues/173)).
- Extend the hero to level 15 after claiming the final quest, with five mastery levels, extra health and attack, and defence bonuses at levels 12 and 14; preserve existing campaign balance and accumulated XP ([#183](https://github.com/williamcameron/vue-rpg/issues/183)).

- Add optional, editable hero names and two original avatar appearances, shown on the map, in battle and on the completion screen; persist in existing backups without requiring a new save ([#181](https://github.com/williamcameron/vue-rpg/issues/181)).
- Unlock Vanguard, Warden and Wayfarer at level three with clear attack, defence and potion trade-offs, equipment comparisons and safe village respecialisation ([#172](https://github.com/williamcameron/vue-rpg/issues/172)).
- Focus combat on both fighters, HP, intents, readable actions and a compact log; add frost wolf, rune knight and void mage tactics and clearer Regent phases ([#171](https://github.com/williamcameron/vue-rpg/issues/171)).
- Retry failed saves explicitly and pause automatic walking while a save warning persists; preserve conflicting external saves ([#176](https://github.com/williamcameron/vue-rpg/issues/176)).
- Upgrade local and CI builds to Node.js 26 LTS ([#179](https://github.com/williamcameron/vue-rpg/issues/179)).

## 2027-01-01

- Introduce The lost lantern, an optional three-region discovery story with two one-time reward choices, a discovery journal, original NPC portraits and compact conversations with archived quest topics ([#170](https://github.com/williamcameron/vue-rpg/issues/170)).
- Keep storage and save-conflict warnings beside the playfield, offer a direct backup, and stop timed walking after a failed save ([#176](https://github.com/williamcameron/vue-rpg/issues/176)).

- Frame the world in a compact original handheld-style playfield. Select map destinations by tap or keyboard-accessible list, preview legal routes, then confirm or cancel step-by-step travel; keep combat, dialogue and gates explicit ([#169](https://github.com/williamcameron/vue-rpg/issues/169)).

- Distinguish locked onward gates with a padlock, explicit visible status and descriptive tooltip; preserve usable gates, quest markers, and map collision rules ([#168](https://github.com/williamcameron/vue-rpg/issues/168)).

- Confirm actions that immediately forfeit active expeditions, prevent defeated players from starting a challenge, and explain recovery without altering existing rules or saves ([#163](https://github.com/williamcameron/vue-rpg/issues/163), [#166](https://github.com/williamcameron/vue-rpg/issues/166)).
- Streamline the game design, roadmap and contributor documentation; link to the live backlog and authoritative gameplay definitions ([#160](https://github.com/williamcameron/vue-rpg/issues/160)).

- Include a sortable UTC timestamp in downloaded save backup filenames ([#164](https://github.com/williamcameron/vue-rpg/issues/164)).

- Clarify one-turn counter bonuses and report when defending or healing forfeits a prepared counter ([#156](https://github.com/williamcameron/vue-rpg/issues/156)).

## 2026-12-31

- Make quest markers actionable with collision-aware one-step guidance, NPC-adjacent routing, a highlighted direction, direct guide dismissal and more honest locked-gate feedback. Compact the playfield further, preserve mobile reading/focus order and prioritise the guided NPC without blocking free exploration ([#148](https://github.com/williamcameron/vue-rpg/issues/148), [#149](https://github.com/williamcameron/vue-rpg/issues/149)).

- Introduce deterministic wolf, beetle and goblin guard intentions, attack/defend/potion previews, heavy-attack counters and recovery windows; validate persisted tactical phases and keep original combat/reward compatibility ([#150](https://github.com/williamcameron/vue-rpg/issues/150)).
- Unlock three repeatable endgame expeditions after claiming the regent quest, with actual combat/constraint tracking, one-time claim rewards and persistent personal bests; compact the combat playfield ([#152](https://github.com/williamcameron/vue-rpg/issues/152), [#148](https://github.com/williamcameron/vue-rpg/issues/148)).

- Reorganise the adventure into a map-first layout with compact HUD, contextual actions, accessible collapsible character/journal/settings panels and a recent-event strip; add a persistent quest tracker, objective markers and region guidance ([#148](https://github.com/williamcameron/vue-rpg/issues/148), [#149](https://github.com/williamcameron/vue-rpg/issues/149)).
- Add Bram's workshop with three original accessory sidegrades, material requirements, quest-delivery warnings, equipment comparisons and atomic crafting with save-failure protection ([#151](https://github.com/williamcameron/vue-rpg/issues/151)).

- Preserve the current adventure and log when a reset cannot be saved, report the storage failure beside the reset controls, and retain existing backup and recovery handling ([#146](https://github.com/williamcameron/vue-rpg/issues/146)).

- Follow up on live v1.0 verification: bring the adventure log and equipment closer to combat, collapse locked and claimed quests into keyboard-accessible disclosures, keep quest and shop action focus recoverable, and show only buyable stock or owned loot in the shop. Record successful CI, live Pages deployment and browser smoke evidence, and remaining device/accessibility and dependency-gate checks ([#116](https://github.com/williamcameron/vue-rpg/issues/116), [#135](https://github.com/williamcameron/vue-rpg/issues/135)).

- Prepare v1.0: add Dark Citadel, gated by level 10 and mountain quests, four original-sprite encounters, a guarded/enraging one-time final boss, persistent completion screen and final rewards. Expand the deeper cave and Ironpeak to reach five regions, ten levels, fifteen quests, twenty enemies and thirty items. Verify full fresh-save progression, map connectivity, references and reloads; update the player guide and release checklist ([#114](https://github.com/williamcameron/vue-rpg/issues/114), [#115](https://github.com/williamcameron/vue-rpg/issues/115), [#116](https://github.com/williamcameron/vue-rpg/issues/116)).
- Remove the obsolete Dependabot auto-merge workflow and document CI-gated dependency review; retain the normal quality and Pages workflows ([#135](https://github.com/williamcameron/vue-rpg/issues/135)).

- Add Ironpeak Pass for levels 8–10: a snowy 9-by-6 map accessible from Goblin Cave after claiming The cave champion, three repeatable enemies with original pixel sprites, three equipment upgrades and mountain ore, two gated quests, sellable surplus loot, and compatible save/gate travel. Verify a level-eight-to-ten playthrough ([#113](https://github.com/williamcameron/vue-rpg/issues/113)).

- Add Goblin Cave, a progression-gated region with cave bats, goblin guards and a one-time, enraging chieftain boss; a new quest and medal reward persist across reloads ([#106](https://github.com/williamcameron/vue-rpg/issues/106), [#107](https://github.com/williamcameron/vue-rpg/issues/107)).
- Replace world and encounter emoji placeholders with original pixel sprites, add opt-in combat sound effects and reduced-motion-aware animations, improve keyboard focus flow and touch controls, and display persistent statistics and derived achievements ([#108](https://github.com/williamcameron/vue-rpg/issues/108)–[#111](https://github.com/williamcameron/vue-rpg/issues/111)).
- Prepare v0.6 first playable adventure: verify a fresh character can complete all quests, afford combat equipment, defeat the boss, reload safely and reach level five ([#112](https://github.com/williamcameron/vue-rpg/issues/112)).

- Give nearby villagers contextual quest dialogue and choices for accepting quests, delivering items and claiming rewards. Expand the journal to three starter quests with Wolf watch and A sturdy shell, keeping existing Forest supplies saves compatible (roadmap [#104](https://github.com/williamcameron/vue-rpg/issues/104), [#105](https://github.com/williamcameron/vue-rpg/issues/105)).

- Add persistent quest acceptance, kill/collection/delivery objectives, completion and one-time reward claims, with a Forest supplies demonstration in the quest journal (roadmap [#103](https://github.com/williamcameron/vue-rpg/issues/103)).

- Add village inn healing for 3 gold without moving the player, retaining free gate recovery and validating location, health and funds (roadmap [#102](https://github.com/williamcameron/vue-rpg/issues/102)).

- Open Merchant Bram’s village shop with gold-priced gear and potions, sellable loot, protected equipped items and validated persistent transactions (roadmap [#101](https://github.com/williamcameron/vue-rpg/issues/101)).

- Allow healing potions in the village and forest outside combat, retain combat retaliation, and validate health and stack bounds with accurate recovery messages (roadmap [#100](https://github.com/williamcameron/vue-rpg/issues/100)).

- Add four persistent equipment slots, attack and defence bonuses, and an obtainable iron sword upgrade, with ownership and compatibility validation (roadmap [#99](https://github.com/williamcameron/vue-rpg/issues/99)).

- Define ten items, stack and validate loot quantities, collect forest materials and display item details without changing the save version (roadmap [#98](https://github.com/williamcameron/vue-rpg/issues/98)).

- Add XP-based levelling up to level 10 with increasing health and attack, progress indicators, level-up messages and compatible existing saves (roadmap [#97](https://github.com/williamcameron/vue-rpg/issues/97)).

- Award enemy-specific gold, XP and healing potion loot, show rewards during combat and report actual gains in the adventure log (roadmap [#96](https://github.com/williamcameron/vue-rpg/issues/96)).

- Automatically recover defeated players at the village gate with full health and no encounter rewards; verify completed victories cannot pay out again after reload (roadmap [#95](https://github.com/williamcameron/vue-rpg/issues/95)).

## 2026-12-30

- Add Defend, Use healing potion and Flee to forest encounters, with adventure log feedback (roadmap [#94](https://github.com/williamcameron/vue-rpg/issues/94)).

- Introduce five forest enemies, marked encounter sites and enemy-specific combat feedback while preserving existing goblin saves (roadmap [#93](https://github.com/williamcameron/vue-rpg/issues/93)).

- Explore the walkable Whispering Forest map and travel through marked region gates while retaining the existing encounter, recovery and save behavior (roadmap [#92](https://github.com/williamcameron/vue-rpg/issues/92)).

- Meet Elder Mira and Merchant Bram at marked village buildings, with nearby dialogue prompts and conversations in the adventure log (roadmap [#91](https://github.com/williamcameron/vue-rpg/issues/91)).

- Show movement feedback when paths are blocked and verify collision at every village tile and map edge (roadmap [#90](https://github.com/williamcameron/vue-rpg/issues/90)).
- Walk around Oakwood Village using focused keyboard controls or touch buttons; successful steps save automatically (roadmap [#89](https://github.com/williamcameron/vue-rpg/issues/89)).
- Render Oakwood Village as a responsive data-driven tile map with terrain, buildings and a player marker (roadmap [#88](https://github.com/williamcameron/vue-rpg/issues/88)).
- Add a CI-gated GitHub Pages publishing workflow for master with a post-deployment HTML check (roadmap [#87](https://github.com/williamcameron/vue-rpg/issues/87)).
- Replace the placeholder About page with a player guide and expand local setup instructions ([#125](https://github.com/williamcameron/vue-rpg/pull/125); roadmap [#120](https://github.com/williamcameron/vue-rpg/issues/120)).
- Add an accessible save-management panel with portable JSON backups, confirmed imports and reset, and actionable error feedback (roadmap [#86](https://github.com/williamcameron/vue-rpg/issues/86)).

## 2026-12-29

- Document the hourly contributor stall-and-switch policy so a blocked issue does not stall independent player-facing work ([#123](https://github.com/williamcameron/vue-rpg/pull/123)).
- Upgrade local saves to version 2 with migration, backup recovery, meaningful-action writes and explicit failure feedback ([#123](https://github.com/williamcameron/vue-rpg/pull/123); roadmap [#85](https://github.com/williamcameron/vue-rpg/issues/85)).
- Centralise reactive character state, introduce level and starter inventory, and initialise position while preserving version 1 saves ([#122](https://github.com/williamcameron/vue-rpg/pull/122); roadmap [#84](https://github.com/williamcameron/vue-rpg/issues/84)).
- Introduce a responsive adventure dashboard with a character HUD, world scenes, accessible navigation and a recent action log ([#121](https://github.com/williamcameron/vue-rpg/pull/121); roadmap [#83](https://github.com/williamcameron/vue-rpg/issues/83)).
- Migrate to Vue 3, Vite and supported ESLint tooling; preserve existing routes and saves ([#119](https://github.com/williamcameron/vue-rpg/pull/119); roadmap [#82](https://github.com/williamcameron/vue-rpg/issues/82)).
- Document the game design and ordered roadmap ([#118](https://github.com/williamcameron/vue-rpg/pull/118)).
- Add a local-only playable RPG prototype: village, forest, goblin combat, health, gold, XP and versioned saves ([#117](https://github.com/williamcameron/vue-rpg/pull/117); roadmap issues #83–#85 and #93–#96 partially addressed).
- Restore reproducible CI installs ([#79](https://github.com/williamcameron/vue-rpg/pull/79)).
- Improve navigation contrast ([#80](https://github.com/williamcameron/vue-rpg/pull/80)).
