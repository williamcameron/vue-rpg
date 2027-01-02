# Oakwood Chronicles — Game design

An original single-player, local-first fantasy RPG. Explore, fight, earn equipment, help villagers and unlock new regions. Keep the map and available actions in focus. No account, backend, multiplayer or paid services.

## Core loop

- Move one tile at a time using keyboard or the four-direction touch pad. Terrain determines collision; gates connect regions. Entering the Forest from Oakwood is a separate action that preserves HP, gold and inventory; encounter the goblin at the forest gate explicitly. Routes to villagers and the inn stop on adjacent walkable tiles. Encounter sites require an explicit action, and movement is blocked during combat.
- The optional Journey guide tracks an eligible quest or suggests the next main milestone. If that milestone is level-gated, show remaining XP, prefer an eligible regional side quest and otherwise suggest a repeatable enemy in an unlocked region. The journal can change the tracked quest directly. Walk to objective previews a route using the same confirmation as tile selection. NPC and inn interactions require orthogonal adjacency; guidance never moves or interacts automatically.
- Accept quests from villagers, fulfill objectives with actual victories and earned loot, deliver items, and return to the giver to claim rewards once. The journal shows locked, active and claimed quests.
- Equip owned weapons, armour, shields and accessories to modify combat stats. Equipment remains in inventory. Merchant Bram buys surplus loot and sells supplies; his workshop crafts three accessory sidegrades (Thorn band, Shell ward, Trail charm). Transactions protect the last equipped copy, validate costs and quantities, and warn about materials required for quest delivery.

## Character and combat

Start at level 1 with 20 health, a wooden sword and a healing potion. Gain levels at cumulative XP thresholds of 10 × level × (level − 1), up to level 10 during the campaign. Claim the final quest reward to unlock mastery levels 11–15 (2,100 cumulative XP for level 15); stored XP counts immediately. Each level adds 2 maximum HP and 1 attack, preserving missing health. Mastery levels 12 and 14 each add 1 defence; equipment and specialisation bonuses stack with these stats.

Attacks reduce enemy health, with retaliation unless the enemy falls or is recovering. Defending reduces incoming damage. Combat action buttons show the corresponding preview: damage, lethal retaliation, guaranteed finishing blows, counter preparation and net potion healing. Potions restore up to 8 HP (12 for Wayfarer) and consume a combat turn if used in battle. Apply the enemy’s retaliation before capping the combined health change. Potions are unavailable at full health or when the predicted turn would provide no net healing. Fleeing ends the encounter without rewards. Defeat returns the player to the village at full health, without losing previous loot. Free Return & rest is available; the inn offers healing for 3 gold while preserving the player's location.

Three tactical enemies have predictable cycles:

| Enemy | Intent sequence |
| --- | --- |
| Wild wolf | Strike → heavy → recovery |
| Stone beetle | Strike → guard → recovery |
| Goblin guard | Strike → guard → heavy → recovery |

Heavy attacks add 2 damage; defending one reduces damage to a quarter (minimum 1) and prepares +2 damage if the next combat action is Attack. Guard reduces incoming player damage by 1; recovery gives the player +1 attack and no retaliation. Bosses have their own guard/rage mechanics. Invalid actions do not consume turns.

## Campaign

Five connected 9-by-6 maps, ten character levels, fifteen quests and twenty enemy types. The main milestones are:

| Region | Access and objectives |
| --- | --- |
| Oakwood Village | Starting safe haven; meet Elder Mira, Merchant Bram and the inn. |
| Whispering Forest | Enter at the village gate safely, explicitly encounter and defeat the goblin, collect moss gel, deliver it to Bram and claim Forest supplies from Mira. Optional Wolf watch and A sturdy shell. |
| Goblin Cave | Level 3 + claimed Forest supplies + accepted The cave champion; enter from forest (8, 5). Defeat the one-time chieftain, claim the quest, and explore deeper cave quests from level 4. |
| Ironpeak Pass | Level 8 + claimed The cave champion; enter from cave (6, 5). Complete Highland patrol and Forged in the peaks; acquire stronger equipment and reach level 10. |
| Dark Citadel | Level 10 + both mountain quests claimed + accepted The citadel regent; enter from Ironpeak (6, 5). Defeat the regent and claim the final reward. Repeatable enemies remain available. |

The chieftain enrages at half health. The regent guards above half health and enrages at or below it. Both bosses award unique loot once and their defeat is derived from saved quest progress. Optional quests and repeatable encounters provide additional progression.

The precise terrain, sites, stats, rewards and prerequisites live in [villageMap.js](src/villageMap.js), [enemies.js](src/enemies.js), [quests.js](src/quests.js), [items.js](src/items.js), [game.js](src/game.js), [tactics.js](src/tactics.js), [merchant.js](src/merchant.js) and [crafting.js](src/crafting.js). Keep those definitions authoritative rather than duplicating every balance value here.

## Endgame expeditions

Claim the final regent quest to unlock one active challenge at a time.

| Challenge | Objective | Reward |
| --- | --- | ---: |
| Highland hunt | 2 frost wolves and 1 crag troll; rest and potions allowed | 45 gold |
| Citadel purity | 1 hound, 1 rune knight, 1 void mage; no potions, even outside combat | 60 gold |
| Citadel gauntlet | Same Citadel targets in at most 18 combat turns; no rest or inn healing | 80 gold |
| Echoing ruins | Start in Oakwood; select a route through a seeded six-room layout, win three encounters and defeat the guardian; no rest, potions allowed | 90 or 125 gold |

Echoing ruins chooses one of two authored layouts from a saved 32-bit seed. Each layout has six rooms, of which five are visited per run: entry, one of two enemy routes, a lore room, a hall encounter, and the guardian. Higher-risk routes pay 35 additional gold. Room progression, cleared encounters and the reward claim are persisted; the guardian is repeatable only by starting a new run. The original five campaign maps and gates stay unchanged. See [ruins.js](src/ruins.js).

All active runs fail on defeat or leaving an active encounter. A valid action that immediately forfeits a run requests confirmation; cancelling changes nothing. Start is unavailable while defeated, in combat, or while an active or completed run awaits resolution. Normal loot is retained on failure. Claim a completed run separately; abandonment forfeits the expedition reward. Successful claims update completion counts and best turn records. See [expeditions.js](src/expeditions.js).

## Saves and accessibility

- Version 1 saves migrate to version 2; missing or invalid legacy coordinates resolve to the region entrance, or the correct encounter site for an active battle. Version 2 imports require a string region ID, walkable map position and an encounter at its actual site (ruins use their own room validation); invalid imports leave the current adventure unchanged. Newer optional fields preserve older valid saves. Local progress uses `vue-rpg-save`, with the previous valid snapshot in `vue-rpg-save-backup` and corrupt originals in `vue-rpg-save-recovery`.
- External changes or conflicting recovery copies block overwrites. Storage errors are visible. Automatic walking pauses before any subsequent step while a save warning persists; manual movement and explicit retry remain available. JSON backup export/import and reset are available under Settings & saves; import validates schema and a 1 MiB limit. Confirm before replacing or resetting.
- Original pixel sprites, optional non-musical combat sound and reduced-motion-aware animation. Preferences are stored separately. Achievements derive from persisted statistics and milestones.
- Keyboard and touch controls, visible focus, accessible status text and a compact responsive HUD remain core requirements.

For contributor checks see [CONTRIBUTING.md](CONTRIBUTING.md); for progress see [ROADMAP.md](ROADMAP.md).
