# Oakwood Chronicles — Game design

## Current prototype
A single-player browser fantasy RPG. Explore from the village into the forest, fight a goblin, earn gold and XP, and return to recover. Health starts at 20; goblins have 9 HP; attacks deal 3 damage and surviving enemies retaliate for 2. Victory awards 3 gold and 5 XP. Rest restores health and clears encounters. These are prototype values, not final balance. The responsive adventure screen shows level, health, gold, XP, a starter sword and potion, location and the ten most recent actions during the current visit; the log is not part of the save. Character state is shared across routes; new characters start at level 1 and tile (0, 0). Inventory use, movement and level progression are later milestones. Version 1 saves missing the new additive fields receive these defaults without losing existing progress.

## Intended experience
Explore tile-based regions, interact with NPCs, fight turn-based encounters, collect equipment and consumables, level up, complete quests and unlock new regions and bosses. Make progress visible through clear stats, feedback and accessible responsive controls. The release roadmap targets five regions, ten levels, fifteen quests, twenty enemies and thirty items; these are targets, not implemented content.

## Persistence and scope
Local-only play, no account, backend, paid services or multiplayer. Current version 1 saves use the `vue-rpg-save` localStorage key; preserve compatible saves or provide explicit migration. Storage errors must remain visible and reset requires confirmation. Export/import is planned. Use existing framework capabilities and small focused tests; use Vue 3 and Vite for the application. No unnecessary dependencies.

See [ROADMAP.md](ROADMAP.md) for ordered milestones and issue links.
