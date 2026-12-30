# Oakwood Chronicles — Game design

## Current prototype
A single-player browser fantasy RPG. Explore from the village into the forest, fight a goblin, earn gold and XP, and return to recover. Health starts at 20; goblins have 9 HP; attacks deal 3 damage and surviving enemies retaliate for 2. Victory awards 3 gold and 5 XP. Rest restores health and clears encounters. These are prototype values, not final balance. The responsive adventure screen shows level, health, gold, XP, a starter sword and potion, location and the ten most recent actions during the current visit; the log is not part of the save. Character state is shared across routes; new characters start at level 1 and tile (0, 0). Inventory use, movement and level progression are later milestones. Version 1 saves migrate to version 2, receiving missing field defaults without losing existing progress.

## Intended experience
Explore tile-based regions, interact with NPCs, fight turn-based encounters, collect equipment and consumables, level up, complete quests and unlock new regions and bosses. Make progress visible through clear stats, feedback and accessible responsive controls. The release roadmap targets five regions, ten levels, fifteen quests, twenty enemies and thirty items; these are targets, not implemented content.

## Persistence and scope
Local-only play, no account, backend, paid services or multiplayer. Version 2 saves use the original `vue-rpg-save` localStorage key. Meaningful actions write one snapshot and retain the previous valid snapshot under `vue-rpg-save-backup`. An invalid primary is recovered from a valid backup where available; before replacement, its exact contents are preserved under `vue-rpg-save-recovery`. A conflicting recovery copy or external save change blocks automatic overwrite. Storage errors must remain visible and reset requires confirmation. Players can download their active adventure as a portable JSON backup and restore validated version 1 or 2 saves after confirmation; an unsuccessful import leaves the active adventure intact. Files larger than 1 MiB are rejected. Use existing framework capabilities and small focused tests; use Vue 3 and Vite for the application. No unnecessary dependencies.

See [ROADMAP.md](ROADMAP.md) for ordered milestones and issue links.
