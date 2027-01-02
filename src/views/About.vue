<template>
  <article class="guide">
    <h1>Welcome to Oakwood Chronicles</h1>
    <p>A local, single-player fantasy RPG. Begin in Oakwood Village, venture into the Whispering Forest and build your fortune one encounter at a time.</p>
    <section>
      <h2>How to play</h2>
      <p>In any of the five regions, focus the map movement area or a direction button and use arrow keys or WASD, or tap the direction buttons. Trees, buildings, the well and rock walls block movement. Snow, flagstones and paths are walkable; citadel battlements block movement. Walk next to a building marked with an exclamation point to talk to Elder Mira or Merchant Bram; conversations appear in your adventure log.</p>
      <ol>
        <li><strong>Enter forest:</strong> stand on the marked gate at tile (0, 0) and enter safely. Choose Encounter Goblin to fight the goblin with 9 health, or walk to other marked enemy sites to encounter goblins, moss slimes, wild wolves, thorn wisps and stone beetles.</li>
        <li><strong>Attack:</strong> deal 3 damage at level 1 with the starter sword, increasing by 1 per level plus equipment bonuses. Surviving enemies strike back according to their type; check their remaining health before attacking again.</li>
        <li><strong>Defend:</strong> take half the enemy's damage after defence, rounded up, for this turn.</li>
        <li><strong>Use healing potion:</strong> while injured, restore up to 8 health (12 as Wayfarer). In combat, the preview includes retaliation and the health cap; potions are unavailable if they would not increase your health. Outside combat you heal without retaliation.</li>
        <li><strong>Flee:</strong> end the encounter without rewards and resume exploring from your current tile.</li>
        <li><strong>Return through gate:</strong> walk back to tile (0, 0) in the forest to return to the village without restoring health, from the cave entrance to return to the forest, from Ironpeak to return to Goblin Cave, or from Dark Citadel to return to Ironpeak Pass. You cannot travel through the gate during combat.</li>
        <li><strong>Village inn:</strong> walk beside the inn at tile (5, 1) to restore missing health for 3 gold without changing your position. The free Return &amp; rest action still returns you to the village gate.</li>
        <li><strong>Return &amp; rest:</strong> return to the village, end the encounter and restore your health to its current maximum.</li>
      </ol>
      <p>Each victory earns the enemy’s displayed gold and XP rewards once. Goblins drop an iron sword. Thorn wisps and stone beetles also drop one healing potion; moss slimes, wild wolves and stone beetles drop materials. If defeated, you automatically return to Oakwood Village with full health, keeping previously earned gold, XP and inventory but earning no encounter rewards. Visit a marked encounter tile to begin another battle.</p>
    </section>
    <section>
      <h2>Your character</h2>
      <p>The adventure dashboard displays health, level, gold and experience. Your starter inventory contains a wooden sword and healing potion. Items of the same type stack, and the inventory shows each item's quantity, category and description. Equip one owned item in each weapon, armour, shield or accessory slot outside combat. Equipment changes attack or defence; each hit deals at least one damage after defence. The starter sword begins equipped, and goblins drop a stronger iron sword. Walk next to Merchant Bram’s workshop to buy potions and gear or sell surplus items for gold. Prices are displayed before each one-item trade. Material loot is sell-only; unequip gear before selling your last copy. Reach level 2 at 20 total XP, level 3 at 60 and level 4 at 120; each next level costs 20 × your current level in XP. Excess XP carries forward, up to level 10 (900 total XP) during the campaign. After claiming the final regent quest reward, accumulated XP counts towards mastery levels 11–15 (2,100 XP at level 15). Every level adds 2 maximum health and 1 attack damage while preserving any missing health. Mastery levels 12 and 14 each add 1 defence. The dashboard shows your progress, and the adventure log announces level gains. XP continues to accumulate at the level cap.</p>
      <p>Talk to Elder Mira or Merchant Bram from an adjacent tile to accept quests, check progress, make deliveries and collect rewards. The quest journal also shows your objectives and progress. Complete these three starter quests:</p>
      <ul>
        <li><strong>Forest supplies:</strong> accept from Mira, defeat a goblin, collect moss gel from a slime, deliver it to Bram and return to Mira (6 gold).</li>
        <li><strong>Wolf watch:</strong> accept from Mira, defeat two wild wolves and return to her (9 gold).</li>
        <li><strong>A sturdy shell:</strong> accept from Bram, collect a stone beetle shell, deliver it and claim your reward from Bram (8 gold).</li>
      </ul>
      <h3>Goblin Cave</h3>
      <p>Reach level 3 (60 XP), claim Forest supplies and accept The cave champion from Mira. Walk to the cave entrance at forest tile (8, 5), then choose Enter Goblin Cave. Fight cave bats and goblin guards at marked sites. The chieftain is at (7, 5) and deals two extra damage once its health reaches half. Equip an upgraded sword, armour and shield, and carry potions. The chieftain awards 24 gold, 30 XP and a chieftain medal (+2 attack) once; return to Mira for an additional 15 gold. After claiming the reward you can keep exploring.</p>
      <p>At level 4 after claiming The cave champion, accept Cavern survey, Echo crystals and Brute threat from the villagers. Stone crawlers, shadow acolytes and cavern brutes drop defensive armour, charms, stronger weapons and materials. Fight these deeper cave creatures to reach level 8 without relying on early forest encounters.</p>
      <h3>Ironpeak Pass</h3>
      <p>After claiming The cave champion and reaching level 8 (560 cumulative XP), enter Ironpeak Pass from Goblin Cave tile (6, 5). You can train by revisiting earlier enemy sites. Snow and paths are walkable; rocky cliffs are not. Frost wolves at (3, 1) drop Frostweave armour (+3 defence); iron sentinels at (7, 2) drop an Ironpeak blade (+4 attack) and ore; crag trolls at (7, 5) drop a Crag shield (+2 defence). Bring good equipment and use healing potions between battles.</p>
      <ul>
        <li><strong>Highland patrol:</strong> accept from Mira, defeat two frost wolves and a crag troll, return to Mira (45 gold).</li>
        <li><strong>Forged in the peaks:</strong> accept from Bram, collect two pieces of ore from sentinels, deliver both to Bram and claim your reward (35 gold).</li>
      </ul>
      <p>Both quests unlock with the pass. Equip new gear outside combat; Bram buys spare mountain loot. Return through the gate at (0, 0) to Goblin Cave, or use Return &amp; rest to heal in the village.</p>
      <p>Snow wraiths and ridge giants provide more powerful gear and materials. Accept Rime research from Bram and Giant watch from Mira to earn additional rewards while reaching level 10.</p>
      <h3>Dark Citadel</h3>
      <p>At level 10 (900 cumulative XP), claim Highland patrol and Forged in the peaks, then accept The citadel regent from Mira. The final gate is at Ironpeak tile (6, 5). Take the Citadel vanguard, Void research and Rune watch quests before leaving the village. Defeat hounds, rune knights and void mages to earn upgrades. The regent at (7, 5) has 100 health: its guard reduces each hit by 3 above half health, then it enrages and retaliates for 4 extra damage. Equip the citadel mail, rune shield and eclipse staff and heal between battles. Victory unlocks the completion screen and awards the regent seal once. Return to Mira for the final quest reward; you can continue exploring and finish any outstanding quests.</p>
      <h3>Echoing ruins</h3>
      <p>After claiming the regent reward, return to Oakwood and select Echoing ruins in Endgame expeditions. Choose a safer passage for 90 gold or a riskier encounter for 125 gold. Clear the enemy, explore a lore room, defeat the hall encounter and beat the guardian. Your chosen route and combat progress survive reloads. Potions are allowed; resting or fleeing forfeits an active run. Claim the reward to return to Oakwood and record your best completion time in combat turns.</p>
      <p>Only victories and loot earned after acceptance count. Quest progress saves automatically, and each reward can be claimed only once.</p>
      <p>Achievements are earned from saved battle wins, steps, levels, quest claims and the boss victory. Counts from earlier releases start at zero for new recorded activity; existing level and quest milestones still count.</p>
      <p>In Game preferences, enable optional combat sound effects (off by default) or turn combat animations off. Reduced-motion system settings always suppress the animation. Preferences stay on this browser and are separate from exported saves.</p>
      <p>The adventure log displays your ten most recent actions during your current visit. It is not saved.</p>
    </section>
    <section>
      <h2>Saving your progress</h2>
      <p>Progress saves automatically after meaningful actions in this browser. No account is required. Check the save status for storage or recovery warnings. Clearing browser site data may remove your progress.</p>
      <p>Use Save management on the adventure screen to download your current progress as a JSON backup or import a valid version 1 or 2 save. Import requires confirmation and a successful storage write before the active adventure is replaced.</p>
      <p>Reset adventure starts a new character after confirmation. Download a backup before resetting or importing.</p>
    </section>
    <router-link class="play" to="/">Return to adventure</router-link>
  </article>
</template>

<style scoped>
.guide { max-width: 760px; margin: auto; }
h1, h2 { font-family: Georgia, serif; line-height: 1.2; }
h1 { font-size: clamp(1.8rem, 5vw, 2.75rem); }
section { padding: 16px 20px; margin: 16px 0; border: 1px solid #34483e; border-radius: 12px; background: #1a2923; }
section h2 { margin-top: 0; color: #e9d39d; }
section p:last-child { margin-bottom: 0; }
li + li { margin-top: 8px; }
.play { display: inline-flex; align-items: center; min-height: 44px; padding: 10px 16px; border-radius: 8px; background: #dce9b6; color: #14221a; font-weight: 700; }
</style>
